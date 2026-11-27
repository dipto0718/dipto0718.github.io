# ⚡ Aflame-d-Blue Automations

**WhatsApp automation engine for local businesses, written in Python.**
Built by **Diptanil Chakraborty** · part of [Aflame-d-Blue](../README.md)

One server runs many businesses. Each business is a small **JSON flow**: questions, buttons, reminders, payments and owner alerts. A clinic, gym or restaurant can go live without anyone writing new code.

| Flow | What it automates |
|------|-------------------|
| 🍛 `restaurant` | WhatsApp menu → cart → address → UPI link → kitchen alert → live order status → feedback → Google review → weekend offer |
| 💪 `gym` | Ad lead → free-trial slot → reminders → membership + UPI → check-ins → **5-day absence alert** → renewal reminder |
| 🏢 `real_estate` | Lead in 2 seconds → brochure + price list + location → qualification → **lead score (hot/warm/cold)** → site visit → 3-step follow-up |
| 💇 `salon` | Bridal packages → wedding date → trial slot → UPI advance → reminders → review → 30-day rebooking offer |
| 📚 `coaching` | Enquiry → batches & fees → free demo → admission → UPI fee → weekly report to parents → monthly fee reminder → referral code |
| 🩺 `clinic` | **Missed call → instant WhatsApp** → test + home-collection slot → fasting reminder → technician updates → report PDF → repeat-test reminder |

## How it works

```
WhatsApp Cloud API ──► /webhook ──► Runtime ──► Engine (pure, JSON flow)
Lead forms / IVR   ──► /hooks/*         │            │
                                        ▼            ▼
                              Encrypted SQLite   messages + effects
                              (sessions, records,  (record, notify owner,
                               jobs, counters)      schedule a future state)
Scheduler (every 30s) ──► due jobs ──► reminders, follow-ups, renewals, daily owner report
```

* **`aflame/engine.py`**: the flow interpreter. It is pure: no I/O, no clock, so it is easy to test.
* **`web/engine.js`**: its JavaScript twin. It runs the same flows in the browser for the live demos on the portfolio site. `tests/test_parity.py` proves that both engines give the same output.
* **`web/widget.js`**: an embeddable chat-demo plugin (Shadow DOM, no dependencies).
* **`aflame/runtime.py`**: storage, sending, owner commands and the daily report.
* **`aflame/app.py`**: the FastAPI server (webhook, lead and missed-call hooks, admin and privacy endpoints).

## Data safety (DBMS)

* **SQLite with WAL**, serialised write transactions and indexed queries.
* **Encryption at rest:** every session and record is a Fernet-encrypted blob (AES-128-CBC + HMAC-SHA256). Without `AFLAME_DATA_KEY`, the `.db` file can't be read.
* **No plain-text phone numbers:** lookups use an HMAC-SHA256 hash. The real number exists only inside encrypted data.
* **Tenant isolation:** every query is scoped by business id.
* **Parameterised SQL only.** `tests/test_flows.py::test_sql_injection_is_inert` checks this.
* **Privacy endpoints:** export or erase a customer's data (`GET/DELETE /admin/{biz}/contact/{phone}`). Idle sessions are purged automatically after 180 days.
* **Webhook signature check** (`X-Hub-Signature-256`), constant-time admin token comparison, and phone numbers masked in logs.
* `data/`, `*.db`, `*.key` and `.env` are git-ignored, so secrets and customer data never reach GitHub.

## Run it

```bash
pip install -r requirements.txt
python -m pytest            # flow, API, privacy and parity tests
python cli.py clinic        # chat with a flow in the terminal (/skip = time travel, /owner report CC101 <url>)
uvicorn aflame.app:app      # DRY_RUN by default: nothing is sent
```

Go live: copy `.env.example` → `.env` and `config/businesses.example.json` → `config/businesses.json`, fill in the Meta app details, set `DRY_RUN=0`, and point the WhatsApp webhook to `https://your-server/webhook`.

> WhatsApp allows free-form messages only within 24 hours of the customer's last message. Reminders and lead replies outside that window need Meta-approved **template messages**.

### Owner commands (sent from the owner's WhatsApp)
`ready BH101` · `out BH101` · `delivered BH101` · `done GS101` · `report BM101 Maths 18/25` · `onway CC101` · `collected CC101` · `report CC101 https://…/report.pdf`

### Write a new flow
Copy any file in `flows/` and edit it. A state can `say` text, `send` documents or locations, `ask` (buttons, list or text), `save` the answer, run actions (`calc`, `new_id`, `upi`, `score`, `record`, `notify_owner`, `schedule`) and go to the `next` state.

---
© 2026 Diptanil Chakraborty · Aflame-d-Blue · MIT License
