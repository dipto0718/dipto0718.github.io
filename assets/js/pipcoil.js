/* Pip round my neck, the way Vasuki sits on Mahadev.
   One thick body: the tail hangs on the left of the chest, climbs to the neck, goes behind it,
   comes round the front of the neck (tucked under the beard), goes behind again,
   then rises over the right shoulder with the hood spread beside my face.
   Layers, bottom to top: whole snake, the neck (copy of the photo, hides what is behind it),
   the front loop again, the beard (so the loop tucks under it), the hooded head.
   Always alive: the coil breathes, the tail sways, the head and hood sway, the pattern creeps.
   Coordinates are the photo's own pixels (760 x 856). */
const NS = "http://www.w3.org/2000/svg";
const STEP = 3;
const W = 40;
const PTS = [
  [362, 768], [336, 706], [318, 636], [320, 566], [340, 508], [370, 474],   // tail up the left of the chest
  [420, 452], [470, 450],                                                    // behind the neck
  [512, 462], [534, 488], [507, 516], [455, 527], [405, 514], [378, 490], [370, 472],   // round the front of the neck
  [400, 444], [462, 434],                                                    // behind again
  [518, 440], [568, 446], [614, 430], [650, 394], [668, 352], [668, 320],   // up over the right shoulder
];
const FRONT = [8, 14];       // control points that bound the front loop
const TAIL_END = 5;          // where the hanging tail meets the neck
const RISE = 17;             // where the free end leaves the neck
const NECK = [[348, 290], [358, 380], [372, 450], [386, 488], [404, 518], [425, 547], [452, 520], [480, 496], [506, 478], [530, 455], [552, 420], [572, 370], [584, 290]];

const smooth = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
const inside = (x, y, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

/* Catmull-Rom through the points, evenly spaced along the length; also where each control point lands */
function spine(pts) {
  const dense = [], marks = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    marks.push(dense.length);
    for (let j = 0; j < 24; j++) {
      const t = j / 24, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
        + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  marks.push(dense.length); dense.push(pts[pts.length - 1]);
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const total = cum[cum.length - 1], n = Math.floor(total / STEP) + 1;
  const x = new Float32Array(n), y = new Float32Array(n);
  for (let i = 0, d = 0; i < n; i++) {
    const s = i * STEP;
    while (d < cum.length - 2 && cum[d + 1] < s) d++;
    const f = (s - cum[d]) / (cum[d + 1] - cum[d] || 1);
    x[i] = dense[d][0] + (dense[d + 1][0] - dense[d][0]) * f;
    y[i] = dense[d][1] + (dense[d + 1][1] - dense[d][1]) * f;
  }
  const nx = new Float32Array(n), ny = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2);
    const tx = x[b] - x[a], ty = y[b] - y[a], l = Math.hypot(tx, ty) || 1;
    nx[i] = -ty / l; ny[i] = tx / l;
  }
  const at = marks.map((d) => Math.round(cum[d] / STEP));
  return { x, y, nx, ny, n, len: (n - 1) * STEP, at };
}

function makeSkin(parent) {
  const g = el("g", { class: "pc-skin" }, parent);
  return {
    outline: el("path", { class: "pc-outline" }, g),
    body: el("path", { class: "pc-body" }, g),
    belly: el("path", { class: "pc-belly" }, g),
    shine: el("path", { class: "pc-shine" }, g),
    spots: Array.from({ length: 64 }, () => el("ellipse", { class: "pc-spot" }, g)),
  };
}

function ribbon(px, py, w, i0, i1, from, to) {   // a band between two fractions of the width (-.5 .. .5)
  const L = [], R = [];
  for (let i = i0; i < i1; i++) {
    const a = Math.max(i0, i - 1), b = Math.min(i1 - 1, i + 1);
    const tx = px[b] - px[a], ty = py[b] - py[a], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
    L.push(`${(px[i] + nx * w[i] * from).toFixed(1)} ${(py[i] + ny * w[i] * from).toFixed(1)}`);
    R.push(`${(px[i] + nx * w[i] * to).toFixed(1)} ${(py[i] + ny * w[i] * to).toFixed(1)}`);
  }
  return L.length > 1 ? `M${L.join("L")}L${R.reverse().join("L")}Z` : "";
}

function paint(skin, px, py, w, i0, i1, phase) {
  skin.outline.setAttribute("d", ribbon(px, py, w.map((v) => v + 4), i0, i1, -0.5, 0.5));
  skin.body.setAttribute("d", ribbon(px, py, w, i0, i1, -0.5, 0.5));
  skin.belly.setAttribute("d", ribbon(px, py, w, i0, i1, 0.16, 0.5));
  skin.shine.setAttribute("d", ribbon(px, py, w, i0, i1, -0.38, -0.12));
  skin.spots.forEach((e, k) => {
    const s = phase + k * 26, i = Math.round(s / STEP);
    if (i < i0 + 2 || i >= i1 - 3) { e.setAttribute("rx", 0); return; }
    const tx = px[i + 1] - px[i - 1], ty = py[i + 1] - py[i - 1], l = Math.hypot(tx, ty) || 1;
    const ang = (Math.atan2(ty, tx) * 180) / Math.PI, side = (k % 2 ? 0.16 : -0.16) * w[i];
    e.setAttribute("rx", (w[i] * 0.2 + 0.8).toFixed(1)); e.setAttribute("ry", (w[i] * 0.13 + 0.6).toFixed(1));
    e.setAttribute("transform", `translate(${(px[i] - (ty / l) * side).toFixed(1)} ${(py[i] + (tx / l) * side).toFixed(1)}) rotate(${ang.toFixed(0)})`);
  });
}

export function startPipCoil(svg, reduced) {
  if (!svg) return { stop() {} };
  const back = svg.querySelector(".pip-live"), front = svg.querySelector(".pip-front"), head = svg.querySelector(".pip-head");
  back.replaceChildren(); front.replaceChildren();
  const sp = spine(PTS), skinBack = makeSkin(back), skinFront = makeSkin(front);
  const sTail = sp.at[TAIL_END] * STEP, sRise = sp.at[RISE] * STEP;
  const px = new Float32Array(sp.n), py = new Float32Array(sp.n), w = new Float32Array(sp.n);
  const t0 = performance.now();
  const tongue = svg.querySelector(".pip-tongue"), hood = svg.querySelector(".pip-hood");
  /* organic wobble: a few out-of-step sines, so it never looks like a loop */
  const wob = (t, f, p = 0) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.13 + p * 1.7 + 1.3) * 0.28 + Math.sin(t * f * 3.71 + p * 0.6 + 4.1) * 0.12;
  /* the head: still for a while, then turns to look somewhere else; the neck follows a moment later */
  const LOOKS = [[0, 0, 0], [-18, -6, -16], [15, -10, 13], [-8, -16, -6], [11, 5, 9], [2, -6, 3], [-12, 4, -10]];
  const look = { x: 0, y: 0, r: 0 }, vel = { x: 0, y: 0, r: 0 }, target = { x: 0, y: 0, r: 0 };
  const hist = [];
  let raf = 0, headOp = 0, last = 0, nextLook = 3.2, lastPick = 0, speaking = false, nextFlick = 2.9;
  const flick = () => {
    if (reduced || !tongue?.animate) return;
    tongue.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)", offset: 0.22 }, { transform: "scaleY(.35)", offset: 0.42 },
      { transform: "scaleY(1)", offset: 0.62 }, { transform: "scaleY(0)" }], { duration: 430, easing: "ease-in-out" });
  };
  const delayed = (tt) => {                     // where the head was tt seconds ago
    for (let k = hist.length - 1; k >= 0; k--) if (hist[k][0] <= tt) return hist[k];
    return hist[0] || [0, 0, 0];
  };
  const frame = (now) => {
    const t = (now - t0) / 1000, dt = Math.min(0.05, t - last); last = t;
    const grow = reduced ? 1 : smooth((t - 0.4) / 2.1);          // Pip climbs up and wraps round
    const settled = reduced ? 0 : smooth((t - 2.5) / 0.9);
    const m = Math.max(4, Math.min(sp.n, Math.round(sp.n * grow)));

    if (t > nextLook) {                          // pick a new place to look (or face the camera while talking)
      let k; do { k = (Math.random() * LOOKS.length) | 0; } while (k === lastPick);
      if (speaking && Math.random() < 0.6) k = 0;
      lastPick = k; [target.x, target.y, target.r] = LOOKS[k];
      nextLook = t + 1.3 + Math.random() * 2.8;
      if (Math.random() < 0.55) nextFlick = Math.min(nextFlick, t + 0.35);
    }
    if (t > nextFlick && settled > 0.5) { flick(); nextFlick = t + (speaking ? 0.9 : 1.8) + Math.random() * (speaking ? 1.2 : 3); }
    for (const k of ["x", "y", "r"]) {           // a spring: quick turn, tiny overshoot, then still
      const acc = (target[k] - look[k]) * 22 - vel[k] * 7.2;
      vel[k] += acc * dt; look[k] += vel[k] * dt;
    }
    hist.push([t, look.x * settled, look.y * settled]);
    while (hist.length && hist[0][0] < t - 1.2) hist.shift();

    const breathe = 1 + 0.03 * wob(t, 1.1);      // slow, uneven breathing
    for (let i = 0; i < m; i++) {
      const s = i * STEP;
      let off = 0.9 * wob(t - s / 90, 0.9);                                  // the coil only shifts a little
      const kt = smooth((sTail - s) / 190);                                  // the hanging tail: a slow wave runs down it
      off += kt * (5 + 4 * kt) * wob(t - (sTail - s) / 60, 1.25, 2);
      let ox = sp.nx[i] * off, oy = sp.ny[i] * off;
      const kh = smooth((s - sRise) / 210);                                  // the neck follows the head, a beat late
      if (kh > 0) {
        const [, hx, hy] = delayed(t - (sp.len - s) / 260);
        ox += kh * (hx + 3 * wob(t, 0.7, 1)); oy += kh * (hy + 2 * wob(t, 0.8, 3));
      }
      px[i] = sp.x[i] + ox; py[i] = sp.y[i] + oy;
      const fTail = s / sTail, fHead = (sp.len - s) / 90;
      w[i] = W * breathe * Math.min(1, 0.1 + 0.9 * Math.min(1, fTail) ** 0.8) * (fHead < 1 ? 0.74 + 0.26 * fHead : 1);
    }
    const phase = (13 + 9 * wob(t, 0.28)) % 26;                              // scales slide back and forth as it grips
    paint(skinBack, px, py, w, 0, m, phase);
    paint(skinFront, px, py, w, sp.at[FRONT[0]], Math.min(m, sp.at[FRONT[1]]), phase);
    const x = px[m - 1], y = py[m - 1], b = Math.max(0, m - 5);
    const a = (Math.atan2(y - py[b], x - px[b]) * 180) / Math.PI + 90;
    const rot = Math.max(-30, Math.min(30, ((a + 540) % 360) - 180)) * (1 - settled * 0.6) + look.r * settled + 1.5 * wob(t, 0.9, 5);
    const flare = 1 + (speaking ? 0.06 : 0) + 0.03 * wob(t, 0.6, 2);
    head.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(1.22) translate(0 -40)`);
    if (hood) hood.style.transform = `scaleX(${flare.toFixed(3)})`;
    const want = (m - 1) * STEP > 50 && !inside(x, y, NECK) ? 1 : 0;      // hide the head while it is behind the neck
    headOp += (want - headOp) * (reduced ? 1 : 0.2);
    head.setAttribute("opacity", headOp.toFixed(2));
    if (!reduced) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return {
    stop() { cancelAnimationFrame(raf); },
    speak(on) { speaking = on; if (on) { nextLook = 0; nextFlick = 0; } },
  };
}
