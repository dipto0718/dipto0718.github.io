// One dot, one timeline. render(t) draws any moment of the film; scrolling or the play button moves t.
import { COLS, ROWS, FACE } from "./face.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const film = $("#film"), stage = $("#stage"), ink = $("#ink"), over = $("#dot"), playBox = $(".play"), playBtn = $("#play");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DOT = "#ff5412", INTRO = 3, END = 40, VH_PER_SEC = 24;
const S = { hero: [0, 5], village: [5, 10], build: [10, 17], ai: [17.4, 22.4], study: [22.4, 27], made: [27, 34], grow: [34.4, 36.5], end: [36.6, 1e9] };
const SWAPS = {
  village: [[5.8, 6.7], [6.7, 8.1], [8.1, 9.6]],
  build: [[10.3, 12.4], [12.4, 14.6], [14.6, 16.7]],
  ai: [[18.6, 22]],
  made: [[27.4, 29], [29, 30.6], [30.6, 32.2], [32.2, 33.9]],
};
const TERM = [
  "> open pawst\nfeed, matching, first-aid AI\nlost paw SOS: ready",
  "> ask little-master\n\"What is gravity?\"\ndrawing on the chalkboard...",
  "> pytest\n41 passed",
  "> open dearbro.in\nstore + winter catalogue\nstatus: online",
];
const BAR_H = [.4, .62, .5, .8, 1];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const p = (t, a, b) => clamp((t - a) / (b - a));
const io = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
const out = x => 1 - (1 - x) ** 3;
const inn = x => x * x;
const lin = x => x;
const back = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
const mix = (a, b, u) => a + (b - a) * u;
const vis = (t, a, b, i = .35, o = .3) => out(p(t, a, a + i)) * (1 - p(t, b - o, b));

/* ---------- text: split into letters once, then drive each letter from t ---------- */
const scenes = $$(".scene").map(el => ({ el, span: S[el.dataset.s], text: [], on: null }));
for (const sc of scenes) for (const el of $$("[data-t]", sc.el)) {
  const words = el.textContent.split(/(\s+)/), small = el.matches(".role,.s,.k"), bits = [];
  el.textContent = "";
  for (const w of words) {
    if (!w.trim()) { el.append(" "); continue; }
    const wd = document.createElement("span");
    wd.className = "wd";
    for (const c of small ? [w] : [...w]) {
      const s = document.createElement("span");
      s.className = "ch"; s.textContent = c;
      wd.append(s); bits.push(s);
    }
    el.append(wd);
  }
  sc.text.push({ el, bits, t0: +el.dataset.t, gap: small ? .05 : .028 });
}
const swaps = Object.entries(SWAPS).flatMap(([n, w]) =>
  $$(`[data-s=${n}] .swap>div, [data-s=${n}] .face`).map(el => ({ el, w: w[+el.dataset.w], face: el.matches(".face") })));

/* ---------- measuring: where things sit, and the dot's route between them ---------- */
let W, H, A = {}, tit = [], road, net, gauge, cells = [], route = [], events = [], dpr = 1, T = 0;
const cx = ink.getContext("2d"), ox = over.getContext("2d");

function measure() {
  stage.classList.add("measure");
  const sr = stage.getBoundingClientRect();
  W = sr.width; H = sr.height; dpr = Math.min(2, devicePixelRatio || 1);
  for (const [c, w, h] of [[ink, W, H], [over, document.documentElement.clientWidth, innerHeight]]) { c.width = w * dpr; c.height = h * dpr; }
  const rect = el => {
    const b = el.getBoundingClientRect(), x = b.left - sr.left, y = b.top - sr.top;
    return { x, y, w: b.width, h: b.height, cx: x + b.width / 2, cy: y + b.height / 2 };
  };
  A = {};
  $$("[data-a]", stage).forEach(el => A[el.dataset.a] = rect(el));
  const grow = A.grow = rect($(".grow"));

  // the tittles that belong on the two dotless i's of "Diptanil"
  const n = $("#n1"), cs = getComputedStyle(n);
  cx.font = `800 ${cs.fontSize} ${cs.fontFamily}`;
  const m = cx.measureText("i"), d = cx.measureText("."), tr = (d.actualBoundingBoxAscent + d.actualBoundingBoxDescent) / 2;
  tit = $$(".ch", n).filter(s => s.textContent === "ı").map(s => {
    const b = rect(s), base = b.y + (b.h - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    return { x: b.x + m.width / 2, y: base - m.actualBoundingBoxAscent + tr, r: tr };
  });

  const r = clamp(W * .009, 8, 13);

  const box = A.road;
  const s = [[.05, .8], [.5, .42], [.95, .14]].map(([x, y]) => ({ x: box.x + box.w * x, y: box.y + (box.h - A.low.h - 8) * y }));
  road = { r, s, at(u) { // smooth curve through the three stops
    const i = u < .5 ? 0 : 1, a = s[i], b = s[i + 1], v = u * 2 - i;
    return [mix(a.x, b.x, v), mix(a.y, b.y, (1 - Math.cos(v * Math.PI)) / 2)];
  } };

  const nb = A.net, low = A.low.h + 38, nh = nb.h - low;
  net = { r: r * .8, n: [3, 5, 5, 2].map((k, i) => Array.from({ length: k }, (_, j) =>
    ({ x: nb.x + nb.w * (.05 + .3 * i), y: nb.y + nh * (.5 + (j - (k - 1) / 2) * .22) }))) };

  const g = A.gauge;
  gauge = { x: g.cx, y: g.cy, r: Math.min(g.w, g.h) * .43 };
  gauge.at = u => { const a = Math.PI * (.75 + 1.5 * u); return [gauge.x + Math.cos(a) * gauge.r, gauge.y + Math.sin(a) * gauge.r]; };

  // a screen full of dots that will become my portrait
  const f = A.face, size = Math.min(f.w / COLS, f.h / ROWS), fx = f.cx - size * COLS / 2, fy = f.cy - size * ROWS / 2;
  const step = Math.max(W / 34, H / 38, 20), gc = Math.ceil(W / step), gr = Math.ceil(H / step), seen = new Set();
  cells = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const v = parseInt(FACE[y * COLS + x], 36) / 35, gx = Math.floor(x / COLS * gc), gy = Math.floor(y / ROWS * gr), key = gx + "," + gy;
    const sx = (gx + .5) * W / gc, sy = (gy + .5) * H / gr, first = !seen.has(key);
    seen.add(key);
    if (v < .02 && !first) continue;
    const hole = Math.abs(sx - grow.cx) < grow.w / 2 + 24 && Math.abs(sy - grow.cy) < grow.h / 2 + 4 || sy < 70;
    cells.push({
      sx, sy, r0: first && !hole ? step * .13 : 0,
      x: fx + (x + .5) * size, y: fy + (y + .5) * size, r1: size * .56 * Math.sqrt(v),
      d: Math.hypot(sx - W / 2, sy - H / 2) / Math.hypot(W, H) * 2,
      k: y / ROWS * .5 + (x * 7 + y * 13) % 10 / 40,
    });
  }
  buildRoute(r);
  stage.classList.remove("measure");
}

function buildRoute(r) {
  route = []; events = [];
  let c = [tit[0].x, -60, tit[0].r];
  // move the dot from where it is, between seconds a and b
  const to = (a, b, x, y, rr = r, { arc = 0, ease = io, path, hit } = {}) => {
    const s = c, e = path ? [...path(1), rr] : [x, y, rr];
    route.push({ a, b, f: u => {
      const k = ease(u), q = path ? path(k) : [mix(s[0], x, k), mix(s[1], y, k) - arc * 4 * k * (1 - k)];
      return [q[0], q[1], mix(s[2], rr, k)];
    } });
    c = e;
    if (hit !== undefined) events.push({ t: b, x: e[0], y: e[1], n: hit });
  };

  // hero: drop onto the first i, bounce, hop to the second
  const [a, b] = tit;
  to(.2, .62, a.x, a.y, a.r, { ease: inn, hit: 0 });
  to(.62, .92, a.x, a.y, a.r, { arc: H * .06, ease: lin });
  to(.92, 1.08, a.x, a.y, a.r, { arc: H * .015, ease: lin });
  to(1.35, 1.85, b.x, b.y, a.r, { arc: H * .1, ease: lin, hit: 2 });

  // village road
  to(4.5, 5.6, road.s[0].x, road.s[0].y, r, { arc: H * .06, hit: 0 });
  to(6.1, 6.9, 0, 0, r, { path: u => road.at(u / 2), hit: 1 });
  to(7.5, 8.3, 0, 0, r, { path: u => road.at(.5 + u / 2), hit: 3 });

  // automation cards
  const { chip, call, bar, reply } = A;
  to(9.4, 10.3, chip.cx, A.b0.y - 60);
  to(10.8, 11.2, chip.cx, chip.cy, .1, { ease: inn, hit: 2 });
  to(12, 12.6, call.cx, call.cy, r * 1.3, { arc: 50, hit: 0 });
  to(13, 13.2, bar.x, bar.cy);
  to(13.2, 13.7, bar.x + bar.w, bar.cy);
  to(13.7, 14, reply.cx, reply.cy, r * 1.3, { arc: 20, hit: 3 });
  BAR_H.forEach((h, i) => {
    const q = A["b" + i];
    to(14.6 + i * .3, 14.9 + i * .3, q.cx, q.y + q.h * (1 - h) - r, r, { arc: 34, ease: lin, hit: i });
  });
  to(16.4, 16.9, W / 2, H / 2, r * 1.2, { arc: 60, hit: 0 });

  // neural net: two passes
  const N = net.n;
  net.runs = [{ way: [1, 3, 1, 0], t: 18.3, d: .45 }, { way: [2, 0, 4, 1], t: 20.4, d: .4 }];
  net.runs.forEach(({ way, t, d }, w) => {
    to(t - (w ? .5 : .7), t, N[0][way[0]].x, N[0][way[0]].y, net.r, { arc: w ? -40 : 0, hit: 0 });
    for (let i = 1; i < 4; i++) { const q = N[i][way[i]]; to(t + (i - 1) * d + .1, t + i * d, q.x, q.y, net.r, { hit: i + w }); }
  });
  net.lit = (i, a, b) => net.runs.reduce((m, { way, t, d }) => way[i] === a && way[i + 1] === b ? Math.max(m, io(p(T, t + i * d + .1, t + (i + 1) * d))) : m, 0);
  net.hot = (i, j) => net.runs.some(({ way, t, d }) => way[i] === j && T > t + i * d - .05);

  // CGPA dial
  to(22.2, 22.9, ...gauge.at(0), r, { hit: 0 });
  to(23.1, 25, 0, 0, r, { path: u => gauge.at(u * .873), hit: 4 });

  // around the terminal, one corner per project
  const q = A.term;
  [[q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h], [q.x, q.y]].forEach(([x, y], i) =>
    to([26.7, 28.8, 30.4, 32][i], [27.5, 29.1, 30.7, 32.3][i], x, y, r, { arc: i ? 0 : 60, hit: [0, 2, 1, 3][i] }));

  // multiply, then land as the full stop
  to(33.8, 34.4, W / 2, H / 2, r, { arc: 40, hit: 0 });
  to(34.6, 35, W / 2, A.grow.y - r * 1.6, r, { hit: 1 });
  const z = A.stop, zr = Math.max(4, z.h / 2);
  to(37.4, 38.1, z.x + zr, z.cy, zr, { arc: H * .08, hit: 4 });
}
const dotAt = t => { let s = route[0]; for (const x of route) { if (x.a > t) break; s = x; } return s.f(p(t, s.a, s.b)); };

/* ---------- one frame ---------- */
const disc = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); };
const set = (el, o, tr = "", bl = 0) => { el.style.opacity = o; el.style.transform = tr; el.style.filter = bl > .3 ? `blur(${bl.toFixed(1)}px)` : ""; };
const card = $("#card"), term = $(".term"), pre = $("#pre"), chipEl = $("#chip"), booked = $("#booked"), fill = $("#fill"),
  replied = $("#replied"), bars = $$(".bars i"), num = $("#num"), numB = $("#num b"), cta = $(".cta");

function render(t) {
  T = t;
  for (const sc of scenes) {
    const [a, b] = sc.span, on = t >= a && t < b;
    if (on !== sc.on) { sc.on = on; sc.el.classList.toggle("on", on); }
    if (!on) continue;
    const o = 1 - p(t, b - .45, b - .05);
    for (const x of sc.text) {
      x.el.style.opacity = o;
      x.el.style.transform = o < 1 ? `translateY(${(o - 1) * 24}px)` : "";
      x.bits.forEach((s, i) => {
        const t0 = a + x.t0 + i * x.gap, u = out(p(t, t0, t0 + .5));
        if (s.u !== u) { s.u = u; set(s, u, u < 1 ? `translateY(${(1 - u) * .45}em)` : "", (1 - u) * 9); }
      });
    }
  }
  for (const s of swaps) {
    const o = vis(t, ...s.w), y = t < s.w[0] + .4 ? (1 - o) * 26 : (o - 1) * 16;
    set(s.el, o, o < 1 && !s.face ? `translateY(${y}px)` : "", s.face ? 0 : (1 - o) * 6);
  }
  const tap = x => 1 - .035 * Math.sin(Math.PI * p(t, x, x + .28));
  let o = vis(t, 10.1, 16.8, .5, .35);
  set(card, o, `translateY(${(1 - o) * 50}px) scale(${tap(11.2) * tap(12.6) * tap(14)})`);
  chipEl.classList.toggle("hit", t > 11.17);
  set(booked, p(t, 11.3, 11.45), `scale(${.7 + .3 * back(p(t, 11.3, 11.65))})`);
  fill.style.width = io(p(t, 13.2, 13.7)) * 100 + "%";
  replied.style.opacity = .15 + .85 * p(t, 13.75, 14.05);
  bars.forEach((b, i) => { b.style.transform = `scaleY(${mix(.1, BAR_H[i], out(p(t, 14.65 + i * .3, 14.9 + i * .3)))})`; });

  o = vis(t, 27.1, 33.9, .5, .35);
  set(term, o, `translateY(${(1 - o) * 50}px) scale(${tap(27.5) * tap(29.1) * tap(30.7) * tap(32.3)})`);
  const wi = SWAPS.made.findIndex(([a, b]) => t >= a && t < b);
  const tx = wi < 0 ? "" : TERM[wi].slice(0, Math.round(TERM[wi].length * p(t, SWAPS.made[wi][0] + .1, SWAPS.made[wi][0] + .95)));
  if (pre.textContent !== tx) pre.textContent = tx;

  num.style.opacity = vis(t, 22.9, 26.9);
  numB.textContent = (8.73 * io(p(t, 23.1, 25))).toFixed(2);
  o = out(p(t, 38.2, 38.7));
  set(cta, o, `translateY(${(1 - o) * 20}px)`);
  cta.style.visibility = o > .1 ? "visible" : "hidden";

  stage.classList.toggle("night", t > 17.2);
  stage.classList.toggle("mid", t > INTRO + .3);
  playBox.style.opacity = p(t, 2.3, 2.8);
  playBox.style.visibility = t > 36.6 ? "hidden" : "visible";
  drawInk(t);
}

function drawInk(t) {
  const g = cx;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  g.globalAlpha = 1; g.lineCap = "round";

  if (t > 16.9) { // night falls out of the dot
    g.fillStyle = "#0b0b0b";
    if (t >= 17.5) g.fillRect(0, 0, W, H);
    else { g.beginPath(); disc(g, W / 2, H / 2, inn(p(t, 16.9, 17.5)) * Math.hypot(W, H) / 1.9); g.fill(); }
  }
  if (t > 1.35 && t < 5) { // the dot leaves a normal tittle behind on the first i
    const o = 1 - p(t, 4.55, 4.95);
    g.globalAlpha = o; g.fillStyle = "#0b0b0b"; g.beginPath(); disc(g, tit[0].x, tit[0].y + (o - 1) * 24, tit[0].r); g.fill();
  }
  if (t > 5.4 && t < 9.8) {
    g.globalAlpha = 1 - p(t, 9.3, 9.7);
    const line = (n, style, w) => {
      g.beginPath();
      for (let i = 0; i <= 60; i++) { const q = road.at(i / 60 * n); i ? g.lineTo(...q) : g.moveTo(...q); }
      g.strokeStyle = style; g.lineWidth = w; g.stroke();
    };
    line(io(p(t, 5.4, 6.3)), "#dadad6", 3);
    const go = io(p(t, 6.1, 6.9)) / 2 + io(p(t, 7.5, 8.3)) / 2;
    if (go > 0) line(go, DOT, 5);
    g.fillStyle = "#0b0b0b";
    road.s.forEach((s, i) => {
      const a = [5.5, 6.85, 8.25][i], k = Math.max(0, back(p(t, a, a + .3)));
      g.beginPath(); disc(g, s.x, s.y, 7 + 13 * k); g.fill();
    });
  }
  if (t > 17.5 && t < 22.4) {
    const al = 1 - p(t, 21.9, 22.3), N = net.n;
    for (let i = 0; i < 3; i++) {
      const k = out(p(t, 17.6 + i * .2, 18.2 + i * .2));
      const edge = (a, b, u, style, w) => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(mix(a.x, b.x, u), mix(a.y, b.y, u)); g.strokeStyle = style; g.lineWidth = w; g.stroke(); };
      g.globalAlpha = al;
      if (k > 0) N[i].forEach(a => N[i + 1].forEach(b => edge(a, b, k, "#2d2d2d", 1.2)));
      N[i].forEach((a, ai) => N[i + 1].forEach((b, bi) => { const l = net.lit(i, ai, bi); if (l > 0) edge(a, b, l, DOT, 3); }));
    }
    N.forEach((c, i) => c.forEach((q, j) => {
      const k = Math.max(0, back(p(t, 17.6 + i * .2, 18 + i * .2))), hot = net.hot(i, j);
      g.beginPath(); disc(g, q.x, q.y, net.r * (hot ? 1.75 : 1.15) * k); g.fillStyle = hot ? "#fff" : "#6a6a68"; g.fill();
    }));
  }
  if (t > 22.6 && t < 27) {
    const arc = (k, style) => { g.strokeStyle = style; g.beginPath(); g.arc(gauge.x, gauge.y, gauge.r, Math.PI * .75, Math.PI * (.75 + 1.5 * k)); g.stroke(); };
    g.globalAlpha = vis(t, 22.7, 26.9); g.lineWidth = Math.max(6, gauge.r * .05);
    arc(1, "#232323");
    const k = io(p(t, 23.1, 25)) * .873;
    if (k > 0) arc(k, DOT);
  }
  if (t > 34.4) {
    g.globalAlpha = 1; g.fillStyle = "#f1f1ee"; g.beginPath();
    for (const c of cells) {
      const a = out(p(t, 34.4 + c.d * .8, 34.8 + c.d * .8)), m = io(p(t, 36.2 + c.k, 37 + c.k)), r = mix(c.r0 * a, c.r1, m);
      if (r > .25) disc(g, mix(mix(W / 2, c.sx, a), c.x, m), mix(mix(H / 2, c.sy, a), c.y, m), r);
    }
    g.fill();
  }
}

/* ---------- the dot itself: always on top, on every part of the page ---------- */
const trail = [];
let dx = 0, dy = 0, dr = 8, onFilm = true, hoverRow = null;
const marks = [
  ...$$("main .stop").map(el => ({ el, k: "stop" })),
  ...$$(".work li").map(el => ({ el, k: "row" })),
  ...$$(".cols h3").map(el => ({ el, k: "side" })),
].sort((a, b) => a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1);
$$(".work li").forEach(li => {
  li.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") hoverRow = li; });
  li.addEventListener("pointerleave", () => hoverRow = null);
});

function mark() { // where the dot rests once the film is over
  if (hoverRow && innerWidth > 900) {
    const b = $("h3", hoverRow).getBoundingClientRect();
    return [hoverRow.getBoundingClientRect().left + 16, b.top + b.height / 2, 11];
  }
  let hit = null;
  for (const m of marks) { const b = m.el.getBoundingClientRect(); if (b.top < innerHeight * .6) hit = [m.k, b]; }
  if (!hit) return null;
  const [k, b] = hit;
  if (k === "stop") return [b.left + b.height / 2, b.top + b.height / 2, b.height / 2];
  return k === "row" ? [b.left + 6, b.top, 6] : [b.left - 14, b.top + b.height / 2, 5];
}

function drawDot(t, dt, now) {
  const sr = stage.getBoundingClientRect(), sy = scrollY;
  let q = mark();
  if (q) onFilm = false;
  else {
    const d = dotAt(t);
    q = [d[0] + sr.left, d[1] + sr.top, d[2]];
    if (!onFilm && Math.hypot(dx - q[0], dy - q[1] - sy) < 30) onFilm = true;
  }
  const k = onFilm || still ? 1 : 1 - Math.exp(-dt * 9);
  dx += (q[0] - dx) * k; dy += (q[1] + sy - dy) * k; dr += (q[2] - dr) * k;
  const x = dx, y = dy - sy, g = ox;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, over.width, over.height);
  g.fillStyle = g.strokeStyle = DOT; g.lineCap = "round";
  if (onFilm && !still) for (const e of events) {
    const u = p(t, e.t, e.t + .7);
    if (u > 0 && u < 1) { g.globalAlpha = (1 - u) * .55; g.lineWidth = 2; g.beginPath(); disc(g, e.x + sr.left, e.y + sr.top, dr + out(u) * 54); g.stroke(); }
  }
  trail.unshift([x, y]);
  if (trail.length > 6) trail.pop();
  for (let i = trail.length - 1; i > 0; i--) {
    const a = trail[i], b = trail[i - 1];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5) continue;
    g.globalAlpha = .34 * (1 - i / 6); g.lineWidth = dr * 2 * (1 - i / 9);
    g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
  }
  const breathe = t === INTRO && !still ? Math.sin(now / 420) * dr * .08 : 0;
  g.globalAlpha = 1; g.beginPath(); disc(g, x, y, dr + breathe); g.fill();
}

/* ---------- sound: a small beat and a pluck for every landing, made in the browser ---------- */
let ac, bus, noise, nextStep = 0;
function audio() {
  if (ac) return ac.resume();
  ac = new AudioContext();
  bus = ac.createGain(); bus.gain.value = .5;
  bus.connect(ac.createDynamicsCompressor()).connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * .1, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(when, f, len, vol, type = "sine", f2) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, when);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, when + len * .5);
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + .006); g.gain.exponentialRampToValueAtTime(.0008, when + len);
  o.connect(g).connect(bus); o.start(when); o.stop(when + len + .02);
}
function hat(when, vol) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = "highpass"; f.frequency.value = 7500;
  g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(.001, when + .05);
  s.connect(f).connect(g).connect(bus); s.start(when); s.stop(when + .08);
}
const SCALE = [440, 523.25, 587.33, 659.25, 880], BASS = [55, 0, 0, 55, 0, 65.41, 0, 73.42, 55, 0, 82.41, 0, 73.42, 0, 65.41, 0];
function sound(t, prev) {
  const now = ac.currentTime;
  while (nextStep * .125 < t + .12) {
    const st = nextStep * .125, w = now + Math.max(0, st - t), i = nextStep % 16;
    nextStep++;
    if (!(st >= 5 && st < 34.4 || st >= 36.5 && st < 38.1)) continue;
    if (i % 4 === 0) tone(w, 130, .28, .75, "sine", 45);
    if (i % 4 === 2) hat(w, .16);
    if (i % 8 === 4) hat(w, .3);
    if (st > 10 && BASS[i]) tone(w, BASS[i], .24, .34, "triangle");
  }
  for (const e of events) if (e.t > prev && e.t <= t) { tone(now, SCALE[e.n % 5], .5, .3, "triangle"); tone(now, SCALE[e.n % 5] * 2, .3, .08); }
  if (prev < 38.1 && t >= 38.1) [220, 261.63, 329.63, 440].forEach(f => tone(now, f, 2.4, .16, "triangle"));
}

/* ---------- the clock ---------- */
let t = 0, drawn = -1, playing = false, last = 0;
const span = () => film.offsetHeight - H;
const yOf = x => film.offsetTop + clamp((x - INTRO) / (END - INTRO)) * span();
const tOf = () => INTRO + clamp((scrollY - film.offsetTop) / span()) * (END - INTRO);

function toggle(on) {
  if (on === playing) return;
  playing = on;
  document.body.classList.toggle("playing", on);
  $("span", playBtn).textContent = on ? "Pause" : "Play with sound";
  if (on) { audio(); if (t < INTRO + .2 || t > END - 2) t = 0; nextStep = Math.ceil(t / .125); }
  else if (ac) setTimeout(() => playing || ac.suspend(), t >= END ? 2500 : 0);
}
playBtn.onclick = () => toggle(!playing);
for (const e of ["wheel", "touchmove"]) addEventListener(e, () => toggle(false), { passive: true });
addEventListener("keydown", e => { if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", "Escape"].includes(e.key)) toggle(false); });
document.addEventListener("visibilitychange", () => document.hidden && toggle(false));
$$('a[href^="#"]').forEach(a => a.addEventListener("click", () => toggle(false)));

function frame(now) {
  const dt = clamp((now - last) / 1000, 0, .05);
  if (still) t = INTRO;
  else if (playing) { // real seconds, so picture and sound stay together
    const prev = t;
    t = Math.min(END, t + clamp((now - last) / 1000, 0, .25));
    scrollTo({ top: yOf(t), behavior: "instant" });
    sound(t, prev);
    if (t >= END) toggle(false);
  } else {
    const goal = tOf();
    if (goal < INTRO + .001 && t < INTRO) t = Math.min(INTRO, t + dt);
    else { t += (goal - t) * (1 - Math.exp(-dt * 11)); if (Math.abs(goal - t) < .002) t = goal; }
  }
  last = now;
  if (drawn !== t && stage.getBoundingClientRect().bottom > 0) { drawn = t; render(t); }
  drawDot(t, dt, now);
  requestAnimationFrame(frame);
}
function layout() {
  film.style.height = still ? "" : `calc(100svh + ${(END - INTRO) * VH_PER_SEC}vh)`;
  measure(); drawn = -1;
}

if (still) playBox.style.display = "none";
let rz, vw = innerWidth;
addEventListener("resize", () => { // ignore the height wobble of a phone's address bar
  const c = over; if (innerWidth === vw && matchMedia("(pointer: coarse)").matches) { c.height = innerHeight * dpr; return; }
  clearTimeout(rz); rz = setTimeout(() => { vw = innerWidth; layout(); }, 120);
});
const fonts = ["800 40px Poppins", "600 16px Poppins", "500 16px Poppins", "500 16px 'JetBrains Mono'"].map(f => document.fonts.load(f, "Dıi."));
Promise.race([Promise.allSettled(fonts), new Promise(r => setTimeout(r, 2500))]).then(() => {
  layout();
  if (location.hash) $(location.hash)?.scrollIntoView();
  if (scrollY > 5) t = tOf();
  last = performance.now();
  requestAnimationFrame(frame);
  document.fonts.ready.then(layout);
});
window.film = { seek: x => scrollTo({ top: yOf(x), behavior: "instant" }), get t() { return t; } };
