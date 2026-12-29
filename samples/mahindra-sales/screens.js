// Live instruments: the speed, revs and gear on the meters are the real values of the drive simulation.
// Styles follow each car's own cluster. Fuel, range and trip numbers are left out: this page has no real ones.
import * as THREE from "three";
const { lerp, clamp } = THREE.MathUtils, TAU = Math.PI * 2;
const F = (px, w = 600) => `${w} ${px}px Inter, "Segoe UI", sans-serif`;

const KIND = { // look of the meters and of the centre screen
  scorpio: { dash: "dials", max: 220, ring: "#e9edf2", needle: "#7db4ff", side: "#d8322c", cards: ["#5b2bb0", "#2b52c9", "#2f79d8"], aspect: 1.6 },
  thar: { dash: "dials", max: 180, ring: "#e02a2a", needle: "#bcd4ff", cards: ["#b5502c", "#c96a30", "#a8431f"], aspect: 2.39 },
  neo: { dash: "dials", max: 180, ring: "#d7dcf5", needle: "#f2f4fb", cards: ["#1c2f7a", "#1c2f7a", "#1c2f7a"], aspect: 1.69 },
  classic: { dash: "bow", max: 180, ring: "#c9ced4", needle: "#ff4a2e", icons: true, aspect: 1.79 },
  xuv700: { dash: "arcs", a: "#5f8dff", cards: ["#5a35c4", "#3a4fd0", "#2c70d2"], aspect: 2.4 },
  xuv3xo: { dash: "arcs", a: "#cfd6e0", cards: ["#a3222c", "#d0632a", "#b32a3a"], aspect: 2.39 },
  roxx: { dash: "arcs", a: "#d9dee6", cards: ["#cf6a28", "#c25a22", "#c94a20"], aspect: 2.39 },
  be6: { dash: "be", a: "#ff4a4a", bg: ["#4a0c12", "#0a0506"], cards: ["#8e1720", "#5e1016", "#5e1016"], aspect: 2.39 },
  xev9e: { dash: "be", a: "#ff5a6e", bg: ["#3a1870", "#0a0716"], cards: ["#4a2390", "#6a2a80", "#2c2a7a"], aspect: 2.39 },
};

const mk = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return { g: cv.getContext("2d"), tx, w, h }; };
const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const gearOf = (kmh) => (kmh < 1 ? "N" : String(Math.min(6, 1 + Math.floor(kmh / 22))));

export function makeScreens(id) {
  const k = KIND[id], ev = k.dash === "be", dash = mk(768, 336), info = mk(720, Math.round(720 / k.aspect)), extra = id === "xev9e" ? mk(720, 301) : null;

  function dial(g, x, y, r, val, max, step, label, { ring, needle, red, minor = 2, hex }) {
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25; if (ring && !hex) { g.strokeStyle = ring; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r + 7, a0 - 0.12, a1 + 0.12); g.stroke(); }
    g.textAlign = "center"; g.textBaseline = "middle"; const n = max / step * minor;
    for (let i = 0; i <= n; i++) { const v = i / n * max, a = lerp(a0, a1, i / n), mj = i % minor === 0, hot = red && v >= red; g.strokeStyle = hot ? "#ff3a30" : mj ? "#fff" : "#8f97a1"; g.lineWidth = mj ? 5 : 2.5; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r - (mj ? 17 : 9)), y + Math.sin(a) * (r - (mj ? 17 : 9))); g.stroke(); if (mj) { g.fillStyle = hot ? "#ff5a50" : "#eef1f5"; g.font = F(max > 100 ? 17 : 21); g.fillText(Math.round(v), x + Math.cos(a) * (r - 35), y + Math.sin(a) * (r - 35)); } }
    g.fillStyle = "#a7aeb8"; g.font = F(14); g.fillText(label, x, y - r * 0.42); const a = lerp(a0, a1, clamp(val / max, 0, 1)); g.strokeStyle = needle; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (r - 14), y + Math.sin(a) * (r - 14)); g.stroke(); g.lineCap = "butt"; g.fillStyle = "#1a1d21"; g.beginPath(); g.arc(x, y, 17, 0, TAU); g.fill();
  }

  function draw(st) {
    const { g, w, h } = dash, kmh = Math.round(st.kmh), gear = ev || st.auto ? (kmh < 1 ? "P" : "D") : gearOf(kmh); g.fillStyle = "#050608"; g.fillRect(0, 0, w, h); g.textBaseline = "middle"; g.textAlign = "center";
    if (!st.on) { dash.tx.needsUpdate = true; return; }
    if (k.dash === "dials" || k.dash === "bow") {
      const bow = k.dash === "bow", o = { ring: k.ring, needle: k.needle, hex: bow }, r = bow ? 112 : 122, xl = 158, xr = w - 158, y = 172;
      if (bow) { g.strokeStyle = k.ring; g.lineWidth = 7; g.lineJoin = "round"; g.beginPath(); [[92, 26], [226, 26], [318, 76], [450, 76], [542, 26], [676, 26], [748, 150], [748, 194], [676, 318], [542, 318], [450, 268], [318, 268], [226, 318], [92, 318], [20, 194], [20, 150]].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.stroke(); }
      dial(g, xl, y, r, st.rpm, 7, 1, "x1000 rpm", { ...o, red: 5 }); dial(g, xr, y, r, st.kmh, k.max, 20, "km/h", o);
      if (id === "scorpio") { g.strokeStyle = k.side; g.lineWidth = 6; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * 210, y, 130, 150, 0, s > 0 ? Math.PI - 0.5 : -0.5, s > 0 ? Math.PI + 0.5 : 0.5); g.stroke(); } }
      const bx = w / 2 - 62; g.fillStyle = bow ? "#06242c" : "#0d1014"; g.fillRect(bx, 92, 124, 162); g.strokeStyle = bow ? "#0f5a6c" : "#343a42"; g.lineWidth = 2; g.strokeRect(bx, 92, 124, 162); const ink = bow ? "#8fe9ff" : "#f2f5f8";
      g.fillStyle = ink; g.font = F(52, 700); g.fillText(kmh, w / 2, 134); g.font = F(16); g.fillText("km/h", w / 2, 168); g.font = F(44, 700); g.fillText(gear, w / 2, 212);
      if (!bow) { g.fillStyle = "#c9d0d8"; g.font = F(17); g.fillText(clock(), w / 2, 66); }
    } else if (k.dash === "arcs") { // speed on the left, gear on the right, road picture in the middle
      const y = 172; for (const [x, v, s] of [[140, st.kmh / 200, 1], [w - 140, st.rpm / 7, -1]]) { g.lineWidth = 9; g.strokeStyle = "#2b323c"; const a0 = s > 0 ? Math.PI * 0.62 : Math.PI * 0.38, a1 = s > 0 ? Math.PI * 1.38 : -Math.PI * 0.38; g.beginPath(); g.arc(x + s * 24, y, 128, a0, a1, s < 0); g.stroke(); g.strokeStyle = s < 0 && st.rpm > 5 ? "#ff3a30" : k.a; g.beginPath(); g.arc(x + s * 24, y, 128, a0, lerp(a0, a1, clamp(v, 0.004, 1)), s < 0); g.stroke(); }
      g.fillStyle = "#fff"; g.font = F(92, 500); g.fillText(kmh, 158, 166); g.font = F(20); g.fillStyle = "#9aa4b1"; g.fillText("km/h", 158, 226); g.fillStyle = "#fff"; g.font = F(92, 500); g.fillText(gear, w - 158, 166); g.fillStyle = "#9aa4b1"; g.font = F(20); g.fillText("x1000 rpm  " + st.rpm.toFixed(1), w - 158, 226);
      road(g, w / 2, h - 34, st); g.fillStyle = "#fff"; g.font = F(24); g.fillText(clock(), w / 2, 92);
    } else { // big figure between two light brackets
      const gr = g.createRadialGradient(w / 2, 40, 10, w / 2, 100, 420); gr.addColorStop(0, k.bg[0]); gr.addColorStop(1, k.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); road(g, w / 2, h - 20, st, 0.45);
      g.lineWidth = 8; g.strokeStyle = k.a; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 170, 96); g.lineTo(w / 2 + s * 162, 206); g.lineTo(w / 2 + s * 128, 236); g.stroke(); }
      g.fillStyle = "#ffd36a"; g.font = F(30, 700); g.fillText(gear, w / 2, 62); g.fillStyle = "#fff"; g.font = F(116, 600); g.fillText(kmh, w / 2, 152); g.font = F(24); g.fillStyle = "#d5d9e2"; g.fillText("km/h", w / 2, 226);
      const p = clamp(st.power ?? 0, 0, 1); g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(w - 74, 84, 8, 170); g.fillStyle = "#ffa040"; g.fillRect(w - 74, 254 - 170 * p, 8, 170 * p); g.fillStyle = "#fff"; g.font = F(24, 700); g.textAlign = "right"; g.fillText(Math.round(p * 100) + "%", w - 92, 238); g.font = F(15); g.fillStyle = "#ffb066"; g.fillText("POWER", w - 92, 264); g.textAlign = "center"; g.fillStyle = "#e9ecf2"; g.font = F(20); g.fillText(clock(), 90, 40);
    }
    if (st.night > 0.5) { g.fillStyle = "#35e07a"; g.font = F(18, 700); g.fillText("≡D", w / 2 - 110, h - 18); }
    dash.tx.needsUpdate = true;
  }
  function road(g, x, y, st, al = 0.9) { g.save(); g.translate(x, y); g.globalAlpha = al; const b = st.steer * 70; g.strokeStyle = "#8b97a8"; g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 92, 0); g.quadraticCurveTo(s * 52, -70, s * 22 + b, -128); g.stroke(); } g.setLineDash([18, 16]); g.lineDashOffset = (st.dist * 30) % 34; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0, -70, b, -128); g.stroke(); g.restore(); }

  function drawInfo(st) { // the car's home screen: clock and three cards (words only, as on the real unit)
    const { g, w, h } = info; g.fillStyle = "#07080b"; g.fillRect(0, 0, w, h); g.textBaseline = "middle"; if (st.on) {
      if (k.icons) { g.fillStyle = "#0b0f18"; g.fillRect(0, 0, w, h); const c = ["#e8e9ee", "#2f7fe8", "#38b6d8", "#6a56d8", "#d8433c", "#e06a4a", "#7b8cf0", "#f0c23a"]; c.forEach((q, i) => { const x = 92 + (i % 5) * 134, y = 130 + Math.floor(i / 5) * 128; g.fillStyle = q; g.beginPath(); g.roundRect(x - 32, y - 32, 64, 64, 15); g.fill(); }); g.fillStyle = "#fff"; g.textAlign = "right"; g.font = F(24); g.fillText(clock(), w - 26, 34); }
      else { const wide = k.aspect > 2, x0 = wide ? w * 0.27 : 26, cw = (w - x0 - 26) / 3, y0 = wide ? 62 : 96, ch = h - y0 - (wide ? 56 : 90); g.fillStyle = "#fff"; g.textAlign = "left"; g.font = F(wide ? 52 : 34, 500); g.fillText(clock(), wide ? 24 : 28, wide ? h * 0.42 : 46); if (wide) { g.fillStyle = "#a4abb6"; g.font = F(18); g.fillText(new Date().toDateString().slice(0, 10), 26, h * 0.42 + 44); }
        ["Phone", "Navigation", "Apps"].forEach((s, i) => { const x = x0 + i * cw, gr = g.createLinearGradient(x, y0, x + cw, y0 + ch); gr.addColorStop(0, k.cards[i]); gr.addColorStop(1, "#0d0b10"); g.fillStyle = gr; g.fillRect(x, y0, cw - 7, ch); g.fillStyle = "#fff"; g.font = F(wide ? 21 : 25); g.fillText(s, x + 14, y0 + 28); g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 3; const cx = x + cw / 2 - 4, cy = y0 + ch * 0.6; g.beginPath(); if (i === 0) { g.roundRect(cx - 12, cy - 21, 24, 42, 5); } else if (i === 1) { g.arc(cx, cy - 6, 14, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(cx, cy + 24); g.closePath(); } else for (const [a, b] of [[-19, -19], [3, -19], [-19, 3], [3, 3]]) g.rect(cx + a, cy + b, 15, 15); g.stroke(); }); }
    } info.tx.needsUpdate = true;
    if (extra) { const q = extra.g; q.fillStyle = "#06060a"; q.fillRect(0, 0, 720, 301); if (st.on) { const gr = q.createLinearGradient(0, 0, 720, 301); gr.addColorStop(0, "#2a1552"); gr.addColorStop(1, "#12203f"); q.fillStyle = gr; q.fillRect(0, 0, 720, 301); q.fillStyle = "rgba(255,255,255,.13)"; for (let i = 0; i < 4; i++) { q.beginPath(); q.roundRect(40 + i * 164, 92, 146, 118, 14); q.fill(); } q.fillStyle = "#fff"; q.textAlign = "left"; q.textBaseline = "middle"; q.font = F(24); q.fillText(clock(), 40, 48); } extra.tx.needsUpdate = true; }
  }
  return { dash, info, extra, draw, drawInfo };
}
