"""Chat with any flow in your terminal, with a virtual clock.

    python cli.py restaurant

Commands:  /skip      jump to the next scheduled message (time travel)
           /owner …   send an owner command, e.g. /owner ready BH101
           /lead      start the 'lead' entry  ·  /missed  start the 'missed_call' entry
           /quit
"""
from __future__ import annotations

import sys
from datetime import datetime, timedelta

from aflame.runtime import MemorySender, Runtime
from aflame.store import Store

OWNER, ME = "910000000001", "919999999999"


class Clock:
    def __init__(self):
        self.now = datetime.now().replace(second=0, microsecond=0)

    def __call__(self):
        return self.now


def show(outbox) -> None:
    for _biz, to, m in outbox:
        who = "👤 OWNER" if to == OWNER else "🤖 BOT"
        if m["type"] == "text":
            print(f"{who}: {m['text']}")
        elif m["type"] in ("buttons", "list"):
            print(f"{who}: {m['text']}")
            for i, o in enumerate(m["options"], 1):
                print(f"        [{i}] {o['title']}" + (f" · {o['desc']}" if o.get("desc") else ""))
        elif m["type"] == "document":
            print(f"{who}: 📎 {m.get('filename')} {m.get('url') or '(link not set)'}")
        elif m["type"] == "location":
            print(f"{who}: 📍 {m.get('name')} · {m.get('address')}")
    print()


def main(flow_id: str) -> None:
    clock, sender = Clock(), MemorySender()
    rt = Runtime([{"id": "demo", "flow": flow_id, "owner_phone": OWNER}], Store(), sender, clock)
    print(f"--- {rt.engines['demo'].flow['title']} · type 'hi' to start (/skip /owner /lead /missed /quit) ---\n")
    while True:
        try:
            text = input("🧑 YOU: ").strip()
        except EOFError:
            break
        if text == "/quit":
            break
        if text == "/skip":
            job = rt.store.next_job()
            if not job:
                print("(koi scheduled message nahi)\n")
                continue
            clock.now = datetime.fromisoformat(job["run_at"]) + timedelta(seconds=1)
            print(f"⏩ {clock.now:%a %d %b %H:%M}")
            rt.run_due_jobs()
        elif text.startswith("/owner "):
            rt.inbound("demo", OWNER, {"text": text[7:]})
        elif text in ("/lead", "/missed"):
            rt.start("demo", ME, "lead" if text == "/lead" else "missed_call", name="Demo")
        else:
            rt.inbound("demo", ME, {"text": text}, name="Demo")
        show(sender.drain())


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "restaurant")
