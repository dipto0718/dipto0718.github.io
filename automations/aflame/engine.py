"""Flow engine: runs a JSON conversation flow for one contact.

The engine is pure: it never sends anything or touches storage. It takes a
session dict + an inbound message and returns a Result with the outgoing
messages and "effects" (records to save, owner notifications, jobs to
schedule). The host (WhatsApp server, CLI, tests) applies the effects.

The same flow JSON is run in the browser by web/engine.js, so both engines
must behave identically (tests/test_parity.py checks this).
"""
from __future__ import annotations

import re
import urllib.parse
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any, Callable

MAX_STEPS = 25
WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]


@dataclass
class Result:
    messages: list[dict] = field(default_factory=list)
    effects: list[dict] = field(default_factory=list)

    def extend(self, other: "Result") -> None:
        self.messages += other.messages
        self.effects += other.effects


def new_session(phone: str = "", name: str = "") -> dict:
    return {"state": None, "waiting": False, "vars": {}, "contact": {"phone": phone, "name": name or "ji"}}


# ---------------------------------------------------------------- time helpers
def parse_duration(text: str) -> timedelta:
    m = re.fullmatch(r"\s*([+-]?)(\d+)\s*([mhd])\s*", str(text))
    if not m:
        raise ValueError(f"bad duration: {text!r}")
    n = int(m.group(2)) * (-1 if m.group(1) == "-" else 1)
    return {"m": timedelta(minutes=n), "h": timedelta(hours=n), "d": timedelta(days=n)}[m.group(3)]


def resolve_when(text: str, now: datetime) -> datetime:
    """'tomorrow 07:00' | 'today 18:00' | 'sat 11:00' | '+3d 10:00' | '+90d' | 'monthday:5 10:00' | ISO."""
    text = str(text).strip().lower()
    parts = text.split()
    hh, mm = 9, 0
    if len(parts) == 2:
        hh, mm = (int(x) for x in parts[1].split(":"))
    day = parts[0] if parts else "today"
    base = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
    if day == "today":
        return base
    if day == "tomorrow":
        return base + timedelta(days=1)
    if day in WEEKDAYS:
        ahead = (WEEKDAYS.index(day) - now.weekday()) % 7 or 7
        return base + timedelta(days=ahead)
    if day.startswith("+") and day.endswith("d"):
        dt = now + timedelta(days=int(day[1:-1]))
        return dt.replace(hour=hh, minute=mm, second=0, microsecond=0) if len(parts) == 2 else dt
    if day.startswith("monthday:"):
        d = int(day.split(":")[1])
        cand = base.replace(day=d)
        if cand <= now:
            y, mo = (now.year + 1, 1) if now.month == 12 else (now.year, now.month + 1)
            cand = cand.replace(year=y, month=mo)
        return cand
    return datetime.fromisoformat(text)


# ------------------------------------------------------------------- templates
_TPL = re.compile(r"\{([a-zA-Z_][\w.]*)\}")


def _num(v: Any) -> float:
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0.0


def fmt_num(x: float) -> str:
    return str(int(x)) if float(x).is_integer() else f"{x:.2f}"


class Engine:
    def __init__(self, flow: dict, id_gen: Callable[[str], str] | None = None):
        self.flow = flow
        self.states = flow["states"]
        self._counters: dict[str, int] = {}
        self.id_gen = id_gen or self._local_id

    def _local_id(self, prefix: str) -> str:
        self._counters[prefix] = self._counters.get(prefix, 100) + 1
        return f"{prefix}{self._counters[prefix]}"

    # ---------------------------------------------------------- value lookup
    def lookup(self, path: str, session: dict, extra: dict | None = None) -> Any:
        scopes = [extra or {}, session["vars"], session["contact"], self.flow.get("vars", {})]
        head, *rest = path.split(".")
        for scope in scopes:
            if head in scope:
                val = scope[head]
                break
        else:
            return ""
        for key in rest:
            val = val.get(key, "") if isinstance(val, dict) else ""
        return val

    def render(self, text: Any, session: dict, extra: dict | None = None) -> str:
        def sub(m: re.Match) -> str:
            v = self.lookup(m.group(1), session, extra)
            if isinstance(v, dict):
                v = v.get("title", "")
            if isinstance(v, float):
                v = fmt_num(v)
            return str(v)
        return _TPL.sub(sub, str(text))

    # ------------------------------------------------------------- messages
    def _ask_message(self, ask: dict, session: dict) -> dict:
        kind = ask.get("type", "text")
        text = self.render(ask.get("text", ""), session)
        if kind == "text":
            return {"type": "text", "text": text}
        opts = [{"id": o["id"], "title": self.render(o["title"], session),
                 **({"desc": self.render(o["desc"], session)} if o.get("desc") else {})} for o in ask["options"]]
        if kind == "buttons" and len(opts) <= 3:
            return {"type": "buttons", "text": text, "options": opts}
        return {"type": "list", "text": text, "button": ask.get("button", "Options"), "options": opts}

    def _send_items(self, items: list, session: dict) -> list[dict]:
        out = []
        for it in items:
            msg = {k: (self.render(v, session) if isinstance(v, str) else v) for k, v in it.items()}
            if msg["type"] == "document" and not msg.get("url"):
                msg["url"] = ""  # host decides: skip on WhatsApp, show a card in the demo
            out.append(msg)
        return out

    # -------------------------------------------------------------- actions
    def _actions(self, actions: list, session: dict, now: datetime, res: Result) -> None:
        v = session["vars"]
        for a in actions or []:
            if "set" in a:
                val = a.get("value", "")
                v[a["set"]] = now.isoformat(timespec="seconds") if val == "$now" else (
                    self.render(val, session) if isinstance(val, str) else val)
            elif "calc" in a:
                nums = [_num(self.render("{" + p + "}", session)) if isinstance(p, str) else _num(p)
                        for p in a.get("mul", a.get("add", []))]
                if "mul" in a:
                    total = 1.0
                    for n in nums:
                        total *= n
                else:
                    total = sum(nums)
                v[a["calc"]] = fmt_num(total)
            elif "new_id" in a:
                v[a["new_id"]] = self.id_gen(a.get("prefix", "ID"))
            elif "upi" in a:
                fv = self.flow.get("vars", {})
                amount = self.render(a.get("amount", ""), session)
                q = urllib.parse.urlencode({"pa": fv.get("upi_id", ""), "pn": fv.get("business", ""),
                                            "am": amount, "cu": "INR", "tn": self.render(a.get("note", ""), session)},
                                           quote_via=urllib.parse.quote)
                v[a["upi"]] = f"upi://pay?{q}"
            elif "score" in a:
                total = 0
                for rule in a.get("rules", []):
                    ans = v.get(rule["var"], {})
                    key = ans.get("id") if isinstance(ans, dict) else str(ans)
                    total += rule["map"].get(key, 0)
                v[a["score"]] = total
                for threshold, band in a.get("bands", []):
                    if total >= threshold:
                        v[a.get("band", "band")] = band
                        break
            elif "record" in a:
                data = {}
                for f in a.get("fields", []):
                    val = v.get(f, "")
                    data[f] = val.get("title", "") if isinstance(val, dict) else val
                if a.get("id"):
                    data["id"] = v.get(a["id"], "")
                data.update(phone=session["contact"]["phone"], name=session["contact"]["name"],
                            created_at=now.isoformat(timespec="seconds"))
                res.effects.append({"type": "record", "table": a["record"], "data": data})
            elif "notify_owner" in a:
                res.effects.append({"type": "notify_owner", "text": self.render(a["notify_owner"], session)})
            elif "schedule" in a:
                if "after" in a:
                    when = now + parse_duration(a["after"])
                else:
                    when = resolve_when(self.render(a["at"], session), now)
                    if a.get("offset"):
                        when += parse_duration(a["offset"])
                if when > now:
                    res.effects.append({"type": "schedule", "state": a["schedule"],
                                        "run_at": when.isoformat(timespec="seconds")})

    # ---------------------------------------------------------------- flow
    def _next(self, spec: Any, session: dict, answer: Any) -> str | None:
        if spec is None or isinstance(spec, str):
            return spec
        by = spec.get("by", "answer")
        if by == "answer":
            key = answer.get("id") if isinstance(answer, dict) else str(answer)
        else:
            val = session["vars"].get(by.split(":", 1)[1], "")
            key = val.get("id") if isinstance(val, dict) else str(val)
        return spec["map"].get(key, spec["map"].get("*"))

    def enter(self, session: dict, state: str, now: datetime, scheduled: bool = False) -> Result:
        res = Result()
        steps = 0
        while state:
            steps += 1
            if steps > MAX_STEPS:
                raise RuntimeError(f"flow loop near state {state!r}")
            st = self.states[state]
            skip = st.get("skip_if_recent")
            if scheduled and steps == 1 and skip:
                last = session["vars"].get(skip["var"])
                if last and now - datetime.fromisoformat(last) < timedelta(days=skip["days"]):
                    return res
            self._actions(st.get("do"), session, now, res)
            for line in st.get("say", []):
                res.messages.append({"type": "text", "text": self.render(line, session)})
            res.messages += self._send_items(st.get("send", []), session)
            if st.get("ask"):
                res.messages.append(self._ask_message(st["ask"], session))
                session["state"], session["waiting"] = state, True
                return res
            state = self._next(st.get("next"), session, None)
        session["state"], session["waiting"] = None, False
        return res

    def _match(self, ask: dict, inbound: dict) -> Any:
        text = (inbound.get("text") or "").strip()
        if ask.get("type", "text") == "text":
            check = ask.get("validate", "any")
            if not text:
                return None
            if check == "phone" and len(re.sub(r"\D", "", text)) < 10:
                return None
            if check == "number" and not re.fullmatch(r"\d+(\.\d+)?", text):
                return None
            return text
        opts = ask["options"]
        oid = inbound.get("id")
        low = text.lower()
        for i, o in enumerate(opts, 1):
            if oid == o["id"] or low in (o["id"].lower(), o["title"].lower(), str(i)):
                return {k: o[k] for k in o}
        return None

    def handle(self, session: dict, inbound: dict, now: datetime) -> Result:
        """inbound = {'text': str} or {'id': option_id, 'text': title}"""
        text = (inbound.get("text") or "").strip().lower()
        keywords = self.flow.get("keywords", {})
        if inbound.get("id") is None and text in keywords:
            return self.enter(session, keywords[text], now)
        if not session.get("waiting") or session.get("state") not in self.states:
            return self.enter(session, self.flow["start"], now)
        st = self.states[session["state"]]
        answer = self._match(st["ask"], inbound)
        if answer is None:
            res = Result()
            res.messages.append({"type": "text", "text": self.render(
                st["ask"].get("error", "Please neeche diye options mein se chuniye 👇"), session)})
            res.messages.append(self._ask_message(st["ask"], session))
            return res
        if st.get("save"):
            session["vars"][st["save"]] = answer
        res = Result()
        self._actions(st.get("then"), session, now, res)
        res.extend(self.enter(session, self._next(st.get("next"), session, answer), now))
        return res

    def start(self, session: dict, now: datetime, entry: str | None = None) -> Result:
        state = self.flow.get("entries", {}).get(entry, self.flow["start"]) if entry else self.flow["start"]
        return self.enter(session, state, now)

    def run_scheduled(self, session: dict, state: str, now: datetime) -> Result:
        return self.enter(session, state, now, scheduled=True)

    def owner_action(self, command: str, record: dict, session: dict, now: datetime, args: str = "") -> Result:
        spec = self.flow.get("owner_commands", {})[command]
        extra = {**record, "args": args}
        res = Result()
        res.messages.append({"type": "text", "text": self.render(spec["say"], session, extra)})
        if spec.get("doc_from_args") and args:
            res.messages.append({"type": "document", "url": args.split()[0],
                                 "filename": self.render(spec.get("filename", "Document.pdf"), session, extra),
                                 "caption": ""})
        if spec.get("schedule"):
            self._actions([{"schedule": spec["schedule"]["state"], "after": spec["schedule"]["after"]}],
                          session, now, res)
        return res
