"""Generate the Hindi AI voiceover + per-word timings for one reel.

Usage: python engine/make_voice.py reels/01-restaurant [voice] [rate]
Reads <reel>/script_data.py (SENTENCES), writes <reel>/voice.wav and <reel>/timings.json.

SENTENCES: list of sentences; each token is (caption_roman, spoken_devanagari[, marker]).
A marker starting with "s" on a sentence's first token marks the start of a new scene.
"""
import asyncio
import importlib.util
import json
import subprocess
import sys
import wave
from pathlib import Path

import edge_tts
import numpy as np

REEL = Path(sys.argv[1]).resolve()
VOICE = sys.argv[2] if len(sys.argv) > 2 else "hi-IN-MadhurNeural"
RATE = sys.argv[3] if len(sys.argv) > 3 else "+20%"
SR = 24000
LEAD_IN, GAP, SCENE_GAP = 0.35, 0.28, 0.42
HEAD, TAIL = 0.04, 0.16

spec = importlib.util.spec_from_file_location("script_data", REEL / "script_data.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
SENTENCES = mod.SENTENCES


async def synth(text):
    comm = edge_tts.Communicate(text, VOICE, rate=RATE, boundary="WordBoundary")
    audio, bounds = bytearray(), []
    async for chunk in comm.stream():
        if chunk["type"] == "audio":
            audio.extend(chunk["data"])
        elif chunk["type"] == "WordBoundary":
            bounds.append((chunk["offset"] / 1e7, (chunk["offset"] + chunk["duration"]) / 1e7))
    pcm = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", "pipe:0", "-f", "s16le", "-ac", "1", "-ar", str(SR), "pipe:1"],
        input=bytes(audio), capture_output=True, check=True).stdout
    return np.frombuffer(pcm, dtype=np.int16), bounds


async def main():
    pieces = [np.zeros(int(LEAD_IN * SR), np.int16)]
    cursor = LEAD_IN
    out_sents, markers = [], {}
    for si, sent in enumerate(SENTENCES):
        text = " ".join(tok[1] for tok in sent)
        pcm, bounds = await synth(text)
        n_words = sum(len(tok[1].split()) for tok in sent)
        if len(bounds) != n_words:
            raise SystemExit(f"sentence {si}: {n_words} words but {len(bounds)} boundaries: {text}")
        if si > 0:
            opens_scene = len(sent[0]) > 2 and sent[0][2].startswith("s")
            gap = SCENE_GAP if opens_scene else GAP
            pieces.append(np.zeros(int(gap * SR), np.int16))
            cursor += gap
        cut0 = max(0.0, bounds[0][0] - HEAD)
        cut1 = min(len(pcm) / SR, bounds[-1][1] + TAIL)
        seg = pcm[int(cut0 * SR):int(cut1 * SR)].copy()
        fade = int(0.01 * SR)
        seg[-fade:] = (seg[-fade:] * np.linspace(1, 0, fade)).astype(np.int16)
        pieces.append(seg)
        shift = cursor - cut0
        toks, bi = [], 0
        for tok in sent:
            n = len(tok[1].split())
            t0, t1 = bounds[bi][0] + shift, bounds[bi + n - 1][1] + shift
            bi += n
            toks.append({"w": tok[0], "t0": round(t0, 3), "t1": round(t1, 3)})
            if len(tok) > 2:
                if tok[2] in markers:
                    raise SystemExit(f"duplicate marker {tok[2]}")
                markers[tok[2]] = round(t0, 3)
        out_sents.append(toks)
        cursor += len(seg) / SR

    full = np.concatenate(pieces)
    with wave.open(str(REEL / "voice.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(full.tobytes())
    data = {"sentences": out_sents, "markers": markers,
            "duration": round(len(full) / SR, 3), "voice": VOICE, "rate": RATE}
    (REEL / "timings.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    for s in out_sents:
        print(f"{s[0]['t0']:6.2f}-{s[-1]['t1']:6.2f}  " + " ".join(x["w"] for x in s)[:60])
    print(REEL.name, "voice length:", data["duration"], "s")


asyncio.run(main())
