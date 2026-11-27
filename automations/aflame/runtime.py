"""Runtime: connects the pure engine to storage, a message sender and the clock.

One Runtime serves many businesses (multi-tenant). Each business = one flow +
its own settings (owner phone, UPI id, links) from config/businesses.json.
"""
from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path
from typing import Callable, Protocol

from .brand import CUSTOMER_MARK, OWNER_FOOTER
from .engine import Engine, Result, new_session

FLOWS_DIR = Path(__file__).resolve().parent.parent / "flows"


class Sender(Protocol):
    def send(self, business: dict, to: str, message: dict, proactive: bool = False) -> None: ...


class MemorySender:
    """Collects messages instead of sending them (tests, CLI, /simulate)."""

    def __init__(self):
        self.outbox: list[tuple[str, str, dict]] = []

    def send(self, business: dict, to: str, message: dict, proactive: bool = False) -> None:
        self.outbox.append((business["id"], to, message))

    def drain(self) -> list[tuple[str, str, dict]]:
        out, self.outbox = self.outbox, []
        return out


def load_flow(flow_id: str) -> dict:
    return json.loads((FLOWS_DIR / f"{flow_id}.json").read_text(encoding="utf-8"))


class Runtime:
    def __init__(self, businesses: list[dict], store, sender: Sender, clock: Callable[[], datetime] = datetime.now):
        self.store, self.sender, self.clock = store, sender, clock
        self.biz: dict[str, dict] = {}
        self.engines: dict[str, Engine] = {}
        for b in businesses:
            flow = load_flow(b["flow"])
            flow["vars"] = {**flow.get("vars", {}), **b.get("vars", {})}
            self.biz[b["id"]] = b
            self.engines[b["id"]] = Engine(flow, id_gen=lambda prefix, bid=b["id"]: store.next_id(bid, prefix))

    def by_phone_number_id(self, pnid: str) -> dict | None:
        return next((b for b in self.biz.values() if str(b.get("phone_number_id")) == str(pnid)), None)

    # ------------------------------------------------------------------ core
    def _session(self, biz_id: str, phone: str, name: str = "") -> dict:
        s = self.store.get_session(biz_id, phone)
        if s is None:
            s = new_session(phone, name)
            s["is_new"] = True
        if name:
            s["contact"]["name"] = name
        return s

    def _owner(self, biz: dict, text: str) -> None:
        if biz.get("owner_phone"):
            self.sender.send(biz, biz["owner_phone"], {"type": "text", "text": text + OWNER_FOOTER}, proactive=True)

    def _apply(self, biz_id: str, phone: str, session: dict, res: Result, proactive: bool = False) -> Result:
        biz = self.biz[biz_id]
        for msg in res.messages:
            if msg["type"] == "document" and not msg.get("url"):
                continue  # link not configured for this business yet
            self.sender.send(biz, phone, msg, proactive=proactive)
        if session.pop("is_new", False) and biz.get("show_brand") and res.messages:
            self.sender.send(biz, phone, {"type": "text", "text": CUSTOMER_MARK}, proactive=proactive)
        for eff in res.effects:
            if eff["type"] == "record":
                self.store.add_record(biz_id, eff["table"], eff["data"])
            elif eff["type"] == "notify_owner":
                self._owner(biz, eff["text"])
            elif eff["type"] == "schedule":
                self.store.add_job({"biz": biz_id, "phone": phone, "state": eff["state"], "run_at": eff["run_at"]})
        self.store.put_session(biz_id, phone, session)
        return res

    def inbound(self, biz_id: str, phone: str, inbound: dict, name: str = "") -> Result:
        biz = self.biz[biz_id]
        if biz.get("owner_phone") and phone == biz["owner_phone"] and self._is_owner_command(biz_id, inbound):
            return self.owner_command(biz_id, inbound.get("text", ""))
        session = self._session(biz_id, phone, name)
        session["last_inbound"] = self.clock().isoformat(timespec="seconds")
        res = self.engines[biz_id].handle(session, inbound, self.clock())
        return self._apply(biz_id, phone, session, res)

    def start(self, biz_id: str, phone: str, entry: str, name: str = "") -> Result:
        """Business-initiated start: ad lead, missed call …"""
        session = self._session(biz_id, phone, name)
        res = self.engines[biz_id].start(session, self.clock(), entry=entry)
        return self._apply(biz_id, phone, session, res, proactive=True)

    def run_due_jobs(self) -> int:
        now = self.clock()
        jobs = self.store.pop_due_jobs(now.isoformat(timespec="seconds"))
        for job in jobs:
            if job["biz"] not in self.biz:
                continue
            session = self._session(job["biz"], job["phone"])
            res = self.engines[job["biz"]].run_scheduled(session, job["state"], now)
            self._apply(job["biz"], job["phone"], session, res, proactive=True)
        return len(jobs)

    # --------------------------------------------------------- owner commands
    def _is_owner_command(self, biz_id: str, inbound: dict) -> bool:
        word = (inbound.get("text") or "").strip().split(" ")[0].lower()
        return word in self.engines[biz_id].flow.get("owner_commands", {})

    def owner_command(self, biz_id: str, text: str) -> Result:
        biz, engine = self.biz[biz_id], self.engines[biz_id]
        parts = text.strip().split(maxsplit=2)
        cmd = parts[0].lower()
        spec = engine.flow["owner_commands"][cmd]
        reply = lambda t: self.sender.send(biz, biz["owner_phone"], {"type": "text", "text": t})  # noqa: E731
        if len(parts) < 2:
            reply(f"Format: {cmd} <id> …")
            return Result()
        record = self.store.find_record(biz_id, spec["table"], parts[1])
        if not record:
            reply(f"❌ {parts[1]} nahi mila ({spec['table']}).")
            return Result()
        session = self._session(biz_id, record["phone"])
        res = engine.owner_action(cmd, record, session, self.clock(), args=parts[2] if len(parts) > 2 else "")
        if spec.get("set"):
            self.store.update_record(biz_id, spec["table"], record["id"], spec["set"])
        self._apply(biz_id, record["phone"], session, res, proactive=True)
        reply(f"✅ {cmd} → #{record['id']} ({record.get('name', '')}) bhej diya.")
        return res

    # ------------------------------------------------------------ daily report
    def daily_report(self, biz_id: str) -> str:
        biz = self.biz[biz_id]
        today = self.clock().date().isoformat()
        lines = [f"📊 {self.engines[biz_id].flow['vars'].get('business', biz_id)} · aaj ka report"]
        for table, count in sorted(self.store.count_since(biz_id, today).items()):
            lines.append(f"• {table}: {count}")
        if len(lines) == 1:
            lines.append("Aaj koi naya record nahi.")
        text = "\n".join(lines)
        self._owner(biz, text)
        return text
