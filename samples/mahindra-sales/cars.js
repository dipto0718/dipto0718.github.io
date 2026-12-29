// Car bodies sculpted in code from published dimensions and the visible design of each model.
// Units are metres. s = distance from the front bumper, x = right, y = up. The car faces -z.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { SPECS } from "./models.js";
import { buildCabin } from "./cabin.js";
import { dress } from "./real.js";

const { clamp, lerp } = THREE.MathUtils;
export const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* smooth curve through points, never overshoots (monotone cubic) */
export function curve(pts) {
  const n = pts.length, X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]);
  if (n === 1) return () => Y[0];
  const d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  return (x) => {
    if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1];
    let i = 0; while (x > X[i + 1]) i++;
    const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * Y[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

/* ---------- shared materials (paint is made per car) ---------- */
const std = (color, roughness, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide, ...more });
export const MAT = {
  gloss: std(0x08090b, 0.12, 0.2), plastic: std(0x17181a, 0.72), rubber: std(0x0c0c0d, 0.88), gap: std(0x030303, 1, 0, { envMapIntensity: 0 }),
  chrome: std(0xe2e6ea, 0.12, 1), satin: std(0xa7abb0, 0.38, 0.85), dark: std(0x2a2c30, 0.4, 0.7), under: std(0x070707, 1, 0, { envMapIntensity: 0.1 }),
  lens: new THREE.MeshPhysicalMaterial({ color: 0x15181d, roughness: 0.06, metalness: 0.5, clearcoat: 1, side: THREE.DoubleSide }),
  head: std(0xffffff, 0.2, 0, { emissive: 0xf4f7ff, emissiveIntensity: 1.6 }), drl: std(0xffffff, 0.2, 0, { emissive: 0xffffff, emissiveIntensity: 2.2 }),
  amber: std(0xff8a1f, 0.3, 0, { emissive: 0xff6a00, emissiveIntensity: 0.25 }), tail: std(0x9c0a14, 0.12, 0, { emissive: 0xff1024, emissiveIntensity: 0.9 }),
  redlens: std(0x5e060c, 0.1, 0.2, { emissive: 0x5a0008, emissiveIntensity: 0.35 }), plate: std(0xf4f4ef, 0.5), tyre: std(0x131314, 0.92), copper: std(0xb87348, 0.3, 0.9),
};

const norm = (g) => { const n = g.attributes.position.count; if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i)); for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.morphAttributes = {}; g.clearGroups(); return g; };
function mirrored(g) {
  const m = g.clone(), p = m.attributes.position, n = m.attributes.normal, x = m.index;
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); }
  for (let i = 0; i < x.count; i += 3) { const t = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, t); }
  return m;
}

/** collects geometry per material and merges it, so a whole car is about twenty draw calls */
export class Bag {
  constructor() { this.m = new Map(); }
  add(g, mat, both = false) { const o = norm(g); if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(o); if (both) this.m.get(mat).push(mirrored(o)); return this; }
  grid(nu, nv, fn, mat, both = false) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv, i, j); pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
    return this.mesh(pos, idx, mat, both, uv);
  }
  mesh(pos, idx, mat, both, uv) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; // no crease along the centre line
    if (both) for (let i = 0; i < n.count; i++) if (Math.abs(pos[i * 3]) < 1e-4) { const l = Math.hypot(n.getY(i), n.getZ(i)) || 1; n.setXYZ(i, 0, n.getY(i) / l, n.getZ(i) / l); }
    return this.add(g, mat, both);
  }
  box(w, h, l, mat, x, y, z, { r = 0, both = false, rx = 0, ry = 0, rz = 0, shape, seg = 3 } = {}) {
    let g = r ? new RoundedBoxGeometry(w, h, l, seg, Math.min(r, w / 2.01, h / 2.01, l / 2.01)) : new THREE.BoxGeometry(w, h, l);
    if (shape) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const o = shape(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, o[0], o[1], o[2]); } if (r) { g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g, 1e-5); } g.computeVertexNormals(); }
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); return this.add(g, mat, both);
  }
  put(g, mat, x, y, z, rx = 0, ry = 0, rz = 0, both = false) { g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); return this.add(g, mat, both); }
  into(group) { for (const [mat, list] of this.m) { const mesh = new THREE.Mesh(mergeGeometries(list, false), mat); list.forEach((g) => g.dispose()); group.add(mesh); } this.m.clear(); return group; }
}

/* ---------- polygon helpers ---------- */
export const rect = (u0, y0, u1, y1) => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
export const circle = (u, y, r, n = 26, sq = 1) => Array.from({ length: n }, (_, i) => [u + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r * sq]);
export function round(poly, r, n = 4) { // soften the corners of a polygon
  const out = [];
  poly.forEach((p, i) => {
    const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const k = Math.min(p[2] ?? r, la * 0.45, lb * 0.45); if (k < 1e-4) return out.push([p[0], p[1]]);
    const A = [p[0] + (a[0] - p[0]) / la * k, p[1] + (a[1] - p[1]) / la * k], B = [p[0] + (b[0] - p[0]) / lb * k, p[1] + (b[1] - p[1]) / lb * k];
    for (let j = 0; j <= n; j++) { const t = j / n; out.push([(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * p[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * p[1] + t * t * B[1]]); }
  });
  return out;
}

/* ---------- the plan outline of the car, seen from above ---------- */
function outline(L, hw, f, r) {
  let P = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; P.push([t * (hw - f.rx), f.bow * t * t]); }
  for (let i = 1; i <= 16; i++) { const q = i / 16 * Math.PI / 2; P.push([hw - f.rx + f.rx * Math.sin(q), f.bow + f.rs * (1 - Math.cos(q))]); }
  for (let i = 0; i <= 16; i++) { const q = (1 - i / 16) * Math.PI / 2; P.push([hw - r.rx + r.rx * Math.sin(q), L - r.bow - r.rs * (1 - Math.cos(q))]); }
  for (let i = 19; i >= 0; i--) { const t = i / 20; P.push([t * (hw - r.rx), L - r.bow * t * t]); }
  const resample = (Q, step) => { const D = [0]; for (let i = 1; i < Q.length; i++) D.push(D[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const A = D.at(-1), n = Math.round(A / step), o = []; let k = 0; for (let i = 0; i <= n; i++) { const a = A * i / n; while (k < D.length - 2 && D[k + 1] < a) k++; const t = (a - D[k]) / (D[k + 1] - D[k] || 1); o.push([lerp(Q[k][0], Q[k + 1][0], t), lerp(Q[k][1], Q[k + 1][1], t)]); } return [o, A / n]; };
  let step; [P] = resample(P, 0.02);
  for (let it = 0; it < 8; it++) P = P.map((p, i) => { const a = P[i - 1] || [-P[1][0], P[1][1]], b = P[i + 1] || [-P[P.length - 2][0], P[P.length - 2][1]]; return i === 0 || i === P.length - 1 ? [0, p[1]] : [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  [P, step] = resample(P, 0.02);
  const N = P.length - 1, A = N * step;
  const at = (a) => {
    const f = clamp(a / step, 0, N - 1e-6), i = Math.floor(f), t = f - i, p = P[i], q = P[i + 1], pm = P[i - 1] || [-P[1][0], P[1][1]], qn = P[i + 2] || [-P[N - 1][0], P[N - 1][1]];
    let dx = lerp(q[0] - pm[0], qn[0] - p[0], t), ds = lerp(q[1] - pm[1], qn[1] - p[1], t); const l = Math.hypot(dx, ds) || 1;
    return { x: lerp(p[0], q[0], t), s: lerp(p[1], q[1], t), nx: ds / l, ns: -dx / l };
  };
  const mid = Math.floor(N / 2), aOfS = (s) => { let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m][1] < s) lo = m; else hi = m; } return (lo + (s - P[lo][1]) / ((P[hi][1] - P[lo][1]) || 1)) * step; };
  return { at, A, aOfS };
}

/* ---------- body kit: surface functions + drawing helpers for one spec ---------- */
export function makeKit(spec) {
  const bag = new Bag(), c = { archN: 2, bow: 0.1, rr: 0.05, crown: 0.045, roofCrown: 0.05, bulge: 0.03, dome: 0, ...spec };
  const hw = c.W / 2, L = c.L, ax = [c.fo, c.fo + c.wb], O = outline(L, hw, c.front, c.rear);
  const shoulder = curve(c.shoulder), prof = curve(c.prof || [[0, -0.055], [0.18, -0.014], [0.42, 0], [0.66, -0.006], [0.84, -0.01], [1, -0.024]]);
  const F = curve(c.F || [[0.3, 0.05], [0.5, 0], [0.8, 0.02], [1.05, 0.06]]), Rr = curve(c.R || [[0.35, 0.04], [0.55, 0], [0.9, 0.05], [1.2, 0.1]]);
  const base = (s) => (s < ax[0] ? c.under[0] : s < ax[1] ? c.under[1] : c.under[2]);
  const archY = (d, R) => c.tyre + R * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(d) / R, c.archN)), 1 / c.archN);
  const low = (a) => { const o = O.at(a); let y = base(o.s); if (o.nx > 0.8) for (const z of ax) if (Math.abs(o.s - z) < c.arch) y = Math.max(y, archY(o.s - z, c.arch)); return y; };
  const B = (a0, y, d = 0) => {
    const sg = a0 < 0 ? -1 : 1, a = Math.abs(a0), o = O.at(a), T = shoulder(o.s), yn = (y - 0.3) / (T - 0.3);
    let off = prof(yn) + d; const t = T - y; if (t < c.rr) off -= c.rr - Math.sqrt(Math.max(0, c.rr ** 2 - (c.rr - Math.max(0, t)) ** 2));
    if (c.flare) for (const z of ax) off += c.flare * Math.exp(-(((o.s - z) / 0.46) ** 2)) * smooth(yn, 1.02, 0.6) * Math.max(0, o.nx);
    if (c.crease) for (const [y0, amt, sl = 0, w = 0.035] of c.crease) { const q = (y - y0 - sl * (o.s - L / 2)) / w; off += 1.5 * amt * Math.exp(-q * q) * Math.max(0, o.nx) * smooth(o.s, 0.5, 1.1) * smooth(o.s, L - 0.1, L - 0.7); }
    const wf = clamp(1 - o.s / 0.9, 0, 1) ** 2, wr = clamp(1 - (L - o.s) / 0.8, 0, 1) ** 2;
    return V(sg * (o.x + o.nx * off), y, o.s + o.ns * off + F(y) * wf - Rr(y) * wr - L / 2);
  };
  const rim = (a) => B(a, shoulder(O.at(Math.abs(a)).s));
  // hood
  const aCowl = O.aOfS(c.cowl + 0.02), aCor = O.aOfS(c.front.bow + c.front.rs * 0.35), rc = rim(aCowl), frontC = rim(0);
  const cowlS = (u) => c.cowl + c.wsBow * u * u - L / 2;
  const hoodY = (u, s, sF) => shoulder(s + L / 2) + c.crown * smooth(s - sF, 0, 0.45) * (1 - Math.abs(u) ** 2.4) + (c.domeFn ? c.domeFn(Math.abs(u), s + L / 2) * smooth(s - sF, 0.02, 0.3) : 0);
  const hood = (u, t) => {
    const au = Math.abs(u), f0 = rim(au * aCor), side = rim(lerp(aCor, aCowl, t)), z1 = cowlS(au), x1 = au * rc.x;
    const C0 = f0, xs = (1 - t) * C0.x + t * x1 + au * side.x - ((1 - t) * au * rim(aCor).x + t * au * rc.x);
    const midZ = lerp(frontC.z, cowlS(0), t), zs = (1 - t) * C0.z + t * z1 + (1 - au) * midZ + au * side.z - ((1 - t) * ((1 - au) * frontC.z + au * rim(aCor).z) + t * ((1 - au) * cowlS(0) + au * rc.z));
    const y = au > 0.995 ? side.y : t < 0.005 ? C0.y : hoodY(au, zs, lerp(frontC.z, rim(aCor).z, au * au));
    return V(Math.sign(u || 1) * xs, y, zs);
  };
  const H = (x, s, d = 0) => { const a = O.aOfS(Math.max(s, c.front.bow + 0.06)), xe = rim(a).x; return V(x, hoodY(x / xe, s - L / 2, frontC.z) + d, s - L / 2); };
  // glasshouse: q 0..1 windscreen (centre to pillar), 1..2 side, 2..3 rear
  const hb = c.gw[0] / 2, ht = c.gw[1] / 2, roofE = curve(c.roof), gb = [c.cowl, c.tailS], gt = [c.roofS[0], c.roofS[1]];
  const ring = (q, w, s0, s1, b0, b1, taper) => { q = clamp(q, 0, 3); if (q <= 1) return [w * q * (1 - taper), s0 + b0 * q * q]; if (q <= 2) { const t = q - 1; return [w * (1 - taper * (2 * t - 1) ** 4), lerp(s0 + b0, s1 - b1, t)]; } const u = 3 - q; return [w * u * (1 - taper), s1 - b1 * u * u]; };
  const G = (q0, v, d = 0, q1 = q0) => {
    const sg = q0 < 0 || q1 < 0 ? -1 : 1, qb = Math.abs(q0), qt = Math.abs(q1), b = ring(qb, hb, gb[0], gb[1], c.wsBow, c.rearBow ?? 0.06, c.gTaper ?? 0.03), t = ring(qt, ht, gt[0], gt[1], c.wsBow * 0.7, c.rearBow ?? 0.06, c.gTaper ?? 0.03);
    const yb = qb < 1 ? hoodY(qb, b[1] - L / 2, frontC.z) - 0.012 : shoulder(b[1]) - 0.006, yt = roofE(t[1]) + (qt < 1 ? c.roofCrown * 0.75 * (1 - qt * qt) : qt > 2 ? c.roofCrown * 0.75 * (1 - (3 - qt) ** 2) : 0);
    const q = lerp(qb, qt, v), ang = q < 1.5 ? smooth(q, 0.78, 1.06) : 1 + smooth(q, 1.94, 2.22); // 0 front, 1 side, 2 rear
    const dir = ang * Math.PI / 2 - Math.PI / 2, h = yt - yb, tt = (1 - v) * h, rr = 0.045;
    let off = d + c.bulge * 4 * v * (1 - v); if (tt < rr) off -= rr - Math.sqrt(Math.max(0, rr * rr - (rr - tt) ** 2));
    return V(sg * (lerp(b[0], t[0], v) + Math.cos(dir) * off), lerp(yb, yt, v), lerp(b[1], t[1], v) + Math.sin(dir) * off - L / 2);
  };
  const qB = (s) => 1 + (s - gb[0] - c.wsBow) / (gb[1] - (c.rearBow ?? 0.06) - gb[0] - c.wsBow), qT = (s) => 1 + (s - gt[0] - c.wsBow * 0.7) / (gt[1] - (c.rearBow ?? 0.06) - gt[0] - c.wsBow * 0.7);

  const maps = { f: (u, y, d) => B(u, y, d), r: (u, y, d) => B(u < 0 ? -(O.A + u) : O.A - u, y, d), s: (s, y, d) => B(O.aOfS(s), y, d), h: (x, s, d) => H(x, s, d), g: (q, v, d) => G(q, v, d) };
  function patch(poly, at, mat, { d = 0.006, depth = 0.02, both = true, seg = 0.07, skirt = mat, inset = 0 } = {}) {
    const map = maps[at], P = poly.map((p) => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(P)) P.reverse();
    const Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(p.distanceTo(q) / seg)); for (let k = 0; k < n; k++) Q.push(p.clone().lerp(q, k / n)); });
    const key = new Map(), pts = Q.map((p) => p.clone()); let tri = THREE.ShapeUtils.triangulateShape(Q, []);
    for (let it = 0; it < 5; it++) {
      let split = false; const mid = (a, b) => { const k = a < b ? a + "_" + b : b + "_" + a; if (!key.has(k)) { key.set(k, pts.length); pts.push(pts[a].clone().lerp(pts[b], 0.5)); } return key.get(k); }, next = [];
      const long = (a, b) => pts[a].distanceTo(pts[b]) > seg * 1.6;
      for (const [a, b, c1] of tri) {
        const e = [long(a, b), long(b, c1), long(c1, a)], n = e.filter(Boolean).length; if (!n) { next.push([a, b, c1]); continue; } split = true;
        const rot = (x, y, z, f) => { if (n === 1) { const m = mid(x, y); next.push([x, m, z], [m, y, z]); } else { const m = mid(x, y), o = mid(y, z); next.push([m, y, o], [x, m, o], [x, o, z]); } };
        if (n === 3) { const m = mid(a, b), o = mid(b, c1), p = mid(c1, a); next.push([a, m, p], [m, b, o], [p, o, c1], [m, o, p]); }
        else if (n === 1) e[0] ? rot(a, b, c1) : e[1] ? rot(b, c1, a) : rot(c1, a, b);
        else !e[2] ? rot(a, b, c1) : !e[0] ? rot(b, c1, a) : rot(c1, a, b);
      }
      tri = next; if (!split) break;
    }
    const pos = []; pts.forEach((p) => { const w = map(p.x, p.y, d); pos.push(w.x, w.y, w.z); }); bag.mesh(pos, tri.flat(), mat, both);
    if (depth) { const n = Q.length; bag.grid(n, 1, (u, v, i, j) => { const p = Q[i % n]; return map(p.x, p.y, j ? d - depth : d); }, skirt, both); }
  }
  function strip(pts, w, at, mat, { d = 0.004, both = true, seg = 0.05, thick = 0 } = {}) { // a ribbon along a path
    const map = maps[at], Q = []; pts.forEach((p, i) => { const q = pts[i + 1]; if (!q) return Q.push(p); const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / seg)); for (let k = 0; k < n; k++) Q.push([lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n), lerp(p[2] ?? w, q[2] ?? w, k / n)]); });
    const N = Q.map((p, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const row = thick ? [[-0.5, d - thick], [-0.5, d], [0.5, d], [0.5, d - thick]] : [[-0.5, d], [0.5, d]];
    bag.grid(Q.length - 1, row.length - 1, (u, v, i, j) => { const k = (Q[i][2] ?? w) * row[j][0]; return map(Q[i][0] + N[i][0] * k, Q[i][1] + N[i][1] * k, row[j][1]); }, mat, both);
  }
  const gquad = (b0, t0, b1, t1, v0, v1, mat, { d = 0, nu = 8, nv = 8, both = true, wall = 0 } = {}) => {
    const f = (dd) => (u, v) => { const w = lerp(v0, v1, v); return G(lerp(b0, b1, u), w, dd, lerp(t0, t1, u)); };
    bag.grid(nu, nv, f(d), mat, both);
    if (wall) { // give pillars real thickness, trimmed on the inside
      bag.grid(nu, nv, f(d - wall), K.trim, both);
      for (const u of [0, 1]) bag.grid(1, nv, (a, v) => f(d - wall * a)(u, v), K.trim, both);
      for (const v of [0, 1]) bag.grid(nu, 1, (u, a) => f(d - wall * a)(u, v), K.trim, both);
    }
  };
  const K = { spec: c, bag, B, G, H, O, L, hw, ax, shoulder, roofE, low, base, archY, rim, hood, qB, qT, patch, strip, gquad, lerp, V, paint: null, trim: null };
  return K;
}

/* ---------- alloy wheels ---------- */
function makeWheel(c) {
  const g = new THREE.Group(), bag = new Bag(), r = c.tyre, R = r * (c.rimK || 0.665), w = c.tyreW || 0.24, st = c.wheel;
  const prof = [[R, -w * 0.42], [R + 0.02, -w * 0.5], [r - 0.05, -w * 0.52], [r - 0.012, -w * 0.44], [r, -w * 0.34], [r, w * 0.34], [r - 0.012, w * 0.44], [r - 0.05, w * 0.52], [R + 0.02, w * 0.5], [R, w * 0.42]].map((p) => new THREE.Vector2(p[0], p[1]));
  bag.put(new THREE.LatheGeometry(prof, 44), MAT.tyre, 0, 0, 0, 0, 0, -Math.PI / 2);
  for (const k of [-0.2, 0, 0.2]) bag.put(new THREE.TorusGeometry(r - 0.001, 0.005, 4, 44), MAT.under, w * k, 0, 0, 0, Math.PI / 2, 0); // tread grooves
  bag.put(new THREE.LatheGeometry([[R - 0.03, -w * 0.4], [R - 0.045, 0], [R - 0.03, w * 0.34], [R - 0.006, w * 0.45], [R + 0.006, w * 0.45]].map((p) => new THREE.Vector2(...p)), 40), MAT.dark, 0, 0, 0, 0, 0, -Math.PI / 2);
  bag.put(new THREE.TorusGeometry(R - 0.002, 0.006, 6, 48), st.lip || MAT.satin, w * 0.45, 0, 0, 0, Math.PI / 2, 0);
  bag.put(new THREE.CylinderGeometry(R * 0.72, R * 0.72, 0.02, 30), MAT.satin, 0, 0, 0, 0, 0, Math.PI / 2); // brake disc
  bag.put(new THREE.CylinderGeometry(R - 0.03, R - 0.03, 0.01, 30), MAT.under, -0.03, 0, 0, 0, 0, Math.PI / 2);
  const face = st.face || MAT.satin, x = w * 0.45;
  const blade = (ang, w0, w1, skew, mat, inner = 0.13, outer = 0.99, lift = 0) => {
    const s = new THREE.Shape(), pt = (rr, off) => { const a = ang + skew * (rr - inner), cx = Math.cos(a), sy = Math.sin(a); return [cx * rr * R - sy * off, sy * rr * R + cx * off]; };
    const n = 6, up = [], dn = []; for (let i = 0; i <= n; i++) { const t = i / n, rr = lerp(inner, outer, t), hw = lerp(w0, w1, t) * R / 2; up.push(pt(rr, hw)); dn.push(pt(rr, -hw)); }
    [...up, ...dn.reverse()].forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
    const body = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), p = body.attributes.position, dish = (q) => { const rr = Math.hypot(p.getX(q), p.getY(q)) / R; return -0.028 * (1 - smooth(rr, 0.1, 0.95)); };
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + dish(i) + lift); body.computeVertexNormals();
    bag.put(body, MAT.gloss, x - 0.036, 0, 0, 0, Math.PI / 2, 0);
    const top = new THREE.ShapeGeometry(s), tp = top.attributes.position; for (let i = 0; i < tp.count; i++) { const rr = Math.hypot(tp.getX(i), tp.getY(i)) / R; tp.setZ(i, 0.0312 - 0.028 * (1 - smooth(rr, 0.1, 0.95)) + lift); } top.computeVertexNormals();
    bag.put(top, mat, x - 0.036, 0, 0, 0, Math.PI / 2, 0);
  };
  for (let i = 0; i < st.n; i++) for (const [da, w0, w1, sk, m, inn, out, lift] of st.blades) blade((i / st.n) * Math.PI * 2 + da, w0, w1, sk, m === "dark" ? MAT.gloss : face, inn, out, lift || 0);
  bag.put(new THREE.CylinderGeometry(R * 0.17, R * 0.2, 0.03, 20), MAT.gloss, x - 0.03, 0, 0, 0, 0, -Math.PI / 2);
  bag.put(new THREE.CylinderGeometry(R * 0.11, R * 0.12, 0.012, 20), MAT.satin, x - 0.012, 0, 0, 0, 0, -Math.PI / 2);
  return bag.into(g);
}

/* ---------- textures ---------- */
export function textTexture(text, { w = 512, h = 128, bg = "#f4f4ef", fg = "#15171a", font = "700 78px Oswald, Arial Narrow, sans-serif", border = true } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } if (border) { g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18); }
  g.fillStyle = fg; g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 5, w - 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function shadowTexture() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 256; const g = c.getContext("2d"); g.filter = "blur(13px)"; g.fillStyle = "rgba(0,0,0,.95)"; g.fillRect(30, 30, 68, 196); g.fillRect(36, 36, 56, 184); return new THREE.CanvasTexture(c);
}

/* ---------- one finished car ---------- */
export function buildVehicle(id, color, real = null) {
  const K = makeKit(SPECS[id]), c = K.spec, { bag, B, G, O, L, hw, ax } = K, group = new THREE.Group(), bodyG = new THREE.Group(); group.add(bodyG);
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.35, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.62, specularIntensity: 0.7, side: THREE.DoubleSide });
  const roofMat = c.roofColor ? new THREE.MeshPhysicalMaterial({ color: c.roofColor, metalness: 0.1, roughness: c.roofRough ?? 0.25, clearcoat: c.roofRough ? 0 : 1, side: THREE.DoubleSide }) : paint;
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x07090c, roughness: 0.03, metalness: 0, clearcoat: 1, side: THREE.DoubleSide }); // seen only from outside: dark tint, inside view hides it
  const wind = glass.clone(); wind.color.set(0x0c1014);
  K.paint = paint; K.roofMat = roofMat; K.trim = std(c.cab.pillar, 0.9, 0, { envMapIntensity: 0.4, emissive: c.cab.pillar, emissiveIntensity: 0.2 });

  // lower body: one continuous skin from the grille round to the tailgate, with real wheel openings
  const cols = []; for (let a = 0; a < O.A; a += 0.034) cols.push(a); cols.push(O.A);
  for (const z of ax) for (let i = 0; i <= 26; i++) { const th = Math.PI * i / 26, cs = Math.cos(th), sgn = Math.sign(cs), dd = c.arch * sgn * Math.pow(Math.abs(cs), 2 / c.archN) * 0.9995; cols.push(O.aOfS(z + dd)); }
  for (const z of ax) for (const e of [-1, 1]) cols.push(O.aOfS(z + e * (c.arch + 0.002)));
  cols.sort((a, b) => a - b); const C = cols.filter((a, i) => !i || a - cols[i - 1] > 0.0009);
  const n1 = 24, n2 = 7;
  bag.grid(C.length - 1, n1 + n2, (u, v, i, j) => { const a = C[i], T = K.shoulder(O.at(a).s), lo = K.low(a); const y = j <= n1 ? lerp(lo, T - c.rr, j / n1) : T - c.rr + c.rr * Math.sin((j - n1) / n2 * Math.PI / 2); return B(a, y); }, paint, true);
  // bonnet with its own shut line, shelf under the windows
  bag.grid(40, 34, (u, v) => { const p = K.hood(u * 2 - 1, v); return p; }, c.hoodMat || paint);
  bag.grid(30, 1, (u, v) => { const p = K.hood(u * 2 - 1, 0.985); p.y += v ? 0.004 : -0.03; p.z += v * 0.12; return p; }, MAT.plastic); // cowl
  const up = G(0.2, 0.7).sub(G(0.2, 0.08)).setX(0).normalize(), basis = new THREE.Matrix4().makeBasis(V(1, 0, 0), up, V(1, 0, 0).cross(up)), wipers = [-1, 1].map((s) => { // blades rest at the bottom and sweep up towards the driver's side
    const at = G(0.3, 0.05), arm = new THREE.Group(), w = new THREE.Group(), b = new Bag(); arm.position.set(s * 0.28 + 0.15, at.y + 0.006, G(0.3, 0.03).z - 0.03); arm.quaternion.setFromRotationMatrix(basis); b.box(0.5, 0.009, 0.011, MAT.rubber, -0.25, 0.004, 0, { rz: -0.02 }); b.box(0.27, 0.008, 0.008, MAT.rubber, -0.13, 0.003, -0.012, { rz: -0.02 }); b.into(w); arm.add(w); bodyG.add(arm); return w; });
  bag.grid(40, 1, (u, v) => { const q = 1 + u * 2, g = G(q, 0.004), a = q <= 2 ? O.aOfS(g.z + L / 2) : O.A - Math.abs(g.x) * 1.01; if (v) return g; return K.rim(a); }, c.shelfMat || paint, true);

  // glasshouse
  const fr = c.frame ?? 0.93, pil = c.pillars, wm = { paint, roof: roofMat, gloss: MAT.gloss, plastic: MAT.plastic }, qe = 2.12;
  K.gquad(-0.945, -0.945, 0.945, 0.945, 0.02, 0.95, wind, { both: false, nu: 24 });
  K.gquad(0, 0, 0.94, 0.94, 0.94, 1, c.wsFrame ? wm[c.wsFrame] : roofMat, { wall: 0.03, nu: 12, nv: 5 });
  K.strip([[0, 0.025], [0.93, 0.025]], 0.03, "g", MAT.gloss, { d: 0.002 });
  const q0 = [K.qB(c.g0[0]), K.qT(c.g0[1])];
  K.gquad(0.94, 0.94, q0[0], q0[1], 0, 1, wm[c.aPillar || "paint"], { wall: 0.055, nu: 10 });
  let prev = q0;
  pil.forEach(([b0, t0, b1, t1, m, tf]) => {
    const p0 = [K.qB(b0), K.qT(t0)], end = b1 === undefined, p1 = end ? [qe, qe] : [K.qB(b1), K.qT(t1)];
    K.gquad(prev[0], prev[1], p0[0], p0[1], 0.015, fr, glass, { d: -0.008, nu: 6 });
    K.gquad(prev[0], prev[1], p0[0], p0[1], fr, 1, wm[tf || c.topFrame || "gloss"], { wall: 0.03, nv: 5 });
    K.gquad(p0[0], p0[1], p1[0], p1[1], 0, 1, wm[m || "gloss"], { wall: 0.05, nu: end ? 14 : 4 });
    prev = p1;
  });
  K.gquad(qe, qe, 3, 3, c.rg?.[0] ?? 0.04, c.rg?.[1] ?? 0.9, glass, { nu: 12 });
  K.gquad(qe, qe, 3, 3, c.rg?.[1] ?? 0.9, 1, roofMat, { wall: 0.03, nu: 12, nv: 5 });
  if ((c.rg?.[0] ?? 0.04) > 0.06) K.gquad(qe, qe, 3, 3, 0, c.rg[0], wm[c.rgMat || "paint"], { wall: 0.03, nu: 12, nv: 4 });
  K.strip(c.belt === "chrome" ? [[1.02, 0.012], [K.qB(c.beltEnd ?? pil.at(-1)[0]), 0.012]] : [[1.02, 0.012], [1.99, 0.012]], 0.035, "g", c.belt === "chrome" ? MAT.chrome : MAT.rubber, { d: 0.006 });
  // roof skin and headlining
  const roofAt = (u, t, dy = 0) => {
    const au = Math.abs(u), sg = Math.sign(u || 1), e = G(1 + t, 1), f = G(0, 1), r = G(3, 1); let p;
    if (t === 0) p = G(au, 1); else if (t === 1) p = G(3 - au, 1); else p = V(au * e.x, K.roofE(lerp(lerp(f.z, r.z, t), e.z, au * au) + L / 2) + c.roofCrown * (1 - au * au) * (0.75 + 0.25 * Math.sin(Math.PI * t)), lerp(lerp(f.z, r.z, t), e.z, au * au));
    p.x *= sg; p.y += dy; return p;
  };
  K.roofAt = roofAt;
  bag.grid(28, 28, (u, v) => roofAt(u * 2 - 1, v), roofMat);
  if (c.sunroof) { const [t0, t1, w] = c.sunroof; bag.grid(12, 12, (u, v) => roofAt((u * 2 - 1) * w, lerp(t0, t1, v), 0.004), MAT.gloss); }
  bag.grid(16, 16, (u, v) => { const p = roofAt((u * 2 - 1) * 0.97, 0.01 + v * 0.98, -0.045); return p; }, K.liner = std(c.cab.liner, 0.95, 0, { envMapIntensity: 0.4, emissive: c.cab.liner, emissiveIntensity: 0.3 }));

  // arches, sills, wheel wells, floor
  const A0 = (z, R) => { const y0 = Math.max(0, K.base(z) - c.tyre) / R; return Math.asin(clamp(y0, 0, 0.9)); };
  const sup = (th, R) => { const cs = Math.cos(th), sn = Math.sin(th), n = 2 / c.archN; return [Math.sign(cs) * Math.pow(Math.abs(cs), n) * R, Math.sign(sn) * Math.pow(Math.abs(sn), n) * R]; };
  for (const z of ax) {
    const rows = c.archTrim, lo = -A0(z, c.arch) * 0 - 0.06;
    if (rows) bag.grid(40, rows.length - 1, (u, v, i, j) => { const [dr, d] = rows[j], [ds, dy] = sup(lerp(lo, Math.PI - lo, u), c.arch + dr); return B(O.aOfS(z + ds), Math.max(c.tyre - 0.05, c.tyre + dy), d); }, c.archMat ? MAT[c.archMat] : MAT.plastic, true);
    bag.grid(26, 1, (u, v, i) => { const e = i === 0 ? 1 : i === 26 ? -1 : 0, [ds, dy] = e ? [e * (c.arch + 0.004), K.base(z + e * (c.arch + 0.02)) - c.tyre] : sup(Math.PI * (i - 1) / 24, c.arch + 0.004), p = B(O.aOfS(z + ds), c.tyre + dy, -0.006); if (v) p.x -= 0.34; return p; }, MAT.under, true);
    bag.grid(12, 6, (u, v) => { const ds = lerp(-1, 1, u) * c.arch; return V(hw - 0.36, lerp(K.base(z) + 0.03, K.archY(ds, c.arch + 0.004), v), z + ds - L / 2); }, MAT.under, true);
  }
  bag.box((hw - 0.36) * 2, 0.14, L - 0.5, MAT.under, 0, c.under[1] + 0.03, 0);
  bag.box(hw * 2 - 0.16, 0.1, c.wb - c.arch * 2 - 0.02, MAT.under, 0, c.under[1] + 0.04, (ax[0] + ax[1]) / 2 - L / 2);
  if (c.sill) { const [h, d, m] = c.sill, a0 = ax[0] + c.arch, a1 = ax[1] - c.arch; bag.grid(30, 4, (u, v, i, j) => { const y0 = K.base(1.5) - 0.012, y = y0 + [0, 0.02, h - 0.015, h, h][j]; return B(O.aOfS(lerp(a0 - 0.004, a1 + 0.004, u)), y, [-0.03, d, d, d - 0.006, -0.004][j]); }, MAT[m || "plastic"], true); }

  // black lower cladding, bonnet shut line, side step
  for (const [poly, m = "plastic", d = 0.014] of c.clad || []) K.patch(round(poly, 0.03), "s", MAT[m], { d, depth: 0.03 });
  { const k = c.hoodCut ?? 0.9, p = []; for (let i = 0; i <= 14; i++) { const s = lerp(c.front.bow + 0.16, c.cowl + 0.02, i / 14); p.push([K.rim(O.aOfS(Math.max(s, c.front.bow + 0.06))).x * k, s]); } K.strip(p, 0.008, "h", MAT.gap, { d: 0.007 }); }
  if (c.step) { const [y, out, len, m] = c.step, z = (ax[0] + ax[1]) / 2 - L / 2; bag.box(0.17, 0.045, len, MAT.plastic, hw - 0.09 + out, y, z, { r: 0.018, both: true }); bag.box(0.05, 0.012, len - 0.12, MAT[m], hw - 0.05 + out, y + 0.024, z, { r: 0.005, both: true }); }

  // doors: shut lines and handles
  for (const l of c.lines || []) K.strip(l, 0.007, "s", MAT.gap, { d: 0.0015 });
  for (const [s, y, m = "paint", len = 0.17] of c.handles || []) { const p = B(O.aOfS(s), y, 0.022); bag.box(0.022, 0.028, len, m === "paint" ? paint : MAT[m], p.x, p.y, p.z, { r: 0.01, both: true }); K.patch(circle(s, y - 0.004, 0.045, 18, 0.5), "s", MAT.gap, { d: 0.001, depth: 0 }); }
  // mirrors
  { const [mw, mh, ml] = c.mirror || [0.2, 0.15, 0.11], p = G(1.03, 0.1, 0.0), z = c.mirrorS ? c.mirrorS - L / 2 : p.z + 0.1, y = c.mirrorY || K.shoulder(z + L / 2) + 0.07, x = B(O.aOfS(z + L / 2), 0.9).x + 0.07; K.mirrorAt = [x, y, z];
    bag.box(mw, mh, ml, c.mirrorMat ? MAT[c.mirrorMat] : roofMat, x, y, z, { r: 0.045, both: true, shape: (a, b, d) => [a, b * (1 - 0.16 * (a / mw + 0.5)), d + 0.05 * (a / mw)] }); bag.box(mw * 0.8, mh * 0.3, ml * 0.8, MAT.plastic, x - 0.03, y - mh * 0.45, z, { r: 0.02, both: true });
    bag.box(0.12, 0.035, 0.05, MAT.plastic, x - mw * 0.62, y - mh * 0.4, z, { both: true }); K.mirror = [mw, mh, ml]; }
  if (c.rails) { const [t0, t1, m, h = 0.045] = c.rails; for (let i = 0; i < 1; i++) bag.grid(24, 6, (u, v) => { const t = lerp(t0, t1, u), p = roofAt(0.9, t), e = Math.min(1, Math.min(u, 1 - u) * 12), an = v * Math.PI * 2; return V(p.x + Math.cos(an) * 0.016, p.y + h * e + Math.sin(an) * 0.013, p.z); }, MAT[m], true); }
  if (c.fin !== false) { const p = roofAt(0, 0.93); bag.box(0.05, 0.07, 0.17, c.roofColor ? MAT.gloss : paint, p.x, p.y + 0.02, p.z, { r: 0.02, shape: (x, y, z) => [x * (1 - 0.7 * (y / 0.07 + 0.5)), y, z + (y / 0.07 + 0.5) * 0.045] }); }
  c.face(K, MAT); c.back(K, MAT); if (c.extra) c.extra(K, MAT);

  // name plate like a showroom car
  const plateTex = textTexture(c.plate), plate = (z, y, ry, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.105), new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.5 })); m.position.set(0, y, z); m.rotation.set(rx, ry, 0, "YXZ"); bodyG.add(m); };
  { const f = B(0, c.plateY[0], c.plateOut?.[0] ?? 0.03), r = B(O.A, c.plateY[1], c.plateOut?.[1] ?? 0.02); plate(f.z, f.y, Math.PI, 0); plate(r.z, r.y, 0, 0); }

  bag.into(bodyG);
  bodyG.traverse((m) => { if (m.material === glass || m.material === wind) m.renderOrder = 3; });
  const wheels = [], wg = makeWheel(c);
  for (const sx of [-1, 1]) ax.forEach((z, i) => { const st = new THREE.Group(), w = wg.clone(); st.position.set(sx * (hw - (c.track ?? 0.135)), c.tyre, z - L / 2); if (sx < 0) st.rotation.y = Math.PI; st.add(w); group.add(st); wheels.push({ st, w, sx, front: i === 0, base: st.rotation.y }); });
  if (c.spare) { const [y, out] = c.spare, w = wg.clone(), p = B(O.A, y, out); w.rotation.y = -Math.PI / 2; w.position.set(0, y, p.z); bodyG.add(w); }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(c.W * 1.75, L * 1.24), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.024; group.add(shadow);

  const car = { id, group, bodyG, paint, glass, wind, wheels, wipers, spec: c, K, cabin: null, front: -L / 2, top: roofAt(0, 0.4).y,
    furnish() { if (!car.cabin) { car.cabin = buildCabin(K); bodyG.add(car.cabin.group); car.look(false); } return car; } };
  car.look = (inn) => { if (car.cabin) car.cabin.group.visible = inn; }; // the cabin is only drawn while someone sits in it // the inside is added one step later, so the page never freezes for long
  if (real) dress(car, real, MAT, { roofMat, wheel: wg, plate: plateTex, mirrors(out, mm) { // the artist left the door mirrors out
    const b = new Bag(), x = 0.99, y = 1.2, z = -0.42; b.box(0.2, 0.17, 0.1, mm.dark, x, y, z, { r: 0.04, both: true }); b.box(0.13, 0.035, 0.05, mm.plastic, x - 0.13, y - 0.07, z, { both: true }); b.into(out); } });
  return car;
}
