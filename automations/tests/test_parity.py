"""The Python engine (WhatsApp server) and the JS engine (website demos) must
produce identical transcripts for the same flow + inputs."""
from __future__ import annotations

import json
import shutil
import subprocess
from datetime import datetime, timedelta
from pathlib import Path

import pytest

from aflame.engine import Engine, new_session
from aflame.runtime import load_flow

HERE = Path(__file__).resolve().parent
FLOWS = sorted(p.stem for p in (HERE.parent / "flows").glob("*.json"))
NOW = datetime(2026, 11, 25, 20, 0)


def build_scenario(flow_id: str) -> dict:
    """Script: entries + demo script + every scheduled state + every owner command."""
    flow = load_flow(flow_id)
    eng = Engine(flow)
    session = new_session("919800000000", "Rahul")
    steps, scheduled = [], []
    now = NOW
    for entry in flow.get("entries", {}):
        steps.append({"kind": "start", "entry": entry, "now": now.isoformat()})
        eng.start(new_session(), now, entry)
    for text in flow["demo_script"]:
        steps.append({"kind": "in", "inbound": {"text": text}, "now": now.isoformat()})
        res = eng.handle(session, {"text": text}, now)
        scheduled += [e for e in res.effects if e["type"] == "schedule"]
        now += timedelta(minutes=1)
    for job in scheduled:
        steps.append({"kind": "scheduled", "state": job["state"], "now": job["run_at"]})
    # answer a scheduled ask with its first option, and try an invalid one
    steps.append({"kind": "in", "inbound": {"text": "1"}, "now": (now + timedelta(days=200)).isoformat()})
    steps.append({"kind": "in", "inbound": {"text": "something odd"}, "now": (now + timedelta(days=200)).isoformat()})
    for cmd in flow.get("owner_commands", {}):
        steps.append({"kind": "owner", "command": cmd, "record": {"id": "X101", "name": "Rahul"},
                      "args": "https://example.org/r.pdf Maths 18/25", "now": now.isoformat()})
    return {"flow": flow, "steps": steps}


def run_python(sc: dict) -> list:
    eng = Engine(sc["flow"])
    session = new_session("919800000000", "Rahul")
    out = []
    for step in sc["steps"]:
        now = datetime.fromisoformat(step["now"])
        if step["kind"] == "in":
            res = eng.handle(session, step["inbound"], now)
        elif step["kind"] == "start":
            res = eng.start(session, now, step["entry"])
        elif step["kind"] == "scheduled":
            res = eng.run_scheduled(session, step["state"], now)
        else:
            res = eng.owner_action(step["command"], step["record"], session, now, step["args"])
        out.append({"messages": res.messages, "effects": res.effects, "state": session["state"],
                    "vars": json.loads(json.dumps(session["vars"]))})
    return out


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_python_and_js_engines_match(tmp_path):
    scenarios = [build_scenario(f) for f in FLOWS]
    path = tmp_path / "scenarios.json"
    path.write_text(json.dumps(scenarios, ensure_ascii=False), encoding="utf-8")
    proc = subprocess.run(["node", str(HERE / "parity_runner.mjs"), str(path)], capture_output=True,
                          text=True, encoding="utf-8", timeout=60)
    assert proc.returncode == 0, proc.stderr
    js = json.loads(proc.stdout)
    for flow_id, sc, js_out in zip(FLOWS, scenarios, js):
        py_out = run_python(sc)
        assert len(py_out) == len(js_out)
        for i, (a, b) in enumerate(zip(py_out, js_out)):
            assert a == b, f"{flow_id} step {i} ({sc['steps'][i]}) differs:\nPY {a}\nJS {b}"
