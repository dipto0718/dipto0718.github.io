"""FastAPI server: WhatsApp webhook + lead / missed-call hooks + scheduler.

Run:  uvicorn aflame.app:app --port 8000
Env:  WA_TOKEN, WA_VERIFY_TOKEN, WA_APP_SECRET, ADMIN_TOKEN, DRY_RUN=1,
      BUSINESSES=config/businesses.json, STORE=data/aflame.db, REPORT_HOUR=22
"""
from __future__ import annotations

import asyncio
import hmac
import json
import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path

from fastapi import FastAPI, Header, HTTPException, Request, Response
from pydantic import BaseModel

from .brand import AUTHOR, BRAND_NAME, BRAND_URL
from .runtime import MemorySender, Runtime
from .store import Store
from .whatsapp import WhatsAppSender, parse_webhook, verify_signature

log = logging.getLogger("aflame")
ROOT = Path(__file__).resolve().parent.parent


def _load_businesses() -> list[dict]:
    path = Path(os.getenv("BUSINESSES", ROOT / "config" / "businesses.json"))
    if not path.exists():
        path = ROOT / "config" / "businesses.example.json"
    return json.loads(path.read_text(encoding="utf-8"))


def build_runtime() -> Runtime:
    dry = os.getenv("DRY_RUN", "1") == "1" or not os.getenv("WA_TOKEN")
    sender = MemorySender() if dry else WhatsAppSender(os.environ["WA_TOKEN"])
    store = Store(os.getenv("STORE", ROOT / "data" / "aflame.db"))
    return Runtime(_load_businesses(), store, sender)


runtime = build_runtime()


async def scheduler_loop() -> None:
    last_report = None
    hour = int(os.getenv("REPORT_HOUR", "22"))
    while True:
        try:
            runtime.run_due_jobs()
            now = datetime.now()
            if now.hour == hour and last_report != now.date():
                for biz_id in runtime.biz:
                    runtime.daily_report(biz_id)
                runtime.store.purge_idle_sessions(int(os.getenv("SESSION_RETENTION_DAYS", "180")))
                last_report = now.date()
        except Exception:  # keep the loop alive no matter what
            log.exception("scheduler tick failed")
        await asyncio.sleep(30)


@asynccontextmanager
async def lifespan(_: FastAPI):
    task = asyncio.create_task(scheduler_loop())
    yield
    task.cancel()


app = FastAPI(title="Aflame-d-Blue Automations", version="1.0.0", lifespan=lifespan,
              description=f"WhatsApp automation server by {AUTHOR} · {BRAND_NAME} · {BRAND_URL}")


@app.middleware("http")
async def brand_and_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Powered-By"] = f"{BRAND_NAME} ({BRAND_URL})"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    return response


def _admin(token: str | None) -> None:
    expected = os.getenv("ADMIN_TOKEN")
    if not expected:
        if isinstance(runtime.sender, MemorySender):
            return  # local dry-run: admin routes open for testing
        raise HTTPException(503, "set ADMIN_TOKEN before exposing admin routes")
    if not token or not hmac.compare_digest(token, expected):
        raise HTTPException(401, "bad admin token")


@app.get("/health")
def health():
    return {"ok": True, "businesses": len(runtime.biz), "pending_jobs": len(runtime.store.jobs()),
            "powered_by": f"{BRAND_NAME} · {BRAND_URL}"}


@app.get("/webhook")
def verify(request: Request):
    q = request.query_params
    if q.get("hub.mode") == "subscribe" and q.get("hub.verify_token") == os.getenv("WA_VERIFY_TOKEN"):
        return Response(q.get("hub.challenge", ""), media_type="text/plain")
    raise HTTPException(403, "verification failed")


@app.post("/webhook")
async def webhook(request: Request, x_hub_signature_256: str | None = Header(default=None)):
    body = await request.body()
    if not verify_signature(os.getenv("WA_APP_SECRET", ""), body, x_hub_signature_256):
        raise HTTPException(401, "bad signature")
    for ev in parse_webhook(json.loads(body or b"{}")):
        biz = runtime.by_phone_number_id(ev["phone_number_id"])
        if biz:
            runtime.inbound(biz["id"], ev["from"], ev["inbound"], name=ev["name"])
    return {"ok": True}


class Lead(BaseModel):
    business: str
    phone: str
    name: str = ""


@app.post("/hooks/lead")
def lead(body: Lead, x_admin_token: str | None = Header(default=None)):
    """Facebook/Instagram lead form, website form, Zapier/Make → starts the 'lead' entry."""
    _admin(x_admin_token)
    if body.business not in runtime.biz:
        raise HTTPException(404, "unknown business")
    res = runtime.start(body.business, body.phone, "lead", name=body.name)
    return {"ok": True, "messages": res.messages}


@app.api_route("/hooks/missed-call", methods=["GET", "POST"])
def missed_call(business: str, phone: str, x_admin_token: str | None = Header(default=None)):
    """Point your IVR / telephony provider's missed-call webhook here."""
    _admin(x_admin_token)
    if business not in runtime.biz:
        raise HTTPException(404, "unknown business")
    res = runtime.start(business, phone, "missed_call")
    return {"ok": True, "messages": res.messages}


class Simulate(BaseModel):
    business: str
    phone: str = "919999999999"
    text: str = ""
    id: str | None = None


@app.post("/simulate")
def simulate(body: Simulate, x_admin_token: str | None = Header(default=None)):
    """Talk to a bot over HTTP without WhatsApp (handy for testing a new flow)."""
    _admin(x_admin_token)
    res = runtime.inbound(body.business, body.phone, {"text": body.text, "id": body.id})
    return {"messages": res.messages, "effects": res.effects}


def _known(business: str) -> None:
    if business not in runtime.biz:
        raise HTTPException(404, "unknown business")


@app.get("/admin/{business}/records/{table}")
def records(business: str, table: str, x_admin_token: str | None = Header(default=None)):
    _admin(x_admin_token)
    _known(business)
    return runtime.store.records(business, table)


@app.get("/admin/{business}/contact/{phone}")
def export_contact(business: str, phone: str, x_admin_token: str | None = Header(default=None)):
    """Data export for one customer (access request)."""
    _admin(x_admin_token)
    _known(business)
    return runtime.store.export_contact(business, phone)


@app.delete("/admin/{business}/contact/{phone}")
def erase_contact(business: str, phone: str, x_admin_token: str | None = Header(default=None)):
    """Right to erasure: removes the customer's session, records and pending jobs."""
    _admin(x_admin_token)
    _known(business)
    return {"deleted_rows": runtime.store.delete_contact(business, phone)}
