"""WhatsApp Cloud API adapter (Meta Graph API).

Converts the engine's neutral messages into Cloud API payloads, sends them,
and parses incoming webhook events.

Note: WhatsApp only allows free-form messages within 24 hours of the
customer's last message. Business-initiated messages (reminders, lead
replies) outside that window need an approved template — configure them per
business under "templates" (state name -> template name).
"""
from __future__ import annotations

import hashlib
import hmac
import logging

import httpx

log = logging.getLogger("aflame.whatsapp")
GRAPH = "https://graph.facebook.com/v21.0"


def to_payload(to: str, msg: dict) -> dict:
    base = {"messaging_product": "whatsapp", "to": to}
    t = msg["type"]
    if t == "text":
        return {**base, "type": "text", "text": {"body": msg["text"][:4096], "preview_url": True}}
    if t == "buttons":
        return {**base, "type": "interactive", "interactive": {
            "type": "button", "body": {"text": msg["text"][:1024]},
            "action": {"buttons": [{"type": "reply", "reply": {"id": o["id"], "title": o["title"][:20]}}
                                   for o in msg["options"][:3]]}}}
    if t == "list":
        rows = [{"id": o["id"], "title": o["title"][:24], **({"description": o["desc"][:72]} if o.get("desc") else {})}
                for o in msg["options"][:10]]
        return {**base, "type": "interactive", "interactive": {
            "type": "list", "body": {"text": msg["text"][:1024]},
            "action": {"button": msg.get("button", "Options")[:20], "sections": [{"title": "Options", "rows": rows}]}}}
    if t == "document":
        return {**base, "type": "document", "document": {
            "link": msg["url"], "filename": msg.get("filename", "file.pdf"), "caption": msg.get("caption", "")}}
    if t == "image":
        return {**base, "type": "image", "image": {"link": msg["url"], "caption": msg.get("caption", "")}}
    if t == "location":
        return {**base, "type": "location", "location": {
            "latitude": float(msg["lat"]), "longitude": float(msg["lng"]),
            "name": msg.get("name", ""), "address": msg.get("address", "")}}
    if t == "template":
        return {**base, "type": "template", "template": {
            "name": msg["name"], "language": {"code": msg.get("lang", "en")},
            "components": [{"type": "body", "parameters": [{"type": "text", "text": p} for p in msg.get("params", [])]}]}}
    raise ValueError(f"unknown message type {t}")


class WhatsAppSender:
    def __init__(self, token: str, timeout: float = 15.0):
        self.client = httpx.Client(timeout=timeout, headers={"Authorization": f"Bearer {token}"})

    def send(self, business: dict, to: str, message: dict, proactive: bool = False) -> None:
        payload = to_payload(to, message)
        r = self.client.post(f"{GRAPH}/{business['phone_number_id']}/messages", json=payload)
        if r.status_code >= 400:
            log.error("send failed %s → ***%s: %s", business["id"], to[-4:], r.text[:300])


def verify_signature(app_secret: str, body: bytes, header: str | None) -> bool:
    if not app_secret:
        return True
    if not header or not header.startswith("sha256="):
        return False
    expected = hmac.new(app_secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, header.split("=", 1)[1])


def parse_webhook(payload: dict) -> list[dict]:
    """Return [{phone_number_id, from, name, inbound:{text,id}}] for each customer message."""
    events = []
    for entry in payload.get("entry", []):
        for change in entry.get("changes", []):
            value = change.get("value", {})
            pnid = value.get("metadata", {}).get("phone_number_id")
            names = {c.get("wa_id"): c.get("profile", {}).get("name", "") for c in value.get("contacts", [])}
            for m in value.get("messages", []):
                inbound: dict = {}
                if m.get("type") == "text":
                    inbound = {"text": m["text"]["body"]}
                elif m.get("type") == "interactive":
                    it = m["interactive"]
                    reply = it.get("button_reply") or it.get("list_reply") or {}
                    inbound = {"id": reply.get("id"), "text": reply.get("title", "")}
                elif m.get("type") == "button":  # quick-reply on a template
                    inbound = {"text": m["button"].get("text", "")}
                else:
                    inbound = {"text": ""}
                events.append({"phone_number_id": pnid, "from": m.get("from"),
                               "name": names.get(m.get("from"), ""), "inbound": inbound})
    return events
