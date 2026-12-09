# 🏡 Village of Code: Diptanil Chakraborty · Aflame-d-Blue

🌐 **Live:** https://dipto0718.github.io

> A developer boy from a village. **Python is my love.**
> I build automations that let a small shop, clinic or school work like a big brand.

This repository is my portfolio **and** the code behind it. Tap the blue flame and you walk into my village in **3D**: someone has come to my house, and **Pip**, my Python, slithers ahead as your tour guide.

| Stop | What you'll find |
|------|------------------|
| 🚪 **Gate** | Hello, I'm Diptanil, a Python & AI/ML developer from Kolkata, West Bengal |
| 🛖 **Ghar** | My home, built brick by brick from my education: Moregram High School (10th), Rampurhat High School (12th), B.Tech CSE (MAKAUT · CGPA 8.73), AI & Data Science training at Jadavpur University |
| 🐍 **Pukur** | My capabilities, guarded by **Pip**, my Python |
| 🌾 **Khet** | Fields where projects grow instead of crops, most with a **live bot** you can talk to |
| 🏫 **Pathsala** | *Mastermosai er Pathsala*: a Bengali school where every classroom is a YouTube playlist |
| 🛤️ **Rasta** | My journey: Aflame-d-Blue, SAS (OPC) Pvt. Ltd. (Apr 2025 – Mar 2026), Eden Media (BTL coordinator for **Mahindra Group**), Jadavpur University, MAKAUT, school |
| 🏪 **Haat** | Websites I've built: [Dear Bro](https://www.dearbro.in/), [Maa Durga Traders](https://www.maadurgaricetraders.com/) and more |
| 📮 **Dak ghar** | Get in touch |

* **3D tour** (Three.js, every object built in code): paddy that sways in a GPU wind shader and grows when you arrive, a rippling pond with ducks, a village school whose blackboard writes itself, haat stalls that show the real websites, letters flying out of the post box.
* **Day / night**: at night the lamps glow, stars come out and *jonaki* (fireflies) settle on the page like moths on a lamp. 🌙
* **Music**: bansuri in Raag Bhupali, one santoor stroke, then a koel and birds by day or crickets by night, taking turns, never on top of each other.
* **Language**: English, Benglish or Hinglish, Pip included.
* Low-end phone or *reduced motion*? You get the hand-drawn 2D village instead (or add `?2d` to the URL).

## What's inside

```
index.html, assets/, data/      the village website (plain HTML/CSS/JS, original SVG art, no frameworks)
automations/                    ⚡ Aflame-d-Blue WhatsApp automation engine (Python)
  aflame/                       engine · runtime · FastAPI server · encrypted SQLite store
  flows/                        restaurant · gym · real_estate · salon · coaching · clinic (JSON)
  web/                          JS twin engine + embeddable chat-demo widget (used by the site)
  tests/                        41 tests: flows, API, privacy/DBMS, Python↔JS parity
reel-engine/                    🎬 AI voice + animated Instagram reel generator
```

* **[automations/README.md](automations/README.md)**: how the bots work, how to run them, and data safety.
* **[reel-engine/README.md](reel-engine/README.md)**: how the reels are made.

## Run the website locally
```bash
python -m http.server 8000      # then open http://localhost:8000
```
Content lives in `data/*.json`: add a website to `data/websites.json`, a project to `data/projects.json`, or the Pathsala playlist links to `data/pathsala.json`.

---
**© 2026 Diptanil Chakraborty · Aflame-d-Blue.** Code is MIT licensed. The brand name, logo, Pip, illustrations, reels and personal content are all rights reserved (see [LICENSE](LICENSE)).
