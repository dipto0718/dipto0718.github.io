/* Pip himself: skin, head, body and the way he looks at you. Shared by the Pip on my neck (pipneck.js) and the
   one in the village (village3d.js), so it is the same snake who leaves my neck and winds round the gate.
   Lengths along his body are in "photo pixels" (BODY long); `unit` turns them into the units of a scene. */
import * as THREE from "three";

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
export const mix = (a, b, k) => a + (b - a) * k;
/* organic wobble: a few out-of-step sines, so it never looks like a loop */
export const wob = (t, f, p = 0) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.13 + p * 1.7 + 1.3) * 0.28 + Math.sin(t * f * 3.71 + p * 0.6 + 4.1) * 0.12;


/* ---- his skin: a painted strip as long as his body; U = along, V = around (0.5 = back, 0 and 1 = belly) ---- */
const painted = {};
function paint(bodyLen, big) {
  if (painted[big]) return painted[big];
  const TW = big ? 4096 : 2048, TH = 256, px = TW / bodyLen;
  const mk = () => { const c = document.createElement("canvas"); c.width = TW; c.height = TH; return c; };
  const col = mk(), x = col.getContext("2d"), bmp = mk(), b = bmp.getContext("2d");
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const g = x.createLinearGradient(0, 0, 0, TH);
  [[0, "#e9dfb4"], [0.1, "#dfe0c4"], [0.17, "#7fb0de"], [0.27, "#3f86d2"], [0.5, "#1f5aa6"], [0.73, "#3f86d2"], [0.83, "#7fb0de"], [0.9, "#dfe0c4"], [1, "#e9dfb4"]].forEach(([o, c]) => g.addColorStop(o, c));
  x.fillStyle = g; x.fillRect(0, 0, TW, TH);
  // soft mottling
  for (let i = 0; i < 1500; i++) { x.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(8,25,60,.07)"; x.beginPath(); x.ellipse(rnd() * TW, TH * (0.18 + rnd() * 0.64), 6 + rnd() * 26, 4 + rnd() * 10, rnd() * 3, 0, 7); x.fill(); }
  // saddles: uneven golden blotches with a dark rim, like a real python, on the back; smaller ones on the flanks
  const blot = (cx, cy, rx, ry, seed) => {
    const path = (k) => { x.beginPath(); for (let i = 0; i <= 26; i++) { const a = (i / 26) * Math.PI * 2, w = 1 + 0.13 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 5 + seed * 2.3); x.lineTo(cx + Math.cos(a) * rx * w * k, cy + Math.sin(a) * ry * w * k); } x.closePath(); };
    x.fillStyle = "rgba(9,28,66,.85)"; path(1.24); x.fill();
    const gg = x.createRadialGradient(cx, cy, 1, cx, cy, Math.max(rx, ry)); gg.addColorStop(0, "#ffe27a"); gg.addColorStop(0.65, "#f7c531"); gg.addColorStop(1, "#d99a1b");
    x.fillStyle = gg; path(1); x.fill();
    x.fillStyle = "rgba(150,95,10,.35)"; path(0.36); x.fill();
  };
  const step = 58 * px, stop = TW - 165 * px;
  for (let u = 20 * px, i = 0; u < stop; u += step, i++) {
    const k = clamp(u / (300 * px), 0.55, 1), j = (rnd() - 0.5) * 8 * px;
    blot(u + j, TH * (0.5 + (i % 2 ? 0.022 : -0.022)), 17 * px * k, 27 * k, i * 1.7);
    for (const s of [0.27, 0.73]) blot(u + step * 0.5 + j, TH * s, 7.5 * px * k, 10 * k, i * 2.9 + s);
  }
  // scales: overlapping diamonds; colour gets a fine dark net, the bump map gets rounded tiles
  b.fillStyle = "#808080"; b.fillRect(0, 0, TW, TH);
  const sw = 7.4 * px, sh = 256 / 26;
  x.lineWidth = Math.max(0.8, px * 0.55); x.strokeStyle = "rgba(6,20,50,.33)";
  for (let r = 3; r <= 23; r++) for (let u = (r % 2) * sw * 0.5 - sw; u < TW + sw; u += sw) {
    const cy = r * sh, d = (c) => { c.beginPath(); c.moveTo(u - sw * 0.62, cy); c.quadraticCurveTo(u, cy - sh * 1.05, u + sw * 0.55, cy); c.quadraticCurveTo(u, cy + sh * 1.05, u - sw * 0.62, cy); };
    d(x); x.stroke();
    const bg = b.createRadialGradient(u - sw * 0.08, cy, 0.4, u, cy, sw * 0.62); bg.addColorStop(0, "#ffffff"); bg.addColorStop(0.7, "#b0b0b0"); bg.addColorStop(1, "#2a2a2a");
    b.fillStyle = bg; d(b); b.fill();
  }
  // belly plates: wide bands across
  for (let u = 0; u < TW; u += 9 * px) for (const [y0, y1] of [[0, 0.105], [0.895, 1]]) {
    x.fillStyle = "rgba(96,74,30,.38)"; x.fillRect(u, TH * y0, Math.max(1, 1.1 * px), TH * (y1 - y0));
    b.fillStyle = "#1c1c1c"; b.fillRect(u, TH * y0, 2 * px, TH * (y1 - y0)); b.fillStyle = "#d8d8d8"; b.fillRect(u + 2 * px, TH * y0, 5 * px, TH * (y1 - y0));
  }
  return (painted[big] = [col, bmp]);
}
export function skin(bodyLen, big) {
  const [col, bmp] = paint(bodyLen, big);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapT = THREE.RepeatWrapping; return t; };
  return { map: tex(col, true), bump: tex(bmp) };
}

/* ---- his head: a sculpted python skull, snout towards +z ---- */
export function makeHead() {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 56, 40), p = geo.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = (z + 1) / 2;                                             // 0 = back of the skull, 1 = tip of the snout
    const wide = 31 * (1 - 0.40 * smooth((f - 0.45) / 0.6)) * (0.86 + 0.14 * smooth(f / 0.3));
    const tall = y > 0 ? 21 * (1 - 0.34 * smooth((f - 0.5) / 0.55)) : 15 * (1 - 0.18 * f);
    const cheek = 1 + 0.10 * Math.exp(-((f - 0.36) ** 2) / 0.02) * (y < 0.25 ? 1 : 0.3);
    let X = x * wide * cheek, Y = y * tall, Z = z * 40;
    Y += 2.5 * Math.exp(-((Math.abs(x) - 0.62) ** 2) / 0.05) * Math.exp(-((f - 0.62) ** 2) / 0.03) * (y > 0 ? 1 : 0);   // brow ridge
    if (y < 0) Y += 1.5 * Math.sin(Math.abs(x) * 3) * f;                 // the lip curves up: a small smile
    p.setXYZ(i, X, Y, Z);
    const top = smooth((y + 0.10) / 0.30);
    col.set("#efe3b2").lerp(new THREE.Color("#3f86d2"), top).lerp(new THREE.Color("#1d549c"), smooth((y - 0.35) / 0.6) * 0.9);
    const stripe = Math.exp(-((Math.abs(x) - 0.30 - 0.32 * (1 - f)) ** 2) / 0.004) * (y > 0.3 ? 1 : 0) * smooth((0.86 - f) / 0.15);   // two golden lines run back over the head
    col.lerp(new THREE.Color("#f7c531"), clamp(stripe) * 0.95);
    col.toArray(c, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals();
  // small head scales
  const sc = document.createElement("canvas"); sc.width = sc.height = 512; const s = sc.getContext("2d"); s.fillStyle = "#777"; s.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 40; r++) for (let u = 0; u < 41; u++) { const cx = (u + (r % 2) / 2) * 12.8, cy = r * 12.8, q = s.createRadialGradient(cx, cy, 0.5, cx, cy, 8); q.addColorStop(0, "#fff"); q.addColorStop(0.75, "#999"); q.addColorStop(1, "#333"); s.fillStyle = q; s.beginPath(); s.arc(cx, cy, 7.4, 0, 7); s.fill(); }
  const bt = new THREE.CanvasTexture(sc); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(1.6, 1);
  const skull = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, bumpMap: bt, bumpScale: 1.1 }));
  g.add(skull);
  const dark = new THREE.MeshStandardMaterial({ color: 0x0c1626, roughness: 0.6 });
  // mouth line, a gentle smile round the snout
  const mouth = new THREE.CatmullRomCurve3([-1, -0.8, -0.5, -0.22, 0, 0.22, 0.5, 0.8, 1].map((k) => {
    const a = k * 1.62, f = (Math.cos(a) + 1) / 2, w = 31 * (1 - 0.40 * smooth((f - 0.45) / 0.6)) * 1.0;
    return new THREE.Vector3(Math.sin(a) * w * 1.005, -3.8 + 3.6 * Math.abs(k) ** 1.6 - 0.6 * f, Math.cos(a) * 40 * 0.985);
  }));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(mouth, 48, 0.95, 6), dark));
  for (const sx of [-1, 1]) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), dark); n.scale.set(1, 0.8, 0.6); n.position.set(sx * 6.4, 4.4, 37.2); g.add(n);
  }
  // eyes: amber, big round pupils (he is friendly), a dark rim and a wet shine
  const ec = document.createElement("canvas"); ec.width = ec.height = 256; const e = ec.getContext("2d");
  { const q = e.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, "#fff0a0"); q.addColorStop(0.5, "#ffc62e"); q.addColorStop(0.8, "#d8820c"); q.addColorStop(1, "#5a2c04"); e.fillStyle = q; e.fillRect(0, 0, 256, 256);
    e.strokeStyle = "rgba(120,60,0,.35)"; for (let k = 0; k < 60; k++) { const a = (k / 60) * 6.283; e.beginPath(); e.moveTo(128 + Math.cos(a) * 60, 128 + Math.sin(a) * 60); e.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); e.stroke(); }
    e.fillStyle = "#07090d"; e.beginPath(); e.ellipse(128, 128, 60, 74, 0, 0, 7); e.fill(); }
  const eyeTex = new THREE.CanvasTexture(ec); eyeTex.colorSpace = THREE.SRGBColorSpace;
  const eyes = [], lids = [];
  for (const sx of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(sx * 18.5, 8.6, 17); o.rotation.set(-0.12, sx * 0.62, 0); g.add(o);
    const rim = new THREE.Mesh(new THREE.SphereGeometry(9.6, 24, 18), new THREE.MeshStandardMaterial({ color: 0x123763, roughness: 0.5 })); rim.scale.z = 0.8; o.add(rim);
    const ball = new THREE.Group(); ball.position.z = 1.2; o.add(ball);
    const bg = new THREE.SphereGeometry(8.3, 32, 24), bp = bg.attributes.position, uv = bg.attributes.uv;
    for (let i = 0; i < bp.count; i++) uv.setXY(i, 0.5 + bp.getX(i) / 16.8, 0.5 + bp.getY(i) / 16.8);      // look straight out of +z
    ball.add(new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ map: eyeTex, roughness: 0.12 })));
    const w = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 10), w); h1.position.set(-2.7, 3.2, 7.2); o.add(h1);
    const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 8), w); h2.position.set(2.2, -2, 8.3); o.add(h2);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(9.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2c6cb8, roughness: 0.4 }));
    lid.position.z = 0.6; lid.rotation.x = -0.62; o.add(lid);
    eyes.push(ball); lids.push(lid);
  }
  const tongue = new THREE.Group(); tongue.position.set(0, -4.6, 36); g.add(tongue);
  const red = new THREE.MeshStandardMaterial({ color: 0xd8323a, roughness: 0.4 });
  const tube = (pts, r) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 14, r, 6), red);
  tongue.add(tube([[0, 0, 0], [0, -2, 9], [0, -9, 17]], 1.25), tube([[0, -9, 17], [-1.6, -14, 20], [-5, -19, 21]], 0.85), tube([[0, -9, 17], [1.6, -14, 20], [5, -19, 21]], 0.85));
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); skull.receiveShadow = true;
  return { g, eyes, lids, tongue };
}


export const SLIM = 0.76;                            // how thick he is, body and head together (1 = the first, bigger Pip)
/* his thickness, s = distance from the tail tip, BL = body length (both in photo pixels) */
export const girth = (s, BL) => SLIM * mix(3, 24.5, Math.pow(clamp(s / 620), 0.72)) * (1 - 0.30 * smooth((330 - (BL - s)) / 260));

/* one body: fill cx (centre line), ups (which way his back faces) and rr (radius) for every ring, then call shape() */
export class Serpent {
  constructor({ BL, rings, seg, unit = 1, big = false, head = 1.3 }) {
    Object.assign(this, { BL, rings, seg, unit, headScale: head * SLIM });
    const nv = (rings + 1) * (seg + 1), uv = new Float32Array(nv * 2), index = [];
    this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3);
    this.cx = new Float32Array((rings + 1) * 3); this.ups = new Float32Array((rings + 1) * 3); this.rr = new Float32Array(rings + 1);
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; uv[k * 2] = i / rings; uv[k * 2 + 1] = j / seg; }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j; index.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2); }
    const geo = (this.geo = new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(index);
    this.tex = skin(BL, big);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: this.tex.map, bumpMap: this.tex.bump, bumpScale: 1.5, roughness: 0.36 }));
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.head = makeHead(); this.head.g.scale.setScalar(this.headScale * unit); this.head.g.traverse((o) => { o.frustumCulled = false; });
    this.group = new THREE.Group(); this.group.add(this.mesh, this.head.g);
    this.v = Array.from({ length: 4 }, () => new THREE.Vector3()); this.m = new THREE.Matrix4(); this.q1 = new THREE.Quaternion(); this.q2 = new THREE.Quaternion();
  }
  shape(open) {
    const { cx, ups, rr, pos, nor, rings: R, seg: G, BL, unit: k } = this, [T, U, S] = this.v, step = BL / R;
    for (let i = 0; i <= R; i++) {
      const a = Math.max(0, i - 1), b = Math.min(R, i + 1), q = BL - i * step;
      T.set(cx[b * 3] - cx[a * 3], cx[b * 3 + 1] - cx[a * 3 + 1], cx[b * 3 + 2] - cx[a * 3 + 2]).normalize();
      U.set(ups[i * 3], ups[i * 3 + 1], ups[i * 3 + 2]); U.addScaledVector(T, -U.dot(T)).normalize(); S.crossVectors(T, U);
      // hood: ribs spread sideways, thin and slightly cupped
      const hood = open * smooth((q - 12) / 46) * smooth((172 - q) / 104);
      const wide = rr[i] * (1 + 2.35 * hood), thick = rr[i] * (0.94 - 0.42 * hood);
      const slope = (rr[b] - rr[a]) / ((b - a) * step * k || 1);
      for (let j = 0; j <= G; j++) {
        const th = (j / G) * Math.PI * 2, c = -Math.cos(th), sn = Math.sin(th), v = (i * (G + 1) + j) * 3;    // j = 0 is the belly, half way round is the back
        const du = c * thick - hood * 11 * SLIM * k * sn * sn, ds = sn * wide;
        pos[v] = cx[i * 3] + U.x * du + S.x * ds; pos[v + 1] = cx[i * 3 + 1] + U.y * du + S.y * ds; pos[v + 2] = cx[i * 3 + 2] + U.z * du + S.z * ds;
        let nu = c / thick, ns = sn / wide; const l = Math.hypot(nu, ns) || 1; nu /= l; ns /= l;
        ns += hood * 0.35 * sn * Math.sign(-c) * -0.6;
        nor[v] = U.x * nu + S.x * ns - T.x * slope; nor[v + 1] = U.y * nu + S.y * ns - T.y * slope; nor[v + 2] = U.z * nu + S.z * ns - T.z * slope;
      }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
  /* settled 0: the snout leads; 1: he faces `face` (a quaternion: which way "towards you" is) and looks around with `turn` */
  placeHead(settled, turn, face = null) {
    const { cx, m, q1, q2, unit: k } = this, [T, U, S, A] = this.v, e = this.rings * 3, g = this.head.g;      // T and U are still those of the last ring
    m.makeBasis(S.crossVectors(U, T).normalize(), A.copy(U), T); q1.setFromRotationMatrix(m);
    q2.setFromEuler(turn); if (face) q2.premultiply(face);
    g.quaternion.copy(q1).slerp(q2, settled);
    A.set(0, mix(0, 4, settled) * SLIM * k, mix(26, 21, settled) * SLIM * k).applyQuaternion(g.quaternion);
    g.position.set(cx[e] + A.x, cx[e + 1] + A.y, cx[e + 2] + A.z);
  }
  dispose() { this.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.tex.map.dispose(); this.tex.bump.dispose(); }
}

/* where the visitor's cursor or finger is, and how a phone is tilted: one listener for every Pip */
const touch = { x: 0, y: 0, at: -1e9, tx: 0, ty: 0, tiltAt: -1e9 };
let listening = false, g0 = null, b0 = null;
function listen() {
  if (listening) return; listening = true;
  const at = (e) => { const p = e.touches?.[0] || e; if (p.clientX === undefined) return; touch.x = p.clientX; touch.y = p.clientY; touch.at = performance.now(); };
  for (const n of ["pointermove", "pointerdown", "touchstart", "touchmove"]) addEventListener(n, at, { passive: true, capture: true });
  addEventListener("deviceorientation", (e) => {
    if (e.gamma === null || e.beta === null) return;
    g0 ??= e.gamma; b0 ??= e.beta;
    const dx = e.gamma - g0, dy = e.beta - b0; g0 += dx * 0.012; b0 += dy * 0.012;        // however you hold it slowly becomes "straight"
    if (Math.hypot(dx, dy) > 4 && Math.abs(dx) < 60) { touch.tx = clamp(dx / 24, -1, 1); touch.ty = clamp(-dy / 24, -1, 1); touch.tiltAt = performance.now(); }
  });
}

const LOOKS = [[0, 0, 0], [-0.55, 0.05, 0.10], [0.42, 0.06, -0.08], [-0.25, 0.20, 0.05], [0.22, -0.16, -0.05], [0.06, 0.1, 0.03], [-0.62, -0.10, 0.12]];   // turn, tip, tilt
/* his attention: he watches your cursor or finger, the neck leaning after his eyes; left alone, he looks around by himself */
export class Gaze {
  constructor() {
    listen();
    Object.assign(this, { look: { x: 0, y: 0, r: 0 }, vel: { x: 0, y: 0, r: 0 }, target: { x: 0, y: 0, r: 0 }, hist: [], lean: 0,
      nextLook: 1, lastPick: 0, nextFlick: 1.5, flickAt: -9, nextBlink: 2, blinkAt: -9, following: false, speaking: false });
  }
  update(t, dt, live, sx, sy) {                      // sx, sy: where his head is on the screen
    const { look, vel, target, hist } = this, now = performance.now(), seen = now - touch.at < 3200, tilt = !seen && now - touch.tiltAt < 1200;
    const was = this.following; this.following = !!live && (seen || tilt);
    if (this.following) {
      const nx = seen ? clamp((touch.x - sx) / (innerWidth * 0.36), -1, 1) : touch.tx, ny = seen ? clamp((sy - touch.y) / (innerHeight * 0.42), -1, 1) : touch.ty;
      target.x = 0.95 * nx; target.y = 0.55 * ny; target.r = -0.2 * nx; this.nextLook = t + 0.8;
      if (!was) this.nextFlick = Math.min(this.nextFlick, t + 0.25);
    } else if (live && t > this.nextLook) {
      let n; do { n = (Math.random() * LOOKS.length) | 0; } while (n === this.lastPick);
      if (this.speaking && Math.random() < 0.6) n = 0;
      this.lastPick = n; [target.x, target.y, target.r] = LOOKS[n];
      this.nextLook = t + 1.6 + Math.random() * 3; if (Math.random() < 0.5) this.nextFlick = Math.min(this.nextFlick, t + 0.4);
    }
    if (live && t > this.nextFlick) { this.flickAt = t; this.nextFlick = t + (this.speaking ? 1.1 : 2) + Math.random() * (this.speaking ? 1.4 : 3); }
    if (live && t > this.nextBlink) { this.blinkAt = t; this.nextBlink = t + 2.6 + Math.random() * 3.6; }
    this.lean += ((this.following ? 1 : 0) - this.lean) * (1 - Math.exp(-dt * 3));
    const k = mix(15, 34, this.lean), c = mix(6.6, 9.4, this.lean);                    // quicker when he follows you, still with a little overshoot
    for (const a of ["x", "y", "r"]) { vel[a] += ((target[a] - look[a]) * k - vel[a] * c) * dt; look[a] += vel[a] * dt; }
    hist.push([t, look.x, look.y]); while (hist.length > 2 && hist[0][0] < t - 1.4) hist.shift();
  }
  past(tt) { const h = this.hist; for (let i = h.length - 1; i >= 0; i--) if (h[i][0] <= tt) return h[i]; return h[0] || [0, 0, 0]; }
  face(t, head) {                                     // blink, eyes, tongue
    const bl = t - this.blinkAt < 0.24 && t >= this.blinkAt ? Math.sin(((t - this.blinkAt) / 0.24) * Math.PI) : 0, { look, target } = this;
    head.lids.forEach((l) => { l.rotation.x = -0.62 + 1.9 * bl; });
    head.eyes.forEach((y) => { y.rotation.y = clamp((target.x - look.x) * 0.7 + look.x * 0.22 * this.lean, -0.6, 0.6); y.rotation.x = -clamp((target.y - look.y) * 0.6 + look.y * 0.25 * this.lean, -0.5, 0.5); });         // eyes move first, the head follows
    const ft = (t - this.flickAt) / 0.62, fl = ft > 0 && ft < 1 ? Math.min(1, Math.sin(ft * Math.PI) * 1.6) : 0;
    head.tongue.visible = fl > 0.03; head.tongue.scale.set(1, 1, Math.max(0.05, fl)); head.tongue.rotation.x = fl ? 0.28 * Math.sin(ft * 26) : 0;
  }
}
