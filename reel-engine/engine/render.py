"""Render a reel to MP4 (1080x1920, 30fps) with its voiceover.

python engine/render.py reels/01-restaurant                -> output/01-restaurant.mp4
python engine/render.py reels/01-restaurant --stills 3 15  -> <reel>/stills/*.png + contact sheets
python engine/render.py --logo                             -> output/aflame-blue-logo.png (profile picture)
"""
import json
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
FPS = 30


def open_page(p, reel):
    browser = p.chromium.launch(channel="msedge", headless=True)
    page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
    page.goto((reel / "scenes.html").as_uri(), wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    data = json.loads((reel / "timings.json").read_text(encoding="utf-8"))
    total = page.evaluate("d => window.setup(d)", data)
    page.evaluate("window.render(0)")
    return browser, page, total


def stills(reel, times):
    from PIL import Image
    out = reel / "stills"
    out.mkdir(exist_ok=True)
    for old in out.glob("*.png"):
        old.unlink()
    paths = []
    with sync_playwright() as p:
        browser, page, total = open_page(p, reel)
        print("total length:", round(total, 2), "s")
        for t in times:
            page.evaluate(f"window.render({t})")
            path = out / f"t{float(t):05.1f}.png"
            page.screenshot(path=str(path))
            paths.append(path)
        browser.close()
    for k in range(0, len(paths), 6):
        sheet = Image.new("RGB", (1080, 1280), "white")
        for i, f in enumerate(paths[k:k + 6]):
            sheet.paste(Image.open(f).convert("RGB").resize((360, 640)), ((i % 3) * 360, (i // 3) * 640))
        sheet.save(out / f"sheet{k // 6}.png")
        print(out / f"sheet{k // 6}.png")


def full(reel):
    out = ROOT / "output" / f"{reel.name}.mp4"
    out.parent.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser, page, total = open_page(p, reel)
        n = int(total * FPS) + 1
        print(f"{reel.name}: rendering {n} frames ({total:.1f}s)", flush=True)
        ff = subprocess.Popen([
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "pipe:0",
            "-i", str(reel / "voice.wav"),
            "-filter_complex", "[1:a]apad,loudnorm=I=-14:TP=-1.5:LRA=11[a]",
            "-map", "0:v", "-map", "[a]", "-t", f"{n / FPS:.3f}",
            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
            "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-movflags", "+faststart", str(out)], stdin=subprocess.PIPE)
        for i in range(n):
            page.evaluate(f"window.render({i / FPS})")
            ff.stdin.write(page.screenshot(type="jpeg", quality=95))
            if i % 300 == 0:
                print(f"  frame {i}/{n}", flush=True)
        ff.stdin.close()
        ff.wait()
        browser.close()
    print("done:", out)


def logo():
    out = ROOT / "output" / "aflame-blue-logo.png"
    out.parent.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True)
        page = browser.new_page(viewport={"width": 1080, "height": 1080})
        page.goto((Path(__file__).parent / "logo.html").as_uri(), wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.screenshot(path=str(out))
        browser.close()
    print("done:", out)


if __name__ == "__main__":
    if sys.argv[1] == "--logo":
        logo()
    else:
        reel = Path(sys.argv[1]).resolve()
        if len(sys.argv) > 2 and sys.argv[2] == "--stills":
            stills(reel, [float(x) for x in sys.argv[3:]])
        else:
            full(reel)
