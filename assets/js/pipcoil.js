/* Pip coiled round my neck in the CREATOR photo.
   Two strands come out from behind the neck (a clipped copy of the photo sits on top of them),
   drape over the collar, cross on the chest; the tail hangs, the head rises by my right cheek.
   Always alive: a slow wave runs down the body, it breathes, the head sways, the tail flicks.
   Coordinates are the photo's own pixels (760 x 856). */
const NS = "http://www.w3.org/2000/svg";
const STEP = 3;
const HEAD_PTS = [[430, 455], [385, 470], [345, 490], [318, 532], [312, 592], [330, 650], [380, 690], [450, 702],
  [530, 684], [598, 642], [640, 582], [656, 512], [654, 444], [642, 392]];
const TAIL_PTS = [[455, 465], [505, 478], [540, 500], [550, 542], [532, 592], [508, 640], [494, 690], [492, 735], [505, 768]];
const W = 25;

const smooth = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};

/* Catmull-Rom through the points, then even spacing along the length */
function spine(pts) {
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    for (let j = 0; j < 24; j++) {
      const t = j / 24, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
        + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  dense.push(pts[pts.length - 1]);
  const x = [dense[0][0]], y = [dense[0][1]];
  let carry = 0;
  for (let i = 1; i < dense.length; i++) {
    let [ax, ay] = dense[i - 1]; const [bx, by] = dense[i];
    let seg = Math.hypot(bx - ax, by - ay);
    while (carry + seg >= STEP) {
      const f = (STEP - carry) / seg; ax += (bx - ax) * f; ay += (by - ay) * f;
      x.push(ax); y.push(ay); seg = Math.hypot(bx - ax, by - ay); carry = 0;
    }
    carry += seg;
  }
  const n = x.length, nx = new Float32Array(n), ny = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2);
    const tx = x[b] - x[a], ty = y[b] - y[a], l = Math.hypot(tx, ty) || 1;
    nx[i] = -ty / l; ny[i] = tx / l;
  }
  return { x, y, nx, ny, n, len: (n - 1) * STEP };
}

function makeStrand(parent, kind) {
  const g = el("g", { class: "pc-strand" }, parent);
  return {
    kind, sp: spine(kind === "head" ? HEAD_PTS : TAIL_PTS),
    outline: el("path", { class: "pc-outline" }, g),
    body: el("path", { class: "pc-body" }, g),
    belly: el("path", { class: "pc-belly" }, g),
    shine: el("path", { class: "pc-shine" }, g),
    spots: Array.from({ length: 34 }, () => el("ellipse", { class: "pc-spot" }, g)),
    px: [], py: [], w: [], m: 0,
  };
}

function ribbon(px, py, w, m, from, to) {   // band between two fractions of the width (-.5 .. .5)
  const L = [], R = [];
  for (let i = 0; i < m; i++) {
    const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1);
    const tx = px[b] - px[a], ty = py[b] - py[a], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
    L.push(`${(px[i] + nx * w[i] * from).toFixed(1)} ${(py[i] + ny * w[i] * from).toFixed(1)}`);
    R.push(`${(px[i] + nx * w[i] * to).toFixed(1)} ${(py[i] + ny * w[i] * to).toFixed(1)}`);
  }
  return `M${L.join("L")}L${R.reverse().join("L")}Z`;
}

function update(st, t, grow, breathe) {
  const { sp, kind } = st, m = Math.max(3, Math.min(sp.n, Math.round(sp.n * grow)));
  const shown = (m - 1) * STEP;
  st.m = m; st.px.length = st.py.length = st.w.length = m;
  for (let i = 0; i < m; i++) {
    const s = i * STEP;
    const wave = smooth((s - 45) / 90) * 3.6 * Math.sin((2 * Math.PI * s) / 170 - 2.2 * t);
    let ox = sp.nx[i] * wave, oy = sp.ny[i] * wave;
    if (kind === "head") {                       // the free end sways, more towards the head
      const k = smooth((s - (sp.len - 190)) / 170);
      ox += k * 11 * Math.sin(1.15 * t); oy += k * 4.5 * Math.sin(2.3 * t + 0.6);
    } else {                                     // the tail tip flicks
      const k = smooth((s - (sp.len - 120)) / 110), wig = k * 7 * Math.sin(3.1 * t - s / 18);
      ox += sp.nx[i] * wig; oy += sp.ny[i] * wig;
    }
    st.px[i] = sp.x[i] + ox; st.py[i] = sp.y[i] + oy;
    const f = s / Math.max(1, shown);
    st.w[i] = W * breathe * (kind === "tail" ? (f < 0.5 ? 1 : 0.1 + 0.9 * (1 - (f - 0.5) / 0.5) ** 1.3)
      : (f > 0.9 ? 0.78 + 0.22 * (1 - (f - 0.9) / 0.1) : 1));
  }
  const { px, py, w } = st;
  st.outline.setAttribute("d", ribbon(px, py, w.map((v) => v + 3.2), m, -0.5, 0.5));
  st.body.setAttribute("d", ribbon(px, py, w, m, -0.5, 0.5));
  st.belly.setAttribute("d", ribbon(px, py, w, m, 0.18, 0.5));
  st.shine.setAttribute("d", ribbon(px, py, w, m, -0.36, -0.12));
  const phase = (t * 7) % 22;                    // the pattern creeps along: it slithers
  st.spots.forEach((e, k) => {
    const s = phase + k * 22, i = Math.round(s / STEP);
    if (s < 28 || i >= m - 4) { e.setAttribute("rx", 0); return; }
    const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1);
    const ang = (Math.atan2(py[b] - py[a], px[b] - px[a]) * 180) / Math.PI;
    const side = (k % 2 ? 0.17 : -0.17) * w[i], l = Math.hypot(px[b] - px[a], py[b] - py[a]) || 1;
    const nx = -(py[b] - py[a]) / l, ny = (px[b] - px[a]) / l;
    e.setAttribute("rx", (w[i] * 0.2 + 0.8).toFixed(1)); e.setAttribute("ry", (w[i] * 0.13 + 0.6).toFixed(1));
    e.setAttribute("transform", `translate(${(px[i] + nx * side).toFixed(1)} ${(py[i] + ny * side).toFixed(1)}) rotate(${ang.toFixed(0)})`);
  });
  return shown;
}

export function startPipCoil(svg, reduced) {
  if (!svg) return { stop() {} };
  const live = svg.querySelector(".pip-live"), head = svg.querySelector(".pip-head");
  live.replaceChildren();
  const tail = makeStrand(live, "tail"), neck = makeStrand(live, "head");   // head strand crosses over the tail
  const t0 = performance.now();
  let raf = 0;
  const frame = (now) => {
    const t = (now - t0) / 1000;
    const grow = reduced ? 1 : smooth((t - 0.45) / 1.5);
    const breathe = 1 + 0.035 * Math.sin(t * 1.9);
    update(tail, t, Math.min(1, grow * 1.08), breathe);
    const shown = update(neck, t, grow, breathe);
    const m = neck.m, x = neck.px[m - 1], y = neck.py[m - 1];
    const a = (Math.atan2(y - neck.py[Math.max(0, m - 4)], x - neck.px[Math.max(0, m - 4)]) * 180) / Math.PI + 90;
    const rot = Math.max(-38, Math.min(38, ((a + 540) % 360) - 180)) + 4 * Math.sin(t * 1.7);
    head.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(1.12) translate(0 -18)`);
    head.setAttribute("opacity", smooth((shown - 60) / 40).toFixed(2));
    if (!reduced) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { stop() { cancelAnimationFrame(raf); } };
}
