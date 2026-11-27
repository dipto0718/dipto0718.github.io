# 🏡 Village of Code: Diptanil Chakraborty · Aflame-d-Blue

🌐 **Live:** https://dipto0718.github.io

> A developer boy from a village. **Python is my love.**
> I build automations that let a small shop, clinic or school work like a big brand.

This repository is my portfolio **and** the code behind it. The website is a walk through my village:

| Stop | What you'll find |
|------|------------------|
| 🚪 **Gate** | Hello, I'm Diptanil, a Python & AI/ML developer from Kolkata, West Bengal |
| 🛖 **Ghar** | My home, built brick by brick from my education (B.Tech CSE, MAKAUT · CGPA 8.73) |
| 🐍 **Pukur** | My capabilities, guarded by **Pyari**, my Python |
| 🌾 **Khet** | Fields where projects grow instead of crops, most with a **live bot** you can talk to |
| 🏫 **Pathsala** | *Mastermosai er Pathsala*: a Bengali school where every classroom is a YouTube playlist |
| 🛤️ **Rasta** | My journey: Aflame-d-Blue, SAS (OPC) Pvt. Ltd., Eden Media, MAKAUT |
| 🏪 **Haat** | Websites I've built: [Dear Bro](https://www.dearbro.in/), [Maa Durga Traders](https://www.maadurgaricetraders.com/) and more |
| 📮 **Dak ghar** | Get in touch |

Day/night switch included: at night the village lights up, fireflies come out and the moon has craters. 🌙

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
**© 2026 Diptanil Chakraborty · Aflame-d-Blue.** Code is MIT licensed. The brand name, logo, Pyari, illustrations, reels and personal content are all rights reserved (see [LICENSE](LICENSE)).
