// The inside of each car, right-hand drive. Every layout here (screens, vents, knobs, colours, meters)
// was drawn while looking at real press and road-test photos of that model. Parts that could not be
// seen in a photo are left plain instead of being made up. Maker logos are left out on purpose.
import * as THREE from "three";
import { Bag, MAT, rect, circle, round } from "./cars.js";
import { makeScreens } from "./screens.js";
const { lerp, clamp } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let grain; // fine leather grain, shared
function leatherBump() {
  if (grain) return grain; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), d = g.createImageData(128, 128);
  for (let i = 0; i < d.data.length; i += 4) { const v = 150 + Math.random() * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
  grain = new THREE.CanvasTexture(c); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(6, 6); return grain;
}
const DS = THREE.DoubleSide;
const soft = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, side: DS, bumpMap: leatherBump(), bumpScale: 0.4, envMapIntensity: 0.6 });
const hard = (color, roughness, metalness, envMapIntensity) => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: DS, envMapIntensity });
const lit = (color) => new THREE.MeshBasicMaterial({ color, side: DS });

/* shared small-part materials, made once */
let P0; const parts = () => (P0 ||= {
  gloss: hard(0x0a0b0d, 0.16, 0.1, 0.4), blk: soft(0x17181a, 0.75), btn: hard(0x1f2125, 0.5, 0.1, 0.5), dark: hard(0x060607, 1, 0, 0.05), silver: hard(0xb9bdc2, 0.32, 0.9, 0.9), satin: hard(0x85898f, 0.45, 0.8, 0.8), slat: hard(0x101114, 0.6, 0, 0.5),
  carpet: hard(0x121214, 1, 0, 0.1), red: lit(0xd23b33), blue: lit(0x3d83e6), mark: lit(0xb8bcc2), amber: lit(0xff9a2e), hazard: lit(0xc8281f), stripe: hard(0x241f1c, 0.25, 0.1, 0.5), stitch: hard(0xb9b4a8, 1, 0, 0.4), metal: hard(0x6c7076, 0.42, 0.75, 0.8), buckle: hard(0xb3261e, 0.6, 0, 0.4),
});

/* profile of the dashboard from the windscreen edge down to the knees: [forward, height, surface] */
const knees = (d, y) => [[d - 0.03, y - 0.09], [d - 0.1, y - 0.16], [d - 0.22, y - 0.22]];
const PROFILE = {
  scorpio: [["top", [-0.03, 0.006], [-0.006, 0], [0.004, -0.02]], ["up", [0.004, -0.02], [0.018, -0.034], [0.03, -0.1], [0.026, -0.19]], ["blk", [0.026, -0.19], [0.032, -0.2], [0.028, -0.215]], ["low", [0.028, -0.215], [0.02, -0.26], [0.0, -0.36], ...knees(0, -0.36)]],
  xuv700: [["top", [-0.03, 0.006], [-0.006, 0], [0.01, -0.03], [0.014, -0.075]], ["up", [0.014, -0.075], [0.026, -0.085], [0.032, -0.13], [0.03, -0.185]], ["trim", [0.03, -0.185], [0.04, -0.194], [0.042, -0.212], [0.03, -0.226]], ["low", [0.03, -0.226], [0.02, -0.27], [0, -0.36], ...knees(0, -0.36)]],
  xuv3xo: [["top", [-0.03, 0.006], [-0.006, 0], [0.02, -0.04], [0.034, -0.11], [0.024, -0.185]], ["gloss", [0.024, -0.185], [0.034, -0.193], [0.03, -0.215]], ["low", [0.03, -0.215], [0.046, -0.235], [0.044, -0.3], [0.012, -0.38], ...knees(0.012, -0.38)]],
  roxx: [["top", [-0.03, 0.006], [-0.006, 0], [0.018, -0.02], [0.034, -0.06], [0.034, -0.1], [0.026, -0.18]], ["blk", [0.026, -0.18], [0.02, -0.195]], ["low", [0.02, -0.195], [0.04, -0.21], [0.04, -0.3], [0.012, -0.375], ...knees(0.012, -0.375)]],
  neo: [["top", [-0.03, 0.01], [-0.006, 0.004], [0.004, -0.02], [0.006, -0.032]], ["up", [0.006, -0.032], [0.022, -0.045], [0.034, -0.09], [0.028, -0.175]], ["low", [0.028, -0.175], [0.048, -0.19], [0.056, -0.215], [0.044, -0.3], [0.01, -0.38], ...knees(0.01, -0.38)]],
  classic: [["top", [-0.03, 0.006], [-0.006, 0], [0.0, -0.016]], ["up", [0.0, -0.016], [0.016, -0.026], [0.034, -0.08], [0.034, -0.175]], ["gloss", [0.034, -0.175], [0.042, -0.18], [0.042, -0.192], [0.034, -0.197]], ["low", [0.034, -0.197], [0.04, -0.21], [0.036, -0.28], [0.004, -0.37], ...knees(0.004, -0.37)]],
  xev9e: [["top", [-0.03, 0.002], [-0.02, -0.02], [-0.01, -0.125]], ["up", [-0.01, -0.125], [0.022, -0.135], [0.036, -0.165], [0.036, -0.2], [0.02, -0.232]], ["low", [0.02, -0.232], [0.012, -0.27], [-0.01, -0.36], ...knees(-0.01, -0.36)]],
  be6: [["top", [-0.16, 0.004], [-0.12, 0.002]], ["up", [-0.12, 0.002], [-0.04, -0.012], [0.02, -0.04], [0.036, -0.062]], ["dark", [0.036, -0.062], [0.012, -0.066], [0.012, -0.094], [0.034, -0.098]], ["up", [0.034, -0.098], [0.046, -0.108], [0.04, -0.128], [0.01, -0.138]], ["low", [0.01, -0.138], [-0.06, -0.17], [-0.12, -0.3], [-0.2, -0.46]]],
};
PROFILE.thar = PROFILE.roxx;

export function buildCabin(K) {
  const c = K.spec, C = c.cab, id = C.style, half = K.L / 2, bag = new Bag(), group = new THREE.Group(), Q = parts();
  const m = { ...Q, top: soft(C.top, 0.9), up: soft(C.up, 0.72), low: soft(C.low, 0.85), seat: soft(C.seat, 0.6), pad: soft(C.pad, 0.62), trim: Q.silver, d0: soft(C.door[0], 0.85), d1: soft(C.door[1], 0.75), d2: soft(C.door[2], 0.85) };
  const eyeS = C.eye ?? c.pillars[0][0] - 0.22, yD = K.shoulder(c.cowl + 0.2) + (C.dy || 0), eyeY = Math.min(K.roofE(eyeS) + c.roofCrown - 0.27, yD + 0.375), dx = 0.365, E = V(dx, eyeY, eyeS - half);
  const zF = E.z - 0.78, wI = K.B(K.O.aOfS(eyeS - 0.72), yD - 0.1).x - 0.085, cushY = eyeY - 0.7, conY = Math.min(cushY + 0.03, yD - 0.41);
  const at = (x) => 0.05 * (Math.abs(x) / wI) ** 3; // the dash wraps slightly towards the doors

  for (const k of ["top", "up", "low", "seat", "pad", "d0", "d1", "d2"]) m[k].emissive = m[k].color.clone(), m[k].emissiveIntensity = 0.12; // soft bounce light

  /* ---------- dashboard body ---------- */
  const XE = wI + 0.07, sweep = (pts, mat, x0 = -XE, x1 = XE, n = 48) => bag.grid(n, pts.length - 1, (u, v, i, j) => { const x = lerp(x0, x1, u), p = typeof pts[j] === "function" ? pts[j](x) : pts[j]; return V(x, yD + p[1], zF + p[0] + at(x)); }, mat);
  const gB = (x) => { const q = clamp(Math.abs(x) / (c.gw[0] / 2), 0, 0.98), p = K.G(q, 0.012); return [p.z + 0.03 + 0.05 * q ** 6 - zF - at(x), p.y - yD - 0.012 * q ** 6]; };
  const prof = PROFILE[id], first = prof[0][1];
  sweep([(x) => gB(x), (x) => { const g = gB(x); return [lerp(g[0], first[0], 0.45), Math.max(first[1], lerp(g[1], first[1], 0.75))]; }, first], m.top, -c.gw[0] * 0.455, c.gw[0] * 0.455);
  prof.forEach(([mat, ...pts]) => sweep(pts, m[mat]));
  { const l = prof.at(-1).at(-1); sweep([l, [l[0] - 0.06, l[1] - 0.12], [l[0] - 0.08, -1.1]], m.carpet); }
  bag.grid(30, 2, (u, v) => K.G(u * 1.89 - 0.945, 0.004 + v * 0.07, -0.005), Q.dark); // the black band at the foot of every windscreen
  const all = prof.flatMap(([, ...p]) => p), dashD = (y) => { for (let i = 0; i < all.length - 1; i++) if (y <= all[i][1] && y >= all[i + 1][1]) return lerp(all[i][0], all[i + 1][0], (all[i][1] - y) / (all[i][1] - all[i + 1][1] || 1)); return 0.02; };

  /* a flat working plane somewhere on the dash: x right, y up (0 = dash top line), n = towards the people */
  const plane = (x0, y0, d, tilt = 0, ry = 0) => {
    const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-tilt, ry, 0, "YXZ")).setPosition(x0, yD + y0, zF + d + at(x0)), T = new THREE.Matrix4(), R = new THREE.Euler();
    const put = (g, mat, x, y, n, rx = 0, rz = 0) => { g.applyMatrix4(T.makeRotationFromEuler(R.set(rx, 0, rz)).setPosition(x, y, n)); g.applyMatrix4(M); bag.add(g, mat); };
    const shape = (poly) => { const s = new THREE.Shape(); poly.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); return s; };
    const F = {
      M, put,
      plate(poly, n, mat, { r = 0.008, depth = 0.02, bevel = 0.0018, hole } = {}) { const s = shape(round(poly, r)); if (hole) s.holes.push(new THREE.Path(round(hole, r).map((p) => new THREE.Vector2(...p)))); put(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 }), mat, 0, 0, n - depth); },
      tube(poly, w, h, n, mat, { r = 0.02, open = false } = {}) {
        const q = open ? poly : round(poly, r, 6), L = q.length, N = q.map((p, i) => { const a = open ? q[Math.max(0, i - 1)] : q[(i + L - 1) % L], b = open ? q[Math.min(L - 1, i + 1)] : q[(i + 1) % L], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
        bag.grid(open ? L - 1 : L, 8, (u, v, i, j) => { const k = i % L, a = j / 8 * Math.PI * 2; return V(q[k][0] + N[k][0] * Math.cos(a) * w / 2, q[k][1] + N[k][1] * Math.cos(a) * w / 2, n + Math.sin(a) * h).applyMatrix4(M); }, mat);
      },
      box(w, h, l, mat, x, y, n, o = {}) { const b = new Bag(); b.box(w, h, l, mat, x, y, n, o); for (const g of b.m.get(mat)) { g.applyMatrix4(M); bag.add(g, mat); } },
      knob(x, y, r, n, { ring = Q.silver, tint, h = 0.022 } = {}) { put(new THREE.CylinderGeometry(r * 0.93, r, h, 28), Q.btn, x, y, n + h / 2, Math.PI / 2); put(new THREE.TorusGeometry(r * 0.96, r * 0.1 + 0.0008, 8, 32), ring, x, y, n + h); put(new THREE.CircleGeometry(r * 0.82, 24), Q.gloss, x, y, n + h + 0.001); if (tint) for (const [a, col] of [[0.3, Q.red], [Math.PI - 0.9, Q.blue]]) put(new THREE.RingGeometry(r * 0.55, r * 0.68, 12, 1, a, 0.7), col, x, y, n + h + 0.0016); else F.box(0.0016, r * 0.5, 0.001, Q.mark, x, y + r * 0.45, n + h + 0.0014); },
      keys(xs, y, w, h, n, { mat = Q.btn, mark = Q.mark, mk = 0.3 } = {}) { xs.forEach((x) => { F.box(w, h, 0.007, mat, x, y, n + 0.002, { r: 0.0022 }); if (mark) F.box(w * mk, 0.0014, 0.0008, mark, x, y, n + 0.0062); }); },
      vent(x, y, w, h, n, { slats = 4, vert = false, frame = Q.silver, fw = 0.006, r = 0.008, shapeP, tab = Q.silver } = {}) { // air vent with real depth
        const poly = shapeP || rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2); F.plate(poly, n - 0.004, Q.dark, { r, depth: 0.01, bevel: 0 }); if (frame) F.tube(poly, fw, 0.004, n + 0.002, frame, { r });
        for (let i = 0; i < slats; i++) { const k = (i + 0.5) / slats - 0.5; vert ? F.box(0.0026, h * 0.94, 0.014, Q.slat, x + k * w, y, n + 0.002) : F.box(w * 0.94, 0.0026, 0.014, Q.slat, x, y + k * h, n + 0.002, { rx: 0.35 }); } if (tab) vert ? F.box(0.007, h * 0.24, 0.006, tab, x, y, n + 0.01, { r: 0.002 }) : F.box(w * 0.28, 0.006, 0.006, tab, x, y, n + 0.01, { r: 0.002 });
      },
      round(x, y, r, n, frame = Q.gloss) { put(new THREE.TorusGeometry(r, 0.0085, 10, 40), frame, x, y, n + 0.004); put(new THREE.TorusGeometry(r + 0.0065, 0.0022, 6, 44), Q.silver, x, y, n + 0.0085); put(new THREE.CircleGeometry(r, 32), Q.dark, x, y, n - 0.012); for (let i = -2; i <= 2; i++) { const yy = i * r / 3.1; F.box(Math.sqrt(r * r - yy * yy) * 1.92, 0.003, 0.014, Q.slat, x, y + yy, n, { rx: 0.35 }); } F.box(0.006, r * 1.9, 0.01, Q.slat, x, y, n + 0.002); put(new THREE.CylinderGeometry(0.008, 0.01, 0.014, 16), Q.silver, x, y, n + 0.008, Math.PI / 2); },
      screen(S, x, y, w, h, n) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: S.tx, toneMapped: false })); p.applyMatrix4(new THREE.Matrix4().makeTranslation(x, y, n)); p.applyMatrix4(M); group.add(p); return p; },
    };
    return F;
  };
  const row = (n, w) => Array.from({ length: n }, (_, i) => (n === 1 ? 0 : (i / (n - 1) - 0.5) * w));
  const mirrorX = (pts) => [...pts, ...pts.slice().reverse().map(([x, y, r]) => [-x, y, r])]; // right half, top to bottom, then mirrored
  const endVents = (w, h, y, o = {}) => { for (const s of [-1, 1]) { const x = s * (wI - w / 2 - 0.035); plane(x, y, dashD(y) + 0.004, 0.05, -s * 0.16).vent(0, 0, w, h, 0, o); } };
  const S = makeScreens(id);

  /* ---------- each dashboard, laid out from its photo ---------- */
  let clusterY = -0.034, hoodMat = m.top, hood = true;
  const LAY = {
    scorpio() { // silver hourglass frame, tall slatted vents either side of the screen, three control rows
      const F = plane(0, 0, 0.05, 0.13), o = mirrorX([[0.185, -0.018, 0.06], [0.198, -0.12, 0.05], [0.176, -0.19, 0.05], [0.138, -0.25, 0.05], [0.13, -0.43, 0.01]]);
      F.plate(o, 0, Q.gloss, { r: 0.05, depth: 0.05 }); F.tube(o, 0.017, 0.009, 0.004, Q.silver, { r: 0.05 }); F.tube(mirrorX([[0.172, -0.031, 0.05], [0.184, -0.12, 0.05], [0.164, -0.184, 0.04], [0.126, -0.245, 0.04], [0.119, -0.43, 0.01]]), 0.004, 0.004, 0.005, Q.satin, { r: 0.04 });
      for (const s of [-1, 1]) F.vent(s * 0.145, -0.112, 0.044, 0.135, 0.003, { slats: 5, vert: true, frame: Q.gloss, r: 0.014 });
      F.plate(rect(-0.115, -0.182, 0.115, -0.036), 0.007, Q.gloss, { r: 0.004, depth: 0.008 }); F.screen(S.info, 0, -0.106, 0.19, 0.119, 0.0095);
      for (const s of [-1, 1]) F.knob(s * 0.102, -0.202, 0.0115, 0.004); F.keys(row(7, 0.156), -0.202, 0.021, 0.012, 0.002);
      for (const s of [-1, 1]) F.knob(s * 0.094, -0.25, 0.021, 0.004, { tint: true }); for (const y of [-0.24, -0.26]) F.keys(row(5, 0.112), y, 0.024, 0.014, 0.002);
      F.keys(row(6, 0.19), -0.305, 0.03, 0.021, 0.003, { mark: null }); F.box(0.008, 0.007, 0.001, Q.hazard, -0.019, -0.305, 0.0095); F.plate(rect(-0.1, -0.352, 0.1, -0.328), 0.001, Q.dark, { r: 0.004, depth: 0.004 }); F.keys([0.02, 0.066], -0.34, 0.02, 0.01, 0.002, { mark: Q.blue }); F.plate(rect(-0.108, -0.42, 0.108, -0.362), 0.002, Q.dark, { r: 0.008, depth: 0.004 });
      endVents(0.062, 0.115, -0.108, { slats: 5, vert: true, fw: 0.01, r: 0.012 }); plane(-wI + 0.17, -0.165, dashD(-0.165) + 0.003).box(0.055, 0.008, 0.004, Q.silver, 0, 0, 0, { r: 0.002 }); plane(-0.02, 0.012, -0.12, 1.45).plate(rect(-0.13, -0.05, 0.13, 0.05), 0.004, m.top, { r: 0.03 });
    },
    xuv700() { // one glass panel from the middle to behind the wheel, cream band, silver strip, twin-knob climate
      const F = plane(0, 0, 0.052, 0.1); F.plate(rect(-0.17, -0.158, 0.565, 0.012), 0, Q.gloss, { r: 0.014, depth: 0.02 }); F.box(0.62, 0.02, 0.09, m.top, 0.2, 0.012, -0.05, { r: 0.008 });
      F.screen(S.info, 0.005, -0.073, 0.245, 0.102, 0.003); F.screen(S.dash, 0.385, -0.073, 0.245, 0.102, 0.003); hood = false; clusterY = -0.073;
      const v = plane(0, 0, 0.058, 0.12), o = mirrorX([[0.158, -0.186], [0.166, -0.2], [0.14, -0.243]]); v.plate(o, 0, Q.gloss, { r: 0.01 }); v.tube(o, 0.007, 0.005, 0.003, Q.silver, { r: 0.01 }); for (const s of [-1, 1]) v.vent(s * 0.073, -0.214, 0.126, 0.04, 0.002, { slats: 3, frame: null, r: 0.004 });
      const b = plane(0.235, -0.205, 0.062); b.knob(0, 0, 0.017, 0); // start button beside the vents
      const k = plane(0, 0, 0.052, 0.16), t = mirrorX([[0.13, -0.258], [0.112, -0.345]]); k.plate(t, 0, Q.gloss, { r: 0.008, depth: 0.05 }); for (const s of [-1, 1]) k.knob(s * 0.088, -0.283, 0.019, 0.002, { tint: true }); for (const y of [-0.276, -0.292]) k.keys(row(4, 0.092), y, 0.026, 0.012, 0.001); k.keys(row(7, 0.17), -0.326, 0.022, 0.013, 0.001); k.plate(mirrorX([[0.108, -0.36], [0.102, -0.43]]), -0.02, Q.dark, { r: 0.006, depth: 0.004 });
      for (const s of [-1, 1]) k.plate([[s * 0.13, -0.25], [s * 0.15, -0.25], [s * 0.128, -0.45], [s * 0.106, -0.45]], 0.004, m.low, { r: 0.004, depth: 0.05 });
      endVents(0.1, 0.062, -0.128, { slats: 4, fw: 0.008, r: 0.012 });
    },
    xuv3xo() { // free-standing screen, one silver-lined vent bar under it, tapering gloss stack
      const F = plane(0, 0, 0.062, 0.12); F.plate(rect(-0.142, -0.142, 0.142, 0.036), 0, Q.gloss, { r: 0.01, depth: 0.018 }); F.screen(S.info, 0, -0.04, 0.244, 0.102, 0.0025); F.box(0.2, 0.09, 0.07, m.top, 0, -0.07, -0.05, { r: 0.02 }); F.knob(0, -0.12, 0.012, 0); F.keys([-0.075, -0.053, -0.031, 0.031, 0.053, 0.075], -0.12, 0.019, 0.007, 0.0, {});
      const v = plane(0, 0, 0.066, 0.16), o = mirrorX([[0.142, -0.152], [0.136, -0.186], [0.108, -0.208]]); v.plate(o, 0, Q.gloss, { r: 0.008 }); v.tube(o, 0.006, 0.005, 0.003, Q.silver, { r: 0.008 }); for (const s of [-1, 1]) v.vent(s * 0.066, -0.178, 0.116, 0.042, 0.002, { slats: 3, frame: null });
      const g = plane(0, 0, 0.056, 0.14); g.plate(mirrorX([[0.138, -0.205], [0.118, -0.29], [0.104, -0.37], [0.1, -0.44]]), 0, Q.gloss, { r: 0.01, depth: 0.06 }); g.keys(row(4, 0.12), -0.232, 0.034, 0.015, 0.001); g.box(0.008, 0.007, 0.001, Q.hazard, 0, -0.232, 0.008);
      g.plate(rect(-0.09, -0.292, 0.09, -0.252), 0.004, Q.gloss, { r: 0.018, depth: 0.006 }); g.tube(rect(-0.09, -0.292, 0.09, -0.252), 0.003, 0.002, 0.005, Q.satin, { r: 0.018 }); for (const s of [-1, 1]) g.knob(s * 0.074, -0.272, 0.02, 0.004); g.box(0.085, 0.022, 0.002, Q.dark, 0, -0.272, 0.006); g.keys([-0.02, 0.02], -0.272, 0.016, 0.004, 0.003, { mat: Q.mark, mark: null });
      for (const y of [-0.312, -0.332]) g.keys(row(4, 0.12), y, 0.036, 0.016, 0.001); g.tube(mirrorX([[0.098, -0.348], [0.098, -0.35]]).slice(0, 4), 0.003, 0.002, 0.003, Q.satin, { r: 0.001 }); g.plate(rect(-0.03, -0.405, 0.03, -0.38), 0.002, Q.dark, { r: 0.006, depth: 0.003 }); g.keys([-0.013, 0.013], -0.392, 0.014, 0.007, 0.001, { mark: Q.blue });
      endVents(0.092, 0.078, -0.118, { slats: 4, fw: 0.008, r: 0.012 });
    },
    roxx(all = false) { // screen on a stitched pad, two round vents under it, metal struts down to the console
      const F = plane(0, 0, 0.05, 0.08); F.plate(rect(-0.15, -0.152, 0.15, 0.022), 0.012, Q.gloss, { r: 0.012, depth: 0.05 }); F.screen(S.info, 0, -0.054, 0.246, 0.103, 0.0145); F.knob(0, -0.129, 0.012, 0.011); F.keys([-0.09, -0.064, -0.038, 0.038, 0.064, 0.09], -0.129, 0.022, 0.007, 0.01);
      for (const s of [-1, 1]) { F.plate(rect(s * 0.158, -0.16, s * 0.198, 0.012), 0.004, m.top, { r: 0.012, depth: 0.07 }); F.box(0.0014, 0.15, 0.002, all ? Q.satin : Q.stitch, s * 0.19, -0.074, 0.006); }
      const v = plane(0, 0, 0.05, 0.1); v.plate(mirrorX([[0.16, -0.155], [0.158, -0.255], [0.124, -0.262]]), 0.0, m.top, { r: 0.02, depth: 0.05 }); for (const s of [-1, 1]) v.round(s * 0.087, -0.206, 0.041, 0.004);
      const k = plane(0, 0, 0.045, 0.14); k.plate(rect(-0.118, -0.46, 0.118, -0.25), 0, m.blk, { r: 0.006, depth: 0.05 }); for (const s of [-1, 1]) k.plate([[s * 0.119, -0.25], [s * 0.15, -0.25], [s * 0.141, -0.47], [s * 0.119, -0.47]], 0.016, all ? Q.satin : Q.metal, { r: 0.005, depth: 0.06 });
      k.plate(rect(-0.1, -0.304, 0.1, -0.264), 0.004, Q.gloss, { r: 0.006, depth: 0.005 }); for (const s of [-1, 1]) k.knob(s * 0.078, -0.284, 0.017, 0.004, { tint: true }); for (const y of [-0.276, -0.292]) k.keys(row(5, 0.092), y, 0.02, 0.012, 0.003);
      k.keys(row(7, 0.186), -0.328, 0.022, 0.022, 0.004, { mark: null }); k.box(0.008, 0.007, 0.001, Q.hazard, 0, -0.328, 0.0105); k.plate(rect(-0.05, -0.363, 0.05, -0.345), 0.002, Q.gloss, { r: 0.005, depth: 0.003 }); k.keys([-0.022, 0.022], -0.354, 0.016, 0.009, 0.001, { mark: Q.blue }); k.plate(rect(-0.105, -0.45, 0.105, -0.372), 0.002, Q.dark, { r: 0.006, depth: 0.003 });
      for (const s of [-1, 1]) plane(s * (wI - 0.085), -0.085, dashD(-0.085) + 0.012, 0.05, -s * 0.16).round(0, 0, 0.041, 0);
      const x0 = -wI + 0.17, sh = plane(0, 0, 0.034, 0); sh.plate([[x0, -0.045], [-0.215, -0.045], [-0.225, -0.15], [x0 + 0.01, -0.15]], 0.006, m.blk, { r: 0.02, depth: 0.004 }); sh.plate([[x0 + 0.012, -0.09], [-0.232, -0.09], [-0.238, -0.142], [x0 + 0.02, -0.142]], 0.0075, Q.dark, { r: 0.012, depth: 0.003 }); sh.box(-x0 - 0.26, 0.026, 0.05, m.blk, (x0 - 0.235) / 2, -0.15, 0.022, { r: 0.011 }); // passenger shelf with its grab edge
      plane(-wI + 0.2, -0.228, dashD(-0.228) + 0.003).box(0.092, 0.036, 0.003, Q.satin, 0, 0, 0, { r: 0.004 }); // small metal plate
    },
    thar() { LAY.roxx(true); },
    neo() { // rounded silver shield with vents, screen and keys inside, three round knobs below
      const F = plane(0, 0, 0.052, 0.13), o = mirrorX([[0.128, 0.004, 0.05], [0.182, -0.075, 0.06], [0.15, -0.2, 0.05], [0.118, -0.236, 0.04]]); F.plate(mirrorX([[0.165, 0.01, 0.05], [0.212, -0.075, 0.08], [0.172, -0.24, 0.05], [0.13, -0.345, 0.05]]), -0.006, m.blk, { r: 0.05, depth: 0.05 });
      F.plate(o, 0, Q.gloss, { r: 0.05, depth: 0.03 }); F.tube(o, 0.013, 0.007, 0.002, Q.satin, { r: 0.05 }); F.plate(mirrorX([[0.118, -0.006, 0.02], [0.148, -0.052, 0.02]]), 0.004, Q.satin, { r: 0.014, depth: 0.006 }); for (const s of [-1, 1]) F.vent(s * 0.055, -0.029, 0.094, 0.04, 0.006, { slats: 4, frame: null });
      F.plate(rect(-0.137, -0.176, 0.137, -0.064), 0.004, Q.gloss, { r: 0.01, depth: 0.004 }); F.screen(S.info, 0, -0.12, 0.166, 0.098, 0.0062); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) F.keys([s * 0.111], -0.077 - i * 0.017, 0.032, 0.013, 0.004); F.knob(s * 0.111, -0.157, 0.012, 0.005); }
      F.plate(rect(-0.1, -0.215, 0.1, -0.188), 0.003, Q.dark, { r: 0.006, depth: 0.003 }); F.keys([0], -0.202, 0.026, 0.016, 0.002, { mark: Q.hazard });
      F.knob(-0.082, -0.283, 0.021, -0.004); F.knob(0, -0.279, 0.017, -0.004); F.knob(0.082, -0.283, 0.023, -0.004, { tint: true }); F.keys([-0.028, 0, 0.028], -0.312, 0.024, 0.011, -0.006);
      endVents(0.066, 0.092, -0.1, { slats: 5, fw: 0.012, r: 0.016, frame: Q.satin });
    },
    classic() { // vents up in the beige pad, dark wood-look hexagon below with screen and twin knobs
      const h = plane(0, 0, 0.0, 0.05); h.box(0.32, 0.05, 0.16, m.top, 0, 0.004, -0.09, { r: 0.022 }); const F = plane(0, 0, 0.052, 0.12); F.plate(rect(-0.155, -0.12, 0.155, -0.012), 0, m.up, { r: 0.022, depth: 0.05 }); for (const s of [-1, 1]) F.vent(s * 0.078, -0.062, 0.09, 0.056, 0.003, { slats: 4, fw: 0.007, r: 0.006 }); F.keys([0], -0.05, 0.024, 0.026, 0.002, {});
      const o = mirrorX([[0.142, -0.122, 0.006], [0.162, -0.18, 0.01], [0.126, -0.312, 0.01], [0.112, -0.37, 0.01]]); F.plate(o, 0.002, Q.stripe, { r: 0.01, depth: 0.05 }); F.plate(mirrorX([[0.116, -0.126], [0.122, -0.18], [0.112, -0.252]]), 0.006, Q.gloss, { r: 0.006, depth: 0.004 }); F.screen(S.info, 0, -0.184, 0.2, 0.112, 0.0085); F.box(0.19, 0.003, 0.003, Q.silver, 0, -0.2465, 0.008);
      F.plate(mirrorX([[0.11, -0.258], [0.1, -0.302]]), 0.006, Q.gloss, { r: 0.006, depth: 0.004 }); for (const s of [-1, 1]) F.knob(s * 0.078, -0.279, 0.02, 0.006, { tint: s < 0 }); F.box(0.075, 0.012, 0.002, Q.dark, 0, -0.273, 0.008); F.keys([-0.02, 0.005], -0.273, 0.012, 0.004, 0.005, { mat: Q.blue, mark: null }); F.keys(row(4, 0.066), -0.293, 0.016, 0.008, 0.005); F.box(0.012, 0.01, 0.002, Q.hazard, 0, -0.33, 0.004);
      endVents(0.094, 0.052, -0.05, { slats: 4, fw: 0.007, r: 0.008 }); plane(-wI + 0.12, -0.15, dashD(-0.15) + 0.004).box(0.1, 0.022, 0.005, Q.silver, 0, 0, 0, { r: 0.004 }); hoodMat = m.up; // cream surround round the meters
    },
    be6() { // floating twin screen, slim full-width vent, strut that wraps the driver
      const F = plane(0, 0, 0.0, 0.14); F.plate(rect(-0.15, -0.055, 0.575, 0.1), 0, Q.gloss, { r: 0.016, depth: 0.018 }); F.screen(S.info, 0.03, 0.022, 0.285, 0.119, 0.003); F.screen(S.dash, 0.385, 0.022, 0.285, 0.119, 0.003); F.box(0.3, 0.05, 0.12, m.top, 0.02, 0.05, -0.08, { r: 0.02 }); hood = false; clusterY = 0.022;
      for (const [a, b] of [[-wI + 0.08, -0.14], [0.0, wI - 0.06]]) { const n = Math.round((b - a) / 0.022); for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n); plane(x, -0.08, 0.018).box(0.0022, 0.024, 0.012, Q.slat, 0, 0, 0); } }
      for (const x of [-0.42]) plane(x, -0.079, 0.03).box(0.03, 0.007, 0.012, Q.satin, 0, 0, 0, { r: 0.002 });
      const pts = [V(0.03, yD - 0.075, zF + 0.0), V(-0.03, yD - 0.085, zF + 0.06), V(-0.085, yD - 0.13, zF + 0.17), V(-0.112, (yD + conY) / 2 - 0.02, zF + 0.32), V(-0.122, conY + 0.035, zF + 0.48), V(-0.125, conY - 0.02, zF + 0.6)], cv = new THREE.CatmullRomCurve3(pts); // the strut
      const half2 = (a0, a1, mat) => bag.grid(44, 8, (u, v) => { const q = cv.getPoint(u), a = lerp(a0, a1, v), sq = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.6); return q.add(V(sq(Math.cos(a)) * 0.03, sq(Math.sin(a)) * 0.024, sq(Math.sin(a)) * 0.01)); }, mat); half2(Math.PI * 0.42, Math.PI * 1.5, m.up); half2(-Math.PI * 0.5, Math.PI * 0.42, m.metal2 || Q.satin);
    },
    xev9e() { // three 12.3-inch screens in one line, slim vents in the ivory band, open tray below
      const F = plane(0, 0, 0.03, 0.09); F.plate(rect(-0.6, -0.128, 0.575, 0.016), 0, Q.gloss, { r: 0.012, depth: 0.03 }); F.screen(S.extra, -0.42, -0.056, 0.27, 0.113, 0.003); F.screen(S.info, -0.02, -0.056, 0.27, 0.113, 0.003); F.screen(S.dash, 0.385, -0.056, 0.27, 0.113, 0.003); hood = false; clusterY = -0.056; F.box(1.0, 0.012, 0.09, m.top, -0.02, 0.014, -0.05, { r: 0.005 });
      const v = plane(0, 0, 0.05, 0.05), o = mirrorX([[0.15, -0.162], [0.14, -0.196]]); v.plate(o, 0, Q.gloss, { r: 0.006 }); for (const s of [-1, 1]) v.vent(s * 0.07, -0.179, 0.126, 0.024, 0.002, { slats: 2, frame: null, tab: null }); v.tube(o, 0.004, 0.003, 0.002, Q.satin, { r: 0.006 });
      const k = plane(0, 0, 0.02, 0.18); k.plate(rect(-0.13, -0.262, 0.13, -0.238), 0.01, Q.gloss, { r: 0.004, depth: 0.05 }); k.plate(rect(-0.108, -0.42, 0.108, -0.268), -0.03, Q.dark, { r: 0.006, depth: 0.004 }); k.plate(rect(-0.05, -0.325, 0.05, -0.3), -0.024, m.blk, { r: 0.006, depth: 0.006 }); k.keys([-0.02, 0.02], -0.312, 0.018, 0.01, -0.025, { mark: Q.blue }); for (const s of [-1, 1]) k.plate([[s * 0.112, -0.24], [s * 0.146, -0.24], [s * 0.134, -0.47], [s * 0.104, -0.47]], 0.02, m.low, { r: 0.006, depth: 0.08 });
      endVents(0.098, 0.042, -0.182, { slats: 3, fw: 0.005, r: 0.01, frame: Q.satin });
    },
  };
  LAY[id]();
  if (hood) { // separate meters under their own hood
    const F = plane(dx, clusterY, 0.052, 0.2); F.box(0.37, 0.165, 0.02, Q.dark, 0, 0.0, -0.022, { r: 0.05 }); F.screen(S.dash, 0, 0, 0.3, 0.131, -0.01);
    const hoodAt = (a, r, z) => { const cs = Math.cos(a), sn = Math.sin(a), k = 2 / 3.1; return V(dx - Math.sign(cs) * Math.pow(Math.abs(cs), k) * (0.192 + r), yD + clusterY - 0.075 + Math.pow(Math.max(0, sn), k) * (0.152 + r), zF + z); };
    bag.grid(36, 6, (u, v, i, j) => { const a = Math.PI * u, [r, z] = [[-0.012, 0.03], [-0.004, 0.1], [0.004, 0.114], [0.014, 0.11], [0.02, 0.085], [0.02, -0.03], [0.0, -0.16]][j]; return hoodAt(a, r, z); }, hoodMat);
    if (hoodMat !== m.top) bag.grid(24, 2, (u, v, i, j) => hoodAt(Math.PI * lerp(0.2, 0.8, u), 0.0225, [0.085, -0.03, -0.15][j]), m.top);
  }

  /* ---------- steering wheel ---------- */
  const steer = new THREE.Group(), sb = new Bag(), col = new THREE.Group(), R = 0.184, wk = C.wheel, sight = eyeY - 0.68 * (eyeY - (yD + clusterY)); col.position.set(dx, sight + 0.062 - R * 0.92, E.z - 0.495); col.rotation.x = -0.42; col.add(steer); group.add(col);
  const sq = wk === "square" ? 3.4 : 2.12, flat = { square: 0.86, v: 0.93, two: 0.9, gv: 1, u: 0.95 }[wk], rimP = (a) => { const cs = Math.cos(a), sn = Math.sin(a), k = Math.pow(Math.abs(cs) ** sq + Math.abs(sn) ** sq, -1 / sq); return V(cs * R * k, Math.max(-R * flat, sn * R * k * (wk === "square" ? 0.93 : 1)), 0); };
  sb.grid(96, 12, (u, v) => { const a = u * Math.PI * 2, p = rimP(a), b = v * Math.PI * 2, n = p.clone().normalize(), t = 0.0152 + 0.0025 * Math.exp(-(((Math.abs(Math.cos(a)) - 0.93) / 0.12) ** 2)) * Math.max(0, Math.sin(a) + 0.2); return p.addScaledVector(n, Math.cos(b) * t).add(V(0, 0, Math.sin(b) * t * 1.12)); }, m.blk);
  const bar = (A, B, w0, w1, mat, z0 = 0.004, z1 = 0.002, t = 0.012) => { const d = V(B[0] - A[0], B[1] - A[1], 0).normalize(), n = V(-d.y, d.x, 0); sb.grid(6, 8, (u, v) => { const w = lerp(w0, w1, u) / 2, a = v * Math.PI * 2, q = (k) => Math.sign(k) * Math.pow(Math.abs(k), 0.6); return V(lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(z0, z1, u) + q(Math.sin(a)) * t / 2).addScaledVector(n, q(Math.cos(a)) * w); }, mat); };
  const hub = (poly, r, z, mat, depth) => { const s = new THREE.Shape(); round(poly, r, 6).forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); sb.put(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 4 }), mat, 0, 0, z); };
  const pads = (x, y, w, h, frame) => { for (const s of [-1, 1]) { if (frame) sb.box(w + 0.01, h + 0.01, 0.01, frame, s * x, y, 0.004, { r: 0.004 }); sb.box(w, h, 0.012, Q.gloss, s * x, y, 0.006, { r: 0.004 }); for (const i of [-1, 0, 1]) for (const j of [-1, 1]) { sb.box(w * 0.26, h * 0.34, 0.004, Q.btn, s * x + i * w * 0.3, y + j * h * 0.24, 0.013, { r: 0.001 }); sb.box(w * 0.08, 0.0014, 0.001, Q.mark, s * x + i * w * 0.3, y + j * h * 0.24, 0.0155); } } };
  if (wk === "square") { hub([[-0.115, 0.03], [0.115, 0.03], [0.125, -0.012], [0.09, -0.045], [-0.09, -0.045], [-0.125, -0.012]], 0.02, -0.012, Q.gloss, 0.022); for (const s of [-1, 1]) { bar([s * 0.11, 0.004], [s * 0.18, 0.012], 0.04, 0.05, m.blk); sb.box(0.05, 0.007, 0.005, Q.satin, s * 0.085, 0.004, 0.021, { r: 0.002 }); } }
  else if (wk === "two") { hub([[-0.07, 0.042], [0.07, 0.042], [0.082, 0.0], [0.062, -0.052], [-0.062, -0.052], [-0.082, 0.0]], 0.026, -0.012, m.blk, 0.024); for (const s of [-1, 1]) bar([s * 0.07, 0.004], [s * 0.18, 0.016], 0.05, 0.046, Q.gloss); pads(0.12, 0.008, 0.05, 0.03); }
  else if (wk === "u") { hub([[-0.066, 0.056], [0.066, 0.056], [0.062, -0.05], [-0.062, -0.05]], 0.02, -0.014, m.blk, 0.028); for (const s of [-1, 1]) { bar([s * 0.06, 0.012], [s * 0.18, 0.03], 0.055, 0.05, m.blk); bar([s * 0.066, 0.05], [s * 0.052, -0.166], 0.016, 0.026, Q.gloss, 0.006, 0.004); } bar([-0.055, -0.162], [0.055, -0.162], 0.024, 0.024, Q.gloss); pads(0.115, 0.02, 0.046, 0.036); }
  else { hub([[-0.08, 0.05], [0.08, 0.05], [0.084, 0.0], [0.058, -0.064], [-0.058, -0.064], [-0.084, 0.0]], 0.028, -0.014, m.blk, 0.028); const vm = wk === "gv" ? Q.gloss : Q.silver; for (const s of [-1, 1]) { bar([s * 0.07, 0.006], [s * 0.18, 0.018], 0.062, 0.05, m.blk); bar([s * 0.066, -0.052], [s * 0.04, -R * flat + 0.012], 0.016, 0.014, vm, 0.006, 0.006); if (wk === "v") { bar([s * 0.092, 0.034], [s * 0.17, 0.046], 0.005, 0.004, Q.silver, 0.01, 0.008, 0.006); bar([s * 0.1, -0.026], [s * 0.168, -0.012], 0.005, 0.004, Q.silver, 0.01, 0.008, 0.006); } } bar([-0.046, -R * flat + 0.012], [0.046, -R * flat + 0.012], 0.016, 0.016, vm, 0.006, 0.006); pads(0.126, 0.012, 0.05, 0.036); }
  sb.into(steer); { const h = col.position; bag.put(new THREE.CylinderGeometry(0.036, 0.046, 0.16, 20), m.blk, dx, h.y - 0.07, h.z - 0.1, Math.PI / 2 - 0.42); for (const s of [-1, 1]) bag.box(0.12, 0.014, 0.02, m.blk, dx + s * 0.12, h.y - 0.03, h.z - 0.07, { r: 0.006, rz: s * 0.1 }); }
  for (const [x, w, y] of c.ev ? [[dx - 0.05, 0.1, 0], [dx + 0.09, 0.05, -0.02]] : C.lever === "manual" ? [[dx - 0.13, 0.06, 0], [dx, 0.06, 0], [dx + 0.11, 0.045, -0.02]] : [[dx - 0.05, 0.1, 0], [dx + 0.09, 0.05, -0.02]]) bag.box(w, 0.055, 0.014, Q.btn, x, c.under[1] + 0.3 + y, zF + 0.02, { r: 0.004, rx: -0.5 }); // pedals

  /* ---------- centre console ---------- */
  const cz0 = zF - 0.04, cz1 = E.z + 0.24, W = 0.122, topY = (z) => conY + 0.012 * clamp((z - cz0) / 0.5, 0, 1), ez = (d) => E.z + d; const cBody = { neo: m.low }[id] || m.blk, cTop = { classic: Q.stripe, neo: m.low, xev9e: Q.gloss, be6: Q.gloss, xuv700: Q.gloss, xuv3xo: Q.gloss }[id] || m.blk;
  bag.grid(10, 14, (u, v) => { const x = u * 2 - 1, z = lerp(cz0, cz1, v), e = Math.abs(x); return V(Math.sign(x) * Math.min(1, e / 0.86) * W, topY(z) - (e > 0.86 ? 0.36 * ((e - 0.86) / 0.14) : 0), z); }, cBody); { const a = zF - 0.02, b = ez(-0.05); bag.box(W * 1.84, 0.008, b - a, cTop, 0, topY((a + b) / 2) + 0.003, (a + b) / 2, { r: 0.003 }); }
  const lid = { scorpio: m.up, xuv700: m.seat, xuv3xo: m.seat, roxx: m.blk, thar: m.blk, neo: null, classic: null, be6: m.blk, xev9e: m.seat }[id]; if (lid) bag.box(0.2, 0.09, 0.3, lid, 0, conY + 0.115, ez(0.12), { r: 0.034 }), bag.box(0.19, 0.12, 0.27, cBody, 0, conY + 0.045, ez(0.12), { r: 0.01 }); else for (const s of [-1, 1]) bag.box(0.055, 0.045, 0.28, m.seat, s * 0.15, cushY + 0.2, ez(0.02), { r: 0.02 }); // fold-down seat armrests
  const lx = { scorpio: -0.03, neo: 0.045, thar: 0.02, xev9e: 0.045, be6: 0.0 }[id] ?? 0, lz = ez(-0.4), ly = topY(lz) + 0.006, frame = (w, l, x, z, mat = Q.silver) => { for (const s of [-1, 1]) { bag.box(0.006, 0.006, l, mat, x + s * w / 2, ly, z, { r: 0.0025 }); bag.box(w, 0.006, 0.006, mat, x, ly, z + s * l / 2, { r: 0.0025 }); } };
  if (C.lever === "tee") { bag.box(0.03, 0.12, 0.034, Q.btn, lx, ly + 0.055, lz + 0.05, { r: 0.008, rx: 0.32 }); bag.box(0.1, 0.03, 0.042, Q.metal, lx, ly + 0.118, lz + 0.07, { r: 0.012 }); bag.box(0.03, 0.012, 0.004, Q.amber, lx + 0.03, ly + 0.12, lz + 0.0925, { r: 0.002 }); }
  else if (C.lever === "stub") { bag.box(0.05, 0.035, 0.06, Q.gloss, lx, ly + 0.014, lz + 0.05, { r: 0.01 }); bag.box(0.05, 0.03, 0.085, m.seat, lx, ly + 0.048, lz + 0.055, { r: 0.013, rx: 0.12 }); }
  else {
    const man = C.lever === "manual"; frame(0.11, 0.15, lx, lz + 0.01, id === "neo" || id === "classic" ? Q.gloss : Q.silver); bag.put(new THREE.CylinderGeometry(0.02, 0.05, 0.075, 4, 3), m.blk, lx, ly + 0.034, lz, 0, Math.PI / 4); bag.put(new THREE.CylinderGeometry(0.009, 0.011, 0.07, 12), Q.satin, lx, ly + 0.09, lz + 0.006, 0.12);
    if (man) { bag.put(new THREE.CylinderGeometry(0.019, 0.015, 0.05, 20), Q.btn, lx, ly + 0.13, lz + 0.012, 0.12); bag.put(new THREE.SphereGeometry(0.024, 22, 16), Q.btn, lx, ly + 0.158, lz + 0.016); bag.put(new THREE.TorusGeometry(0.018, 0.0028, 8, 26), Q.silver, lx, ly + 0.171, lz + 0.022, Math.PI / 2 - 0.35); bag.put(new THREE.CircleGeometry(0.0165, 22), Q.gloss, lx, ly + 0.176, lz + 0.0235, -Math.PI / 2 + 0.35); }
    else { bag.box(0.042, 0.078, 0.05, m.blk, lx, ly + 0.145, lz + 0.016, { r: 0.019, rx: 0.12 }); bag.box(0.004, 0.002, 0.075, Q.mark, lx + 0.046, ly + 0.001, lz + 0.03); }
  }
  if (C.transfer) { const x = -0.062, z = lz - 0.055; bag.put(new THREE.CylinderGeometry(0.014, 0.034, 0.05, 4, 2), m.blk, x, ly + 0.024, z, 0, Math.PI / 4); bag.put(new THREE.CylinderGeometry(0.007, 0.007, 0.05, 10), Q.satin, x, ly + 0.065, z); bag.put(new THREE.SphereGeometry(0.02, 18, 14), Q.btn, x, ly + 0.1, z); bag.put(new THREE.TorusGeometry(0.014, 0.0024, 6, 22), Q.silver, x, ly + 0.112, z + 0.004, Math.PI / 2 - 0.3); }
  if (C.brake) { const x = C.brake * 0.078; bag.box(0.026, 0.028, 0.2, m.blk, x, ly + 0.035, ez(-0.16), { r: 0.011, rx: 0.18 }); bag.put(new THREE.CylinderGeometry(0.0075, 0.0075, 0.022, 12), Q.silver, x, ly + 0.056, ez(-0.27), Math.PI / 2 + 0.18); }
  if (C.dial) { const x = id === "xev9e" ? -0.045 : id === "scorpio" ? 0.0 : 0.05, z = ez(id === "scorpio" ? -0.2 : -0.22); bag.box(0.075, 0.004, 0.085, Q.gloss, x, ly + 0.002, z, { r: 0.002 }); bag.put(new THREE.CylinderGeometry(0.0255, 0.027, 0.024, 30), Q.btn, x, ly + 0.014, z); bag.put(new THREE.TorusGeometry(0.0255, 0.0024, 8, 32), Q.satin, x, ly + 0.025, z, Math.PI / 2); }
  if (C.cups) for (const z of [-0.2, -0.115]) { const x = C.cups * 0.055; bag.put(new THREE.TorusGeometry(0.035, 0.0032, 8, 30), Q.satin, x, ly + 0.002, ez(z), Math.PI / 2); bag.put(new THREE.CylinderGeometry(0.034, 0.034, 0.003, 26), Q.dark, x, ly + 0.0005, ez(z)); }
  if (id === "neo") { bag.box(0.075, 0.006, 0.14, Q.dark, -0.06, ly, lz + 0.01, { r: 0.003 }); frame(0.078, 0.145, -0.06, lz + 0.01, Q.satin); bag.box(0.055, 0.012, 0.075, Q.gloss, -0.055, ly + 0.003, ez(-0.24), { r: 0.004 }); for (const [a, b] of [[-0.068, -0.258], [-0.042, -0.258], [-0.068, -0.225], [-0.042, -0.225]]) bag.box(0.018, 0.007, 0.024, Q.btn, a, ly + 0.011, ez(b), { r: 0.003 }); }

  /* ---------- seats ---------- */
  const seat = (x, z, w, { bolster = 0.05, h = 0.62, lean = 0.3, heads = [0], split = 0 } = {}) => {
    const y = cushY - 0.075, side = (a) => Math.max(0, Math.abs(a) / (w / 2) - 0.55) / 0.45;
    bag.box(w, 0.17, 0.52, m.seat, x, y, z - 0.12, { seg: 6, r: 0.06, rx: 0.1, shape: (a, b, d) => [a, b + (b > 0 ? bolster * side(a) ** 1.6 : 0), d] });
    bag.box(w, h, 0.15, m.seat, x, y + h / 2 + 0.05, z + 0.2, { seg: 6, r: 0.06, rx: lean, shape: (a, b, d) => [a * (1 - 0.12 * (b / h + 0.5) ** 3), b, d - (d < 0 ? bolster * 1.2 * side(a) ** 1.6 * (0.9 - 0.5 * (b / h)) : 0)] });
    bag.box(w * 0.9, 0.12, 0.44, m.blk, x, y - 0.12, z - 0.1, { r: 0.03 });
    const pad = (pw, ph, cx, cy2, cz, rx) => { for (const [k, l] of [[-0.33, 0.33], [0.17, 0.66]]) bag.box(pw, ph * l - 0.006, 0.02, m.pad, cx, cy2 + Math.cos(rx) * k * ph, cz + Math.sin(rx) * k * ph, { r: 0.009, rx }); };
    const n = split ? [-split, split] : [0], pw = split ? split * 1.35 : w * 0.56; for (const o of n) { pad(pw, h * 0.72, x + o, y + h / 2 + 0.03, z + 0.12, lean); pad(pw, 0.38, x + o, y + 0.088, z - 0.13, -Math.PI / 2 + 0.1); }
    for (const o of heads) { const hz = z + 0.2 + Math.sin(lean) * (h / 2 + 0.1); bag.box(0.265, 0.18, 0.11, C.head === "pad" ? m.pad : m.seat, x + o, y + h + 0.155, hz, { r: 0.045, rx: lean * 0.6 }); for (const k of [-0.05, 0.05]) bag.put(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 8), Q.satin, x + o + k, y + h + 0.05, z + 0.2 + Math.sin(lean) * (h / 2 + 0.02), lean); }
  };
  seat(dx, E.z, 0.52); seat(-dx, E.z, 0.52); for (const s of [-1, 1]) bag.box(0.022, 0.07, 0.03, Q.buckle, s * 0.135, cushY + 0.03, ez(0.06), { r: 0.006 });
  const r2 = E.z + (id === "thar" ? 0.78 : 0.86), bw = Math.min(id === "thar" ? 0.98 : 1.36, wI * 1.75); seat(0, r2, bw, { bolster: 0.025, h: 0.58, split: bw * 0.27, heads: id === "thar" ? [-0.26, 0.26] : [-bw * 0.32, 0, bw * 0.32] });
  if (C.rows === 3 && c.tailS - half - r2 > 0.85) seat(0, r2 + 0.76, 1.12, { bolster: 0.01, h: 0.5, split: 0.3, heads: [-0.3, 0.3] });
  if (C.rearVent) { const F = new THREE.Matrix4(); bag.box(0.17, 0.2, 0.05, m.blk, 0, conY - 0.02, cz1 + 0.01, { r: 0.02 }); bag.box(0.135, 0.065, 0.012, Q.silver, 0, conY + 0.02, cz1 + 0.032, { r: 0.008 }); bag.box(0.122, 0.053, 0.014, Q.dark, 0, conY + 0.02, cz1 + 0.033, { r: 0.005 }); for (const s of [-1, 1]) for (const k of [-1, 0, 1]) bag.box(0.054, 0.003, 0.012, Q.slat, s * 0.031, conY + 0.02 + k * 0.016, cz1 + 0.038); }

  /* ---------- doors, floor, rear trim ---------- */
  const s0 = eyeS - 0.95, s1 = c.tailS - 0.12, yFloor = c.under[1] + 0.12, door = (y0, y1, d, mat) => bag.grid(64, 12, (u, v) => { const s = lerp(s0, s1, u), T = K.shoulder(s) - 0.004, y = lerp(y0(T), y1(T), v), well = K.ax.some((z) => Math.hypot(s - z, y - c.tyre) < c.arch + 0.07); return K.B(K.O.aOfS(s), Math.min(T - 0.05, y), well ? -0.4 : -d).setY(y); }, mat, true); // the panel steps in over the wheels
  door((T) => T - 0.1, (T) => T, 0.05, m.d0); door((T) => T - 0.26, (T) => T - 0.088, 0.062, m.d1); door(() => yFloor - 0.08, (T) => T - 0.238, 0.075, m.d2);
  for (const [o, a, b, mat] of [[0.088, 0.045, 0.062, m.d1], [0.238, 0.056, 0.075, m.d2]]) bag.grid(46, 1, (u, v) => { const s = lerp(s0, s1, u), y = K.shoulder(s) - 0.004 - o; return K.B(K.O.aOfS(s), y, -lerp(a, b, v)).setY(y); }, mat, true); // ledges, so no gap shows from above
  bag.grid(40, 2, (u, v, i, j) => { const s = lerp(Math.max(s0, K.G(1.04, 0.03).z + half), s1, u), T = K.shoulder(s) - 0.004, p = K.B(K.O.aOfS(s), T - 0.05, -0.05).setY(T), g = K.G(clamp(K.qB(s), 1, 2), 0.03, -0.016); return j === 0 ? p : j === 1 ? V(lerp(p.x, g.x, 0.5), Math.max(T, g.y - 0.012) + 0.004, p.z) : g; }, m.d0, true); // sill trim up to the glass
  if (C.doorLine) door((T) => T - 0.105, (T) => T - 0.088, 0.066, Q[C.doorLine]);
  const doors = id === "thar" ? [eyeS - 0.18] : [eyeS - 0.18, eyeS + 0.78]; for (const s of doors) { const T = K.shoulder(s), p = K.B(K.O.aOfS(s), T - 0.25, -0.1); bag.box(0.075, 0.05, 0.5, m.d1, p.x, T - 0.28, p.z, { r: 0.022, both: true }); bag.box(0.016, 0.03, 0.13, Q.silver, p.x + 0.016, T - 0.165, p.z - 0.16, { r: 0.007, both: true }); bag.box(0.06, 0.01, 0.17, Q.gloss, p.x, T - 0.254, p.z - 0.15, { r: 0.004, both: true }); for (const k of [-0.045, 0, 0.045]) bag.box(0.028, 0.008, 0.026, Q.btn, p.x, T - 0.248, p.z - 0.16 + k, { r: 0.003, both: true }); bag.put(new THREE.TorusGeometry(0.075, 0.003, 6, 30), Q.satin, p.x + 0.016, T - 0.46, p.z - 0.22, 0, Math.PI / 2, 0, true); }
  bag.box(K.hw * 2 - 0.2, 0.03, s1 - s0 + 0.2, Q.carpet, 0, yFloor - 0.02, (s0 + s1) / 2 - half); bag.grid(20, 6, (u, v) => { const x = (u * 2 - 1) * (K.hw - 0.13), p = K.B(K.O.A - Math.abs(x), 0.7, -0.09); return V(x, lerp(yFloor, K.shoulder(K.L) + 0.02, v), Math.min(p.z, c.tailS - half - 0.02)); }, Q.carpet);

  /* ---------- overhead ---------- */
  const headZ = c.roofS[0] - half, hy = K.roofE(c.roofS[0] + 0.1) + c.roofCrown * 0.6 - 0.06; for (const s of [-1, 1]) bag.box(0.36, 0.014, 0.15, K.liner, s * 0.34, hy - 0.008, headZ + 0.15, { r: 0.006, rx: 0.12 });
  bag.box(0.17, 0.03, 0.17, K.liner, 0, hy, headZ + 0.2, { r: 0.012 }); for (const x of id === "thar" ? [] : [eyeS + 0.9]) { const p = K.G(K.qT(x), 0.985, -0.06); bag.put(new THREE.CapsuleGeometry(0.009, 0.16, 4, 10), K.liner, p.x - 0.02, p.y - 0.05, p.z, Math.PI / 2, 0, 0, true); }
  if (C.pillarGrip) { const a = K.G(0.955, 0.3, -0.09), b = K.G(0.955, 0.74, -0.09), g = (u) => a.clone().lerp(b, u).add(V(-0.035 * Math.sin(Math.PI * clamp(u * 1.0, 0, 1)) ** 0.35, 0, 0.02)); bag.grid(24, 8, (u, v) => { const q = g(u), t = v * Math.PI * 2; return q.add(V(Math.cos(t) * 0.012, 0, Math.sin(t) * 0.014)); }, C.pillarGrip === "blk" ? m.blk : K.trim, true); }
  const my = hy - 0.075, mz = headZ + 0.04; bag.box(0.255, 0.075, 0.022, m.blk, 0.02, my, mz, { r: 0.018, ry: 0.3 }); bag.box(0.02, 0.07, 0.02, m.blk, 0.02, my + 0.04, mz - 0.03);
  let sky = null; if (c.sunroof) { const [t0, t1, w] = c.sunroof; const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 8, 8), sky = new THREE.MeshBasicMaterial({ color: 0x9fb4c8, side: DS })), p = g.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const q = K.roofAt(p.getX(i) * 2 * w * 0.94, lerp(t0 + 0.05, t1, 0.5 - p.getY(i)), -0.052); p.setXYZ(i, q.x, q.y, q.z); } g.geometry.computeVertexNormals(); group.add(g); }
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.232, 0.054), new THREE.MeshBasicMaterial({ color: 0x55606c })); mirror.position.set(0.02 + 0.0045, my, mz + 0.0135); mirror.rotation.y = 0.3; group.add(mirror);
  const wing = K.mirrorAt, sideMirrors = [-1, 1].map((s) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(K.mirror[0] * 0.78, K.mirror[1] * 0.68), new THREE.MeshBasicMaterial({ color: 0x55606c })); q.position.set(s * wing[0], wing[1], wing[2] + K.mirror[2] / 2 + 0.002); q.rotation.y = s * -0.24; group.add(q); return q; });
  bag.into(group);

  let tick = 0, slow = 0; const idle = { on: true, kmh: 0, steer: 0, rpm: 0.85, night: 0, dist: 0, auto: C.lever !== "manual" }; S.draw(idle); S.drawInfo(idle);
  return {
    group, mirror, sideMirrors, steer, sky,
    light(day) { K.liner.emissiveIntensity = 0.05 + day * 0.42; K.trim.emissiveIntensity = 0.04 + day * 0.26; for (const k of ["top", "up", "low", "seat", "pad", "d0", "d1", "d2"]) m[k].emissiveIntensity = 0.03 + day * 0.13; }, eyes: { driver: E, passenger: V(-dx, eyeY, E.z), back: V(0, eyeY + 0.03, r2 + 0.02) },
    update(dt, st) { steer.rotation.z = -st.steer * 2.1; tick += dt; slow += dt; if (tick > 0.07) { tick = 0; S.draw(st); } if (slow > 0.5) { slow = 0; S.drawInfo(st); } },
  };
}
