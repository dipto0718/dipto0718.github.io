"""End-to-end tests for every business flow (no network, virtual clock)."""
from __future__ import annotations

import json
from datetime import datetime, timedelta
from pathlib import Path

import pytest

from aflame.engine import Engine, new_session, resolve_when
from aflame.runtime import MemorySender, Runtime, load_flow
from aflame.store import Store

OWNER, ME = "910000000001", "919800000000"
FLOWS = sorted(p.stem for p in (Path(__file__).resolve().parent.parent / "flows").glob("*.json"))


class Clock:
    def __init__(self, now=datetime(2026, 11, 25, 20, 0)):  # a Wednesday evening
        self.now = now

    def __call__(self):
        return self.now


def make(flow_id):
    clock, sender = Clock(), MemorySender()
    rt = Runtime([{"id": "b", "flow": flow_id, "owner_phone": OWNER}], Store(), sender, clock)
    return rt, sender, clock


def say(rt, sender, text=None, oid=None):
    rt.inbound("b", ME, {"text": text, "id": oid}, name="Rahul")
    return sender.drain()


def to_me(out):
    return [m for _, to, m in out if to == ME]


def to_owner(out):
    return [m["text"] for _, to, m in out if to == OWNER]


def last_ask(out):
    return [m for m in to_me(out) if m["type"] in ("buttons", "list")][-1]


def skip_to_next_job(rt, sender, clock):
    job = rt.store.next_job()
    assert job, "expected a scheduled job"
    clock.now = datetime.fromisoformat(job["run_at"]) + timedelta(seconds=1)
    rt.run_due_jobs()
    return job, sender.drain()


# ------------------------------------------------------------------ structure
@pytest.mark.parametrize("flow_id", FLOWS)
def test_flow_is_well_formed(flow_id):
    flow = load_flow(flow_id)
    states = flow["states"]
    assert flow["start"] in states
    targets = list(flow.get("keywords", {}).values()) + list(flow.get("entries", {}).values())
    for name, st in states.items():
        nxt = st.get("next")
        if isinstance(nxt, str):
            targets.append(nxt)
        elif isinstance(nxt, dict):
            targets += list(nxt["map"].values())
        for a in (st.get("do") or []) + (st.get("then") or []):
            if "schedule" in a:
                targets.append(a["schedule"])
        if st.get("ask"):
            ask = st["ask"]
            if ask["type"] == "buttons":
                assert len(ask["options"]) <= 3, f"{name}: WhatsApp allows max 3 buttons"
                assert all(len(o["title"]) <= 20 for o in ask["options"]), f"{name}: button title > 20 chars"
            if ask["type"] == "list":
                assert len(ask["options"]) <= 10
                assert all(len(o["title"]) <= 24 for o in ask["options"]), f"{name}: list title > 24 chars"
    for spec in flow.get("owner_commands", {}).values():
        if spec.get("schedule"):
            targets.append(spec["schedule"]["state"])
    missing = {t for t in targets if t not in states}
    assert not missing, f"unknown states: {missing}"


@pytest.mark.parametrize("flow_id", FLOWS)
def test_demo_script_runs_without_errors(flow_id):
    rt, sender, _ = make(flow_id)
    for line in load_flow(flow_id)["demo_script"]:
        out = say(rt, sender, line)
        assert not any("Please neeche" in m.get("text", "") for m in to_me(out)), f"rejected input {line!r}"


# ------------------------------------------------------------------ restaurant
def test_restaurant_order_to_review_and_weekend_offer():
    rt, sender, clock = make("restaurant")
    out = say(rt, sender, "hi")
    assert last_ask(out)["type"] == "list"
    say(rt, sender, oid="chicken")
    say(rt, sender, oid="q2")
    out = say(rt, sender, "Flat 4B, Salt Lake")
    assert "Total: ₹480" in to_me(out)[0]["text"]
    out = say(rt, sender, oid="upi")
    assert "upi://pay?pa=yourshop%40upi" in to_me(out)[0]["text"] and "am=480" in to_me(out)[0]["text"]
    out = say(rt, sender, oid="paid")
    assert "#BH101" in to_me(out)[0]["text"]
    assert "New order #BH101" in to_owner(out)[0]
    assert rt.store.records("b", "orders")[0]["total"] == "480"

    rt.inbound("b", OWNER, {"text": "ready BH101"})
    out = sender.drain()
    assert "ready" in to_me(out)[0]["text"] and to_owner(out)[0].startswith("✅ ready")
    rt.inbound("b", OWNER, {"text": "delivered bh101"})
    sender.drain()
    assert rt.store.find_record("b", "orders", "BH101")["status"] == "delivered"

    job, out = skip_to_next_job(rt, sender, clock)
    assert job["state"] == "feedback" and last_ask(out)["type"] == "buttons"
    out = say(rt, sender, oid="great")
    assert "g.page" in to_me(out)[0]["text"]
    job, out = skip_to_next_job(rt, sender, clock)
    assert job["state"] == "weekend_offer" and "10% OFF" in to_me(out)[0]["text"]


def test_restaurant_bad_feedback_alerts_owner_and_unknown_order():
    rt, sender, clock = make("restaurant")
    for step in (("hi", None), (None, "veg"), (None, "q1"), ("Park St", None), (None, "cod")):
        say(rt, sender, *step)
    rt.inbound("b", OWNER, {"text": "delivered BH101"})
    sender.drain()
    skip_to_next_job(rt, sender, clock)
    out = say(rt, sender, oid="bad")
    assert any("Bad feedback" in t for t in to_owner(out))
    rt.inbound("b", OWNER, {"text": "ready BH999"})
    assert "nahi mila" in to_owner(sender.drain())[0]


def test_invalid_choice_reasks():
    rt, sender, _ = make("restaurant")
    say(rt, sender, "hi")
    out = say(rt, sender, "pizza")
    assert "Please" in to_me(out)[0]["text"] and to_me(out)[1]["type"] == "list"
    out = say(rt, sender, "2")  # option number works
    assert "Mutton Biryani" in last_ask(out)["text"]


# ------------------------------------------------------------------------ gym
def test_gym_trial_reminders_join_absence_and_renewal():
    rt, sender, clock = make("gym")
    rt.start("b", ME, "lead", name="Rohit")
    out = sender.drain()
    assert "free trial form" in to_me(out)[0]["text"]
    out = say(rt, sender, oid="t2")  # tomorrow 19:00
    assert "Trial booked" in to_owner(out)[0]
    jobs = sorted(rt.store.jobs(), key=lambda j: j["run_at"])
    assert [j["state"] for j in jobs] == ["trial_reminder", "trial_followup"]
    assert jobs[0]["run_at"] == "2026-11-26T17:00:00" and jobs[1]["run_at"] == "2026-11-26T22:00:00"

    skip_to_next_job(rt, sender, clock)
    job, out = skip_to_next_job(rt, sender, clock)
    assert job["state"] == "trial_followup" and last_ask(out)["type"] == "buttons"
    say(rt, sender, oid="m3")
    out = say(rt, sender, oid="paid")
    assert any("New member" in t for t in to_owner(out))
    states = sorted(j["state"] for j in rt.store.jobs())
    assert states == ["absent_check", "renewal"]

    # member checks in on day 3 → the first absence check is skipped
    clock.now += timedelta(days=3)
    say(rt, sender, "checkin")
    clock.now += timedelta(days=2, minutes=5)
    rt.run_due_jobs()
    assert sender.drain() == []
    # no check-in for 5 more days → alert owner + nudge member
    job, out = skip_to_next_job(rt, sender, clock)
    assert job["state"] == "absent_check"
    assert any("5 din se gym nahi aaya" in t for t in to_owner(out))
    renewal = next(j for j in rt.store.jobs() if j["state"] == "renewal")
    assert renewal["run_at"].startswith("2027-02-")  # ~83 days after joining


# ---------------------------------------------------------------- real estate
@pytest.mark.parametrize("budget,timeline,purpose,band", [
    ("b3", "t1", "p1", "hot"), ("b2", "t2", "p2", "warm"), ("b1", "t3", "p2", "cold")])
def test_real_estate_scoring(budget, timeline, purpose, band):
    rt, sender, _ = make("real_estate")
    rt.start("b", ME, "lead", name="Amit")
    first = to_me(sender.drain())
    assert any(m["type"] == "location" for m in first)
    say(rt, sender, oid=budget)
    say(rt, sender, oid=timeline)
    out = say(rt, sender, oid=purpose)
    lead = rt.store.records("b", "leads")[0]
    assert lead["lead_band"] == band
    hot_alert = any("HOT lead" in t for t in to_owner(out))
    assert hot_alert == (band == "hot")
    if band == "cold":
        assert rt.store.next_job()["state"] == "nurture_ping"
    else:
        assert last_ask(out)["type"] == "list"


def test_real_estate_visit_schedules_reminder_and_followups():
    rt, sender, clock = make("real_estate")
    for oid in (None, "b4", "t1", "p1", "s1"):
        say(rt, sender, "hi" if oid is None else None, oid)
    states = [j["state"] for j in sorted(rt.store.jobs(), key=lambda j: j["run_at"])]
    assert states == ["visit_reminder", "follow1", "follow2", "follow3"]
    assert rt.store.next_job()["run_at"] == "2026-11-27T11:00:00"  # Sat 11:00 minus 1 day
    _, out = skip_to_next_job(rt, sender, clock)
    assert any(m["type"] == "location" for m in to_me(out))


# ---------------------------------------------------------------------- salon
def test_salon_bridal_booking_and_owner_done():
    rt, sender, clock = make("salon")
    say(rt, sender, "hi")
    say(rt, sender, oid="bridal")
    say(rt, sender, oid="premium")
    say(rt, sender, "12 Dec")
    out = say(rt, sender, oid="s2")
    assert "am=5000" in to_me(out)[0]["text"]
    out = say(rt, sender, oid="paid")
    assert "#GS101" in to_me(out)[0]["text"] and "done GS101" in to_owner(out)[0]
    rt.inbound("b", OWNER, {"text": "done GS101"})
    out = sender.drain()
    assert "Congratulations" in to_me(out)[0]["text"]
    states = {j["state"] for j in rt.store.jobs()}
    assert {"trial_reminder", "review_ask"} <= states


def test_salon_service_rebook_after_30_days():
    rt, sender, clock = make("salon")
    for step in (("hi", None), (None, "service"), (None, "spa"), (None, "b")):
        say(rt, sender, *step)
    rebook = next(j for j in rt.store.jobs() if j["state"] == "rebook")
    assert rebook["run_at"].startswith("2026-12-26T11:00")


# ------------------------------------------------------------------- coaching
def test_coaching_demo_admission_fee_and_report():
    rt, sender, clock = make("coaching")
    for step in (("hi", None), (None, "c10"), (None, "maths"), (None, "yes"), (None, "sat")):
        say(rt, sender, *step)
    assert [j["state"] for j in sorted(rt.store.jobs(), key=lambda j: j["run_at"])] == [
        "demo_reminder", "demo_followup"]
    skip_to_next_job(rt, sender, clock)
    skip_to_next_job(rt, sender, clock)
    say(rt, sender, oid="yes")
    out = say(rt, sender, "Aarav Sharma")
    assert "BM101" not in to_me(out)[0]["text"] and "Aarav Sharma" in to_me(out)[0]["text"]
    out = say(rt, sender, oid="paid")
    assert "Student ID: BM101" in to_me(out)[0]["text"]
    fee_job = rt.store.next_job()
    assert fee_job["state"] == "fee_due" and fee_job["run_at"] == "2026-12-05T10:00:00"
    rt.inbound("b", OWNER, {"text": "report BM101 Maths 18/25 · Attendance 6/6"})
    out = sender.drain()
    assert "18/25" in to_me(out)[0]["text"] and "Aarav Sharma" in to_me(out)[0]["text"]
    _, out = skip_to_next_job(rt, sender, clock)
    assert "Fee reminder" in to_me(out)[0]["text"]
    say(rt, sender, oid="paid")
    assert rt.store.next_job()["run_at"] == "2027-01-05T10:00:00"  # rolls to next month


# --------------------------------------------------------------------- clinic
def test_clinic_missed_call_to_report_and_repeat():
    rt, sender, clock = make("clinic")
    rt.start("b", ME, "missed_call")
    assert "call miss ho gaya" in to_me(sender.drain())[0]["text"]
    for step in ((None, "yes"), (None, "sugar"), (None, "h7"), ("12 Lake Road", None)):
        out = say(rt, sender, *step)
    assert "#CC101" in to_me(out)[0]["text"] and "₹600" in to_me(out)[0]["text"]
    night = rt.store.next_job()
    assert night["state"] == "night_reminder" and night["run_at"] == "2026-11-25T21:00:00"
    _, out = skip_to_next_job(rt, sender, clock)
    assert "sirf paani" in to_me(out)[0]["text"]
    rt.inbound("b", OWNER, {"text": "report CC101 https://lab.example/r/CC101.pdf"})
    out = sender.drain()
    doc = [m for m in to_me(out) if m["type"] == "document"][0]
    assert doc["url"].endswith("CC101.pdf") and doc["filename"] == "Report_CC101.pdf"
    _, out = skip_to_next_job(rt, sender, clock)
    assert "3 mahine" in to_me(out)[0]["text"]


# ---------------------------------------------------------------- engine bits
def test_resolve_when():
    now = datetime(2026, 11, 25, 20, 0)  # Wednesday
    assert resolve_when("tomorrow 07:00", now) == datetime(2026, 11, 26, 7, 0)
    assert resolve_when("sat 11:00", now) == datetime(2026, 11, 28, 11, 0)
    assert resolve_when("wed 10:00", now) == datetime(2026, 12, 2, 10, 0)
    assert resolve_when("monthday:5 10:00", now) == datetime(2026, 12, 5, 10, 0)
    assert resolve_when("monthday:5 10:00", datetime(2026, 12, 20)) == datetime(2027, 1, 5, 10, 0)
    assert resolve_when("+90d 10:00", now) == datetime(2027, 2, 23, 10, 0)


def test_keywords_restart_any_time():
    eng = Engine(load_flow("restaurant"))
    s = new_session(ME, "Rahul")
    now = datetime(2026, 11, 25, 20, 0)
    eng.handle(s, {"text": "hi"}, now)
    eng.handle(s, {"id": "egg"}, now)
    res = eng.handle(s, {"text": "MENU"}, now)
    assert res.messages[-1]["type"] == "list" and s["state"] == "welcome"


# ------------------------------------------------------------ privacy / dbms
def test_store_persists_and_encrypts_at_rest(tmp_path, monkeypatch):
    monkeypatch.delenv("AFLAME_DATA_KEY", raising=False)
    path = tmp_path / "aflame.db"
    st = Store(path)
    st.add_record("b", "orders", {"id": "x1", "phone": "919812345678", "name": "Priya Sen", "address": "Lake Road"})
    st.put_session("b", "919812345678", {"vars": {"address": "Lake Road"}, "contact": {"name": "Priya Sen"}})
    st.close()
    raw = b"".join(p.read_bytes() for p in tmp_path.glob("aflame.db*") if p.suffix != ".key")
    for secret in (b"919812345678", b"Priya Sen", b"Lake Road"):
        assert secret not in raw, f"{secret!r} leaked in plain text"
    again = Store(path)  # same key file → readable
    assert again.find_record("b", "orders", "X1")["name"] == "Priya Sen"
    assert again.get_session("b", "+91 98123 45678")["contact"]["name"] == "Priya Sen"


def test_wrong_key_cannot_read(tmp_path, monkeypatch):
    from cryptography.fernet import Fernet
    monkeypatch.setenv("AFLAME_DATA_KEY", Fernet.generate_key().decode())
    Store(tmp_path / "x.db").add_record("b", "orders", {"id": "A1", "phone": "1"})
    monkeypatch.setenv("AFLAME_DATA_KEY", Fernet.generate_key().decode())
    with pytest.raises(RuntimeError, match="cannot decrypt"):
        Store(tmp_path / "x.db").find_record("b", "orders", "A1")


def test_tenant_isolation_and_erasure():
    st = Store()
    st.add_record("clinic-a", "bookings", {"id": "CC101", "phone": "919800000001", "name": "A"})
    st.add_record("clinic-b", "bookings", {"id": "CC101", "phone": "919800000002", "name": "B"})
    assert st.find_record("clinic-a", "bookings", "CC101")["name"] == "A"
    assert st.find_record("clinic-b", "bookings", "CC101")["name"] == "B"
    assert st.records("clinic-c", "bookings") == []
    st.add_job({"biz": "clinic-a", "phone": "919800000001", "state": "x", "run_at": "2030-01-01T00:00:00"})
    st.put_session("clinic-a", "919800000001", {"vars": {}})
    assert st.export_contact("clinic-a", "919800000001")["records"][0]["name"] == "A"
    assert st.delete_contact("clinic-a", "919800000001") == 3
    assert st.find_record("clinic-a", "bookings", "CC101") is None
    assert st.find_record("clinic-b", "bookings", "CC101") is not None  # other tenant untouched


def test_sql_injection_is_inert():
    st = Store()
    st.add_record("b", "orders", {"id": "A1", "phone": "1"})
    assert st.find_record("b", "orders", "A1' OR '1'='1") is None
    assert st.records("b", "orders; DROP TABLE records;--") == []
    assert st.find_record("b", "orders", "A1")


def test_owner_messages_carry_aflame_mark_and_optional_customer_mark():
    clock, sender = Clock(), MemorySender()
    rt = Runtime([{"id": "b", "flow": "gym", "owner_phone": OWNER, "show_brand": True}], Store(), sender, clock)
    rt.inbound("b", ME, {"text": "hi"})
    first = sender.drain()
    assert to_me(first)[-1]["text"].startswith("⚡ Powered by Aflame-d-Blue")
    rt.inbound("b", ME, {"text": "hi"})
    assert not any("Powered by" in m.get("text", "") for m in to_me(sender.drain()))  # only once
    rt.inbound("b", ME, {"id": "trial"})
    out = rt.inbound("b", ME, {"id": "t1"}) and sender.drain()
    assert "⚡ Aflame-d-Blue" in to_owner(out)[0]
