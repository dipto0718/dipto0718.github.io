/*!
 * Jonaki (fireflies) for the Village of Code · © 2026 Diptanil Chakraborty · Aflame-d-Blue · MIT
 * At night, fireflies drift all over the screen and settle on the page's cards and headings,
 * the way they settle on a lamp; then they blink a while and fly off again.
 */
const PERCH = ".hero h1, .stop h2, .stop-tag, .stall, .crop, .stone, .room, .mile, .svc, .btn, .pip-guide, .facts li, .staff > *";

export function startFireflies({ isNight }) {
  const c = document.createElement("canvas");
  c.className = "fireflies"; c.setAttribute("aria-hidden", "true");
  document.body.appendChild(c);
  const x = c.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  addEventListener("resize", resize); resize();

  // one pre-rendered glow sprite
  const glow = document.createElement("canvas"); glow.width = glow.height = 64;
  { const g = glow.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,210,1)"); r.addColorStop(0.12, "rgba(225,255,120,.95)");
    r.addColorStop(0.35, "rgba(190,255,80,.35)"); r.addColorStop(1, "rgba(160,255,60,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); }

  const N = W < 700 ? 16 : 30;
  const flies = Array.from({ length: N }, () => ({
    x: Math.random() * W, y: Math.random() * H, a: Math.random() * 6.28, sp: 18 + Math.random() * 26,
    ph: Math.random() * 6.28, rate: 1.2 + Math.random() * 1.6, mode: "fly", t: 2 + Math.random() * 6, el: null, ox: 0,
  }));

  function perches() {
    return [...document.querySelectorAll(PERCH)].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 40 && r.bottom > 60 && r.top < H - 20 && r.top > 50;
    });
  }
  const spot = (f) => { const r = f.el.getBoundingClientRect(); return [r.left + f.ox * r.width, r.top - 1, r]; };

  let alpha = 0, want = isNight(), last = performance.now(), raf = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    alpha += ((want ? 1 : 0) - alpha) * Math.min(1, dt * 1.5);
    x.clearRect(0, 0, W, H);
    if (!want && alpha < 0.01) { alpha = 0; raf = 0; return; }
    let cands = null;
    for (const f of flies) {
      f.ph += dt * f.rate; f.t -= dt;
      if (f.mode === "fly") {
        f.a += (Math.random() - 0.5) * dt * 3;
        // keep inside the screen with a soft turn
        if (f.x < 20) f.a = 0; else if (f.x > W - 20) f.a = Math.PI;
        if (f.y < 70) f.a = Math.PI / 2; else if (f.y > H - 20) f.a = -Math.PI / 2;
        f.x += Math.cos(f.a) * f.sp * dt; f.y += Math.sin(f.a) * f.sp * dt + Math.sin(f.ph * 2) * 6 * dt;
        if (f.t < 0) {
          cands = cands || perches();
          if (cands.length && Math.random() < 0.75) { f.el = cands[(Math.random() * cands.length) | 0]; f.ox = 0.08 + Math.random() * 0.84; f.mode = "go"; f.t = 8; }
          else f.t = 2 + Math.random() * 4;
        }
      } else {
        const [tx, ty, r] = spot(f);
        const gone = !f.el.isConnected || r.bottom < 50 || r.top > H || f.t < 0;
        if (gone) { f.mode = "fly"; f.a = -Math.PI / 2 + (Math.random() - 0.5); f.t = 3 + Math.random() * 5; f.el = null; }
        else if (f.mode === "go") {
          const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy);
          if (d < 2) { f.mode = "sit"; f.t = 3 + Math.random() * 6; }
          else { const s = Math.min(d, (f.sp * 2.2) * dt); f.x += (dx / d) * s; f.y += (dy / d) * s + Math.sin(f.ph * 3) * 0.3; }
        } else { f.x = tx; f.y = ty; }          // sitting: ride along with the card as the page scrolls
      }
      const blink = f.mode === "sit" ? 0.45 + 0.55 * Math.max(0, Math.sin(f.ph * 0.6)) ** 2 : 0.25 + 0.75 * Math.max(0, Math.sin(f.ph)) ** 3;
      const size = f.mode === "sit" ? 30 : 22;
      x.globalAlpha = alpha * blink;
      x.drawImage(glow, f.x - size / 2, f.y - size / 2, size, size);
    }
    x.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); });
  kick();
  return { setNight(n) { want = n; kick(); } };
}
