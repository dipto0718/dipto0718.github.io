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
const W = 48;
const PTS = [
  [330, 920], [299, 846], [277, 763], [280, 679], [304, 610], [339, 570],   // tail up the left of the chest
  [399, 543], [459, 541],                                                    // behind the neck
  [509, 555], [535, 586], [503, 620], [441, 633], [381, 617], [349, 589], [339, 567],   // round the front of the neck
  [375, 534], [449, 522],                                                    // behind again
  [516, 529], [575, 536], [630, 517], [673, 474], [695, 424], [695, 386],   // up over the right shoulder
];
const FRONT = [8, 14];       // control points that bound the front loop
const TAIL_END = 5;          // where the hanging tail meets the neck
const RISE = 17;             // where the free end leaves the neck
const NECK = [[313, 350], [325, 458], [342, 541], [359, 586], [380, 622], [405, 657], [437, 624], [471, 596], [502, 574], [530, 547], [556, 505], [580, 446], [595, 350]];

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

/* Light comes from the upper left. Each slice of the body is a little cylinder:
   bright where it faces the light, a tight shine, dark at the far edge, and a soft shadow on the skin below. */
const LX = -0.45, LY = -0.89;

function makeSkin(parent, withShadow) {
  const g = el("g", { class: "pc-skin" }, parent);
  return {
    shadow: withShadow ? el("path", { class: "pc-shadow", filter: "url(#pcBlurL)" }, g) : null,
    outline: el("path", { class: "pc-outline" }, g),
    body: el("path", { class: "pc-body" }, g),
    belly: el("path", { class: "pc-belly" }, g),
    darkA: el("path", { class: "pc-dark", filter: "url(#pcBlurM)" }, g),
    darkB: el("path", { class: "pc-dark", filter: "url(#pcBlurM)" }, g),
    rows: el("path", { class: "pc-rows" }, g),
    spots: Array.from({ length: 64 }, () => el("ellipse", { class: "pc-spot" }, g)),
    light: el("path", { class: "pc-light", filter: "url(#pcBlurM)" }, g),
    spec: el("path", { class: "pc-spec", filter: "url(#pcBlurS)" }, g),
  };
}

/* a band between two fractions of the width (-.5 .. .5); from / to may change along the body */
function ribbon(px, py, nx, ny, w, i0, i1, from, to, dx = 0, dy = 0) {
  const L = [], R = [];
  for (let i = i0; i < i1; i++) {
    const f = typeof from === "function" ? from(i) : from, g = typeof to === "function" ? to(i) : to;
    L.push(`${(px[i] + nx[i] * w[i] * f + dx).toFixed(1)} ${(py[i] + ny[i] * w[i] * f + dy).toFixed(1)}`);
    R.push(`${(px[i] + nx[i] * w[i] * g + dx).toFixed(1)} ${(py[i] + ny[i] * w[i] * g + dy).toFixed(1)}`);
  }
  return L.length > 1 ? `M${L.join("L")}L${R.reverse().join("L")}Z` : "";
}

function paint(skin, px, py, nx, ny, lit, w, i0, i1, phase) {
  if (skin.shadow) skin.shadow.setAttribute("d", ribbon(px, py, nx, ny, w, i0, i1, -0.55, 0.55, 6, 11));
  skin.outline.setAttribute("d", ribbon(px, py, nx, ny, w.map((v) => v + 3.5), i0, i1, -0.5, 0.5));
  skin.body.setAttribute("d", ribbon(px, py, nx, ny, w, i0, i1, -0.5, 0.5));
  skin.belly.setAttribute("d", ribbon(px, py, nx, ny, w, i0, i1, 0.22, 0.5));
  // the edges turned away from the light go dark (the side facing it only a little)
  skin.darkA.setAttribute("d", ribbon(px, py, nx, ny, w, i0, i1, -0.5, (i) => -0.4 + 0.3 * Math.max(0, lit[i])));
  skin.darkB.setAttribute("d", ribbon(px, py, nx, ny, w, i0, i1, (i) => 0.4 - 0.3 * Math.max(0, -lit[i]), 0.5));
  // a soft lit stripe and a tight wet-looking shine, both sliding to whichever side faces the light
  skin.light.setAttribute("d", ribbon(px, py, nx, ny, w, i0, i1, (i) => 0.27 * lit[i] - 0.15, (i) => 0.27 * lit[i] + 0.11));
  skin.spec.setAttribute("d", ribbon(px, py, nx, ny, w, i0, i1, (i) => 0.31 * lit[i] - 0.045, (i) => 0.31 * lit[i] + 0.03));
  // rows of scales across the body, creeping along with it
  let d = "";
  for (let s0 = (phase % 6) + i0 * STEP; s0 < (i1 - 2) * STEP; s0 += 6) {
    const i = Math.round(s0 / STEP); if (i <= i0 + 1) continue;
    const a = 0.42, k = w[i] * a, bow = 2.2;           // a slight bow, like overlapping scales
    d += `M${(px[i] - nx[i] * k).toFixed(1)} ${(py[i] - ny[i] * k).toFixed(1)}Q${(px[i] - (ny[i]) * -bow).toFixed(1)} ${(py[i] + nx[i] * -bow).toFixed(1)} ${(px[i] + nx[i] * k).toFixed(1)} ${(py[i] + ny[i] * k).toFixed(1)}`;
  }
  skin.rows.setAttribute("d", d);
  skin.spots.forEach((e, k) => {
    const s = phase + k * 26, i = Math.round(s / STEP);
    if (i < i0 + 2 || i >= i1 - 3) { e.setAttribute("rx", 0); return; }
    const sideF = k % 2 ? 0.17 : -0.17, side = sideF * w[i];
    const facing = Math.sign(sideF) * lit[i];                 // spots on the shaded side are darker and foreshortened
    const ang = (Math.atan2(nx[i], -ny[i]) * 180) / Math.PI;
    e.setAttribute("rx", (w[i] * 0.2 + 0.8).toFixed(1)); e.setAttribute("ry", ((w[i] * 0.13 + 0.6) * (0.75 + 0.25 * Math.max(0, facing))).toFixed(1));
    e.setAttribute("opacity", (0.62 + 0.38 * (0.5 + 0.5 * facing)).toFixed(2));
    e.setAttribute("transform", `translate(${(px[i] + nx[i] * side).toFixed(1)} ${(py[i] + ny[i] * side).toFixed(1)}) rotate(${ang.toFixed(0)})`);
  });
}

/* blur filters and the head's rounded shading, added once */
function addDefs(svg) {
  if (svg.querySelector("#pcBlurM")) return;
  const defs = svg.querySelector("defs") || el("defs", {}, svg);
  const blur = (id, sd) => { const f = el("filter", { id, x: "-30%", y: "-30%", width: "160%", height: "160%" }, defs); el("feGaussianBlur", { stdDeviation: sd }, f); };
  blur("pcBlurS", 0.9); blur("pcBlurM", 2.2); blur("pcBlurL", 6);
  const rg = el("radialGradient", { id: "pcHeadG", cx: "0.36", cy: "0.3", r: "0.78" }, defs);
  [["0", "#7fb6ee"], ["0.45", "#3f82c9"], ["1", "#1a4c84"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, rg));
  const hg = el("radialGradient", { id: "pcHoodG", cx: "0.4", cy: "0.25", r: "0.85" }, defs);
  [["0", "#5d9ce0"], ["0.6", "#2f6fb2"], ["1", "#173f6e"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, hg));
}

export function startPipCoil(svg, reduced) {
  if (!svg) return { stop() {} };
  const back = svg.querySelector(".pip-live"), front = svg.querySelector(".pip-front"), head = svg.querySelector(".pip-head");
  back.replaceChildren(); front.replaceChildren();
  addDefs(svg);
  const sp = spine(PTS), skinBack = makeSkin(back, true), skinFront = makeSkin(front, true);
  const sTail = sp.at[TAIL_END] * STEP, sRise = sp.at[RISE] * STEP;
  const px = new Float32Array(sp.n), py = new Float32Array(sp.n), w = new Float32Array(sp.n);
  const nxA = new Float32Array(sp.n), nyA = new Float32Array(sp.n), lit = new Float32Array(sp.n);
  // the head: rounded shading, a shine, and the eyes on their own layer so they can turn with the head
  head.querySelector(".sn-skin")?.setAttribute("style", "fill:url(#pcHeadG)");
  head.querySelector(".hood-out")?.setAttribute("style", "fill:url(#pcHoodG)");
  if (!head.querySelector(".pc-headshine")) {
    const sk = head.querySelector(".sn-skin");
    sk.after(el("ellipse", { class: "pc-headshine", cx: -12, cy: -15, rx: 15, ry: 7, filter: "url(#pcBlurM)" }));
  }
  const eyes = head.querySelector(".pip-eyes");
  let eyeWrap = eyes?.parentNode?.classList?.contains("pc-eyewrap") ? eyes.parentNode : null;
  if (eyes && !eyeWrap) { eyeWrap = el("g", { class: "pc-eyewrap" }); eyes.before(eyeWrap); eyeWrap.appendChild(eyes); }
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
      const ripple = 1 + 0.045 * Math.sin(s / 34 - t * 1.9) * settled;      // a slow squeeze runs along the coil, like it is gripping
      w[i] = W * breathe * ripple * Math.min(1, 0.1 + 0.9 * Math.min(1, fTail) ** 0.8) * (fHead < 1 ? 0.74 + 0.26 * fHead : 1);
    }
    for (let i = 0; i < m; i++) {                                            // which way each slice faces, and how much light it gets
      const a = Math.max(0, i - 2), b = Math.min(m - 1, i + 2);
      const tx = px[b] - px[a], ty = py[b] - py[a], l = Math.hypot(tx, ty) || 1;
      nxA[i] = -ty / l; nyA[i] = tx / l; lit[i] = nxA[i] * LX + nyA[i] * LY;
    }
    const phase = ((reduced ? 0 : t * 2.4) + 13 + 7 * wob(t, 0.28)) % 26 + 26; // the body slowly glides along itself, gripping as it goes
    paint(skinBack, px, py, nxA, nyA, lit, w, 0, m, phase);
    paint(skinFront, px, py, nxA, nyA, lit, w, sp.at[FRONT[0]], Math.min(m, sp.at[FRONT[1]]), phase);
    const x = px[m - 1], y = py[m - 1], b = Math.max(0, m - 5);
    const a = (Math.atan2(y - py[b], x - px[b]) * 180) / Math.PI + 90;
    const rot = Math.max(-30, Math.min(30, ((a + 540) % 360) - 180)) * (1 - settled * 0.6) + look.r * settled + 1.5 * wob(t, 0.9, 5);
    const flare = 1 + (speaking ? 0.06 : 0) + 0.03 * wob(t, 0.6, 2);
    // turning the head left / right: it narrows, the eyes slide towards the turn and the hood the other way (a 3D turn)
    const yaw = Math.max(-1, Math.min(1, (look.x * settled) / 18 + 0.12 * wob(t, 0.5, 7)));
    const bob = 2.2 * wob(t, 1.1) * settled;                                  // breathing lifts the head a little
    head.setAttribute("transform", `translate(${x.toFixed(1)} ${(y + bob).toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(1.45 * (1 - 0.14 * Math.abs(yaw))).toFixed(3)} 1.45) translate(0 -40)`);
    if (eyeWrap) eyeWrap.setAttribute("transform", `translate(${(yaw * 6).toFixed(1)} 0)`);
    if (hood) hood.style.transform = `translateX(${(-yaw * 4).toFixed(1)}px) scaleX(${(flare * (1 - 0.1 * Math.abs(yaw))).toFixed(3)})`;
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
