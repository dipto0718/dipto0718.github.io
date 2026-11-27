"""HTTP layer tests: webhook verify, signature check, parsing, hooks, payloads."""
from __future__ import annotations

import hashlib
import hmac
import json

import pytest
from fastapi.testclient import TestClient

from aflame import app as app_module
from aflame.whatsapp import parse_webhook, to_payload, verify_signature


@pytest.fixture()
def client(monkeypatch, tmp_path):
    monkeypatch.setenv("WA_VERIFY_TOKEN", "village-secret")
    monkeypatch.setenv("STORE", str(tmp_path / "aflame.db"))
    monkeypatch.delenv("WA_APP_SECRET", raising=False)
    monkeypatch.delenv("ADMIN_TOKEN", raising=False)
    app_module.runtime = app_module.build_runtime()
    return TestClient(app_module.app)


def wa_event(pnid, sender, **message):
    return {"entry": [{"changes": [{"value": {
        "metadata": {"phone_number_id": pnid},
        "contacts": [{"wa_id": sender, "profile": {"name": "Rahul"}}],
        "messages": [{"from": sender, **message}]}}]}]}


def test_health(client):
    body = client.get("/health").json()
    assert body["ok"] and body["businesses"] == 6 and "Aflame-d-Blue" in body["powered_by"]


def test_webhook_verification(client):
    ok = client.get("/webhook", params={"hub.mode": "subscribe", "hub.verify_token": "village-secret", "hub.challenge": "42"})
    assert ok.status_code == 200 and ok.text == "42"
    bad = client.get("/webhook", params={"hub.mode": "subscribe", "hub.verify_token": "nope", "hub.challenge": "42"})
    assert bad.status_code == 403


def test_webhook_message_reaches_the_right_bot(client):
    pnid = app_module.runtime.biz["demo-restaurant"]["phone_number_id"]
    r = client.post("/webhook", json=wa_event(pnid, "919811111111", type="text", text={"body": "hi"}))
    assert r.status_code == 200
    outbox = app_module.runtime.sender.drain()
    assert outbox and outbox[-1][2]["type"] == "list"
    r = client.post("/webhook", json=wa_event(pnid, "919811111111", type="interactive",
                                              interactive={"type": "list_reply", "list_reply": {"id": "egg", "title": "Egg Biryani"}}))
    assert "Egg Biryani" in app_module.runtime.sender.drain()[-1][2]["text"]


def test_signature_is_enforced(client, monkeypatch):
    monkeypatch.setenv("WA_APP_SECRET", "s3cret")
    body = json.dumps({"entry": []}).encode()
    good = "sha256=" + hmac.new(b"s3cret", body, hashlib.sha256).hexdigest()
    assert client.post("/webhook", content=body, headers={"X-Hub-Signature-256": good}).status_code == 200
    assert client.post("/webhook", content=body, headers={"X-Hub-Signature-256": "sha256=bad"}).status_code == 401
    assert verify_signature("", body, None)


def test_lead_and_missed_call_hooks(client):
    r = client.post("/hooks/lead", json={"business": "demo-realestate", "phone": "919822222222", "name": "Amit"})
    assert r.status_code == 200 and any(m["type"] == "location" for m in r.json()["messages"])
    r = client.get("/hooks/missed-call", params={"business": "demo-clinic", "phone": "919833333333"})
    assert "call miss" in r.json()["messages"][0]["text"]
    assert client.post("/hooks/lead", json={"business": "nope", "phone": "1"}).status_code == 404


def test_admin_requires_token_when_set(client, monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "t0ken")
    assert client.get("/admin/demo-restaurant/records/orders").status_code == 401
    assert client.get("/admin/demo-restaurant/records/orders", headers={"X-Admin-Token": "t0ken"}).status_code == 200


def test_simulate_endpoint(client):
    r = client.post("/simulate", json={"business": "demo-gym", "text": "hi"})
    assert r.json()["messages"][-1]["type"] == "buttons"


def test_payload_shapes():
    btn = to_payload("91", {"type": "buttons", "text": "Pick", "options": [{"id": "a", "title": "A very long button title here"}]})
    assert btn["interactive"]["action"]["buttons"][0]["reply"]["title"] == "A very long button ti"[:20]
    lst = to_payload("91", {"type": "list", "text": "Pick", "button": "Menu",
                            "options": [{"id": str(i), "title": f"Item {i}"} for i in range(12)]})
    assert len(lst["interactive"]["action"]["sections"][0]["rows"]) == 10
    loc = to_payload("91", {"type": "location", "lat": "22.58", "lng": "88.47", "name": "X", "address": "Y"})
    assert loc["location"]["latitude"] == 22.58


def test_parse_ignores_status_updates():
    assert parse_webhook({"entry": [{"changes": [{"value": {"statuses": [{"id": "x"}]}}]}]}) == []
