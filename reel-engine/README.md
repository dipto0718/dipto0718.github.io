# 🎬 Aflame-d-Blue Reel Engine

**Script in, Instagram reel out.** Built by **Diptanil Chakraborty**.

Each reel is a short Hinglish story about one customer and one business. The engine turns it into a 1080×1920 MP4 with a Hindi AI voice, animated scenes that react to each spoken word, and word-by-word captions.

```
reels/<name>/script_data.py   → sentences as (caption_roman, spoken_devanagari, marker)
engine/make_voice.py          → Hindi neural voice per sentence + exact word timings (timings.json)
reels/<name>/scenes.html      → animated scenes; elements appear on word markers (data-in="m_book")
engine/render.py              → headless Edge renders 30 fps frames → FFmpeg → MP4
```

## Make a reel
```bash
pip install edge-tts playwright numpy pillow     # + FFmpeg on PATH, Microsoft Edge installed
python engine/make_voice.py reels/04-salon       # voice.wav + timings.json
python engine/render.py reels/04-salon --stills 5 12 30   # check frames first
python engine/render.py reels/04-salon           # → output/04-salon.mp4
python engine/render.py --logo                   # profile picture
```

The engine adds the shared parts automatically: the Aflame-d-Blue top bar, the animated "automation flow" line, the captions, the optional `Comment "AUTOMATE"` scene and the branded end card.

---
© 2026 Diptanil Chakraborty · Aflame-d-Blue · code MIT · brand and videos all rights reserved
