// Cartoon people for the sales site, sculpted in code: Anirban's avatar, plus generic customers for the delivery scenes.
// A person stands with feet at y = 0 and faces +z. Units are metres.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DOWN = V(0, -1, 0);
const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

/* a smooth tube through oval rings: [y, half width, half depth, z offset]; the seam sits at the back */
function loft(rings, seg = 32, sub = 5, square = 2.3) {
  const pts = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const r = [rings[Math.max(0, i - 1)], rings[i], rings[i + 1], rings[Math.min(rings.length - 1, i + 2)]];
    for (let s = 0; s < sub; s++) pts.push([0, 1, 2, 3].map((k) => cat(r[0][k] || 0, r[1][k] || 0, r[2][k] || 0, r[3][k] || 0, s / sub)));
  }
  pts.push([0, 1, 2, 3].map((k) => rings.at(-1)[k] || 0));
  const pos = [], uv = [], idx = [], e = 2 / square;
  pts.forEach(([y, w, d, z]) => {
    for (let j = 0; j <= seg; j++) {
      const a = -Math.PI / 2 + (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(Math.sign(c) * Math.abs(c) ** e * w, y, Math.sign(s) * Math.abs(s) ** e * d + z);
      uv.push(j / seg, y);
    }
  });
  const up = pts.at(-1)[0] > pts[0][0], n = seg + 1;
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * n + j, b = a + 1, c = a + n, d = c + 1;
    up ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; // weld the seam
  for (let i = 0; i < pts.length; i++) {
    const v = V().fromBufferAttribute(N, i * n).add(V().fromBufferAttribute(N, i * n + seg)).normalize();
    N.setXYZ(i * n, v.x, v.y, v.z); N.setXYZ(i * n + seg, v.x, v.y, v.z);
  }
  return g;
}
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

function blob(rx, ry, rz, shape, seg = 28) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)), p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); shape?.(v); p.setXYZ(i, v.x * rx, v.y * ry, v.z * rz); }
  g.computeVertexNormals();
  return g;
}
const tube = (pts, r, n = 20) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, 8);

function checks(base, a, b) { // woven check shirt
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  g.globalAlpha = 0.55; g.fillStyle = a; g.fillRect(0, 0, 9, 64); g.fillRect(0, 0, 64, 9);
  g.fillStyle = b; g.fillRect(32, 0, 7, 64); g.fillRect(0, 32, 64, 7);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 17); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const mat = (color, roughness = 0.75, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.55, ...more });

/**
 * width: 1 is Anirban's own broad build; customers use less.
 * Returns { group, pose(name), hold(left, right), jacket(on), update(t, dt) }.
 */
export function buildPerson({
  width = 1, height = 1, skin = 0x9a6440, shirt = 0xf1ecf3, check = null, trousers = 0x2f4f7d, shoes = 0x35261d, hair = 0x15110f,
  glasses = false, moustache = false, goatee = false, lanyard = false, longSleeves = false, seed = 7,
} = {}) {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body); group.scale.setScalar(height);
  const w = (n) => n * width, d = (n) => n * (0.55 + 0.45 * width);
  const add = (geo, m, parent = body, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const skinM = mat(skin, 0.62), hairM = mat(hair, 0.72), black = mat(0x121214, 0.35), denim = mat(trousers, 0.9), shoeM = mat(shoes, 0.45);
  const cloth = mat(check ? 0xffffff : shirt, 0.85, check ? { map: checks(...check) } : {});
  const plain = mat(shirt, 0.85), olive = mat(0x2e3021, 0.85);

  /* ---- torso, belt, legs ---- */
  const TORSO = [[0.9, w(0.2), d(0.158), 0.004], [0.98, w(0.222), d(0.188), 0.02], [1.08, w(0.23), d(0.198), 0.028], [1.18, w(0.227), d(0.182), 0.018],
    [1.28, w(0.224), d(0.16), 0.004], [1.36, w(0.21), d(0.135), -0.006], [1.42, w(0.158), d(0.11), -0.01], [1.465, 0.088, 0.086, -0.004], [1.485, 0.074, 0.076, 0]];
  const front = (y) => { // z of the shirt front at a height
    for (let i = 0; i < TORSO.length - 1; i++) if (y <= TORSO[i + 1][0]) { const [a, b] = [TORSO[i], TORSO[i + 1]], t = smooth(y, a[0], b[0]); return a[2] + a[3] + (b[2] + b[3] - a[2] - a[3]) * t; }
    return 0.08;
  };
  const torso = new THREE.Group(); body.add(torso);
  add(loft(TORSO, 40), cloth, torso);
  const placket = add(new THREE.PlaneGeometry(0.03, 0.5, 1, 24), plain, torso, 0, 1.17, 0), pp = placket.geometry.attributes.position;
  for (let i = 0; i < pp.count; i++) pp.setZ(i, front(pp.getY(i) + 1.17) + 0.004);
  placket.geometry.computeVertexNormals();
  for (let i = 0; i < 5; i++) add(blob(0.0065, 0.0065, 0.003, null, 10), mat(0xf7f4ee, 0.4), torso, 0, 1.0 + i * 0.09, front(1.0 + i * 0.09) + 0.006);
  for (const s of [-1, 1]) { // collar wings
    const c = add(new RoundedBoxGeometry(0.082, 0.05, 0.012, 2, 0.005), cloth, torso, s * 0.045, 1.458, 0.084); c.rotation.set(-0.5, s * 0.55, s * -0.62);
  }
  const band = add(new THREE.CylinderGeometry(0.076, 0.088, 0.05, 28, 1, true, 0.45, Math.PI * 2 - 0.9), cloth, torso, 0, 1.478, 0); band.material = cloth.clone(); band.material.side = THREE.DoubleSide;
  add(loft([[0.755, w(0.05), d(0.07), 0], [0.785, w(0.13), d(0.115), 0], [0.83, w(0.196), d(0.145), 0], [0.88, w(0.207), d(0.163), 0], [0.93, w(0.203), d(0.163), 0.004]], 32), denim);
  add(loft([[0.893, w(0.208), d(0.167), 0.004], [0.897, w(0.212), d(0.171), 0.004], [0.927, w(0.212), d(0.171), 0.006], [0.931, w(0.206), d(0.166), 0.006]], 32, 2), mat(0x3a2417, 0.5));
  add(new RoundedBoxGeometry(0.045, 0.036, 0.01, 2, 0.004), mat(0xc9a24a, 0.3, { metalness: 0.9 }), body, 0, 0.912, d(0.171) + 0.008);

  const legs = [-1, 1].map((s) => {
    const leg = new THREE.Group(); leg.position.set(s * w(0.1), 0.83, 0); body.add(leg);
    add(loft([[0.045, w(0.09), d(0.13)], [0, w(0.103), d(0.142)], [-0.15, w(0.099), d(0.122)], [-0.36, w(0.084), d(0.096)], [-0.52, w(0.078), d(0.09), -0.006], [-0.7, w(0.07), d(0.082)], [-0.755, w(0.074), d(0.088)]], 24), denim, leg);
    const shoe = add(blob(0.052, 0.045, 0.135, (v) => { if (v.y < -0.35) v.y = -0.35; if (v.z > 0) v.y *= 1 - 0.3 * v.z; }), shoeM, leg, s * 0.008, -0.79, 0.045); shoe.rotation.y = s * 0.14;
    return leg;
  });

  /* ---- arms: two straight bones, placed by where the hand should be ---- */
  const A = 0.275, B = 0.255;
  const arms = [-1, 1].map((s) => {
    const up = new THREE.Group(), lo = new THREE.Group(), hand = new THREE.Group(); body.add(up, lo); lo.add(hand); hand.position.y = -B;
    const k = 0.75 + 0.25 * width;
    add(blob(0.073 * k, 0.07 * k, 0.074 * k), cloth, up);
    add(loft([[0.01, 0.071 * k, 0.073 * k], [-0.1, 0.071 * k, 0.072 * k], [-0.2, 0.069 * k, 0.07 * k], [-0.215, 0.066 * k, 0.067 * k]], 20), cloth, up);
    add(loft([[-0.12, 0.056 * k, 0.056 * k], [-A, 0.047 * k, 0.047 * k]], 18), longSleeves ? cloth : skinM, up);
    add(blob(0.048 * k, 0.05 * k, 0.048 * k), longSleeves ? cloth : skinM, lo);
    add(loft([[0, 0.048 * k, 0.048 * k], [-0.09, 0.049 * k, 0.047 * k], [-B + 0.02, 0.032 * k, 0.028 * k], [-B - 0.012, 0.03 * k, 0.022 * k]], 18), longSleeves ? cloth : skinM, lo);
    // hand: palm, four fingers, thumb
    add(blob(0.036, 0.045, 0.02), skinM, hand, 0, -0.03, 0);
    for (let f = 0; f < 4; f++) { const g = add(new THREE.CapsuleGeometry(0.0095, 0.045 - Math.abs(f - 1.4) * 0.006, 4, 8), skinM, hand, (f - 1.5) * 0.0175, -0.083, 0.004); g.rotation.z = (f - 1.5) * 0.07; }
    const th = add(new THREE.CapsuleGeometry(0.0105, 0.035, 4, 8), skinM, hand, -s * 0.04, -0.04, 0.006); th.rotation.z = -s * 0.7;
    const coat = new THREE.Group(), coat2 = new THREE.Group(); up.add(coat); lo.add(coat2);
    add(blob(0.094, 0.09, 0.09), olive, coat);
    add(loft([[0.01, 0.09, 0.088], [-0.14, 0.083, 0.083], [-A, 0.071, 0.071]], 20), olive, coat); add(blob(0.072, 0.072, 0.072), olive, coat2);
    add(loft([[0, 0.071, 0.071], [-0.12, 0.066, 0.064], [-B + 0.03, 0.05, 0.048], [-B + 0.012, 0.043, 0.041]], 20), olive, coat2);
    if (glasses && s === 1) { const wt = add(new THREE.TorusGeometry(0.034, 0.007, 8, 24), black, lo, 0, -B + 0.03, 0); wt.rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 20), mat(0xd8dade, 0.25, { metalness: 0.8 }), lo, s * 0.037, -B + 0.03, 0).rotation.z = Math.PI / 2; }
    return { s, up, lo, hand, coat: [coat, coat2], S: V(s * (w(0.2) - 0.004), 1.345, -0.008), now: V(s * 0.3, 0.85, 0.05), want: V(s * 0.3, 0.85, 0.05), twist: 0, twistWant: 0 };
  });
  const E = V(), dir = V(), pole = V();
  function solve(a) {
    dir.subVectors(a.now, a.S); const D = clamp(dir.length(), 0.12, A + B - 0.004); dir.normalize();
    const x = (A * A - B * B + D * D) / (2 * D), h = Math.sqrt(Math.max(0, A * A - x * x));
    pole.set(a.s * 0.55, -0.75, -0.45).addScaledVector(dir, -pole.dot(dir)).normalize();
    E.copy(a.S).addScaledVector(dir, x).addScaledVector(pole, h);
    a.up.position.copy(a.S); a.up.quaternion.setFromUnitVectors(DOWN, pole.subVectors(E, a.S).normalize());
    a.lo.position.copy(E); a.lo.quaternion.setFromUnitVectors(DOWN, pole.copy(a.S).addScaledVector(dir, D).sub(E).normalize());
    a.hand.rotation.y = a.twist;
  }

  /* ---- olive winter jacket, worn in the December deliveries ---- */
  const coat = new THREE.Group(); body.add(coat);
  add(loft([[0.86, w(0.224), d(0.184), 0.004], [0.88, w(0.236), d(0.198), 0.006], ...TORSO.slice(1, 7).map(([y, a, b, z]) => [y, a + 0.018, b + 0.02, z]), [1.475, 0.112, 0.112, -0.012]], 40), olive, coat);
  add(new THREE.TorusGeometry(0.098, 0.03, 10, 28), olive, coat, 0, 1.475, -0.018).rotation.x = Math.PI / 2 - 0.25;
  const zip = add(new THREE.PlaneGeometry(0.014, 0.54, 1, 24), mat(0x1c1d15, 0.5), coat, 0, 1.16, 0), zp = zip.geometry.attributes.position;
  for (let i = 0; i < zp.count; i++) zp.setZ(i, front(zp.getY(i) + 1.16) + 0.024);

  /* ---- head ---- */
  const head = new THREE.Group(); head.position.set(0, 1.475, 0); body.add(head);
  add(loft([[-0.06, 0.07, 0.07, -0.004], [0, 0.064, 0.064, 0], [0.07, 0.066, 0.068, 0.006]], 24), skinM, head);
  const H = new THREE.Group(); H.position.set(0, 0.165, 0.012); H.scale.setScalar(1.16); head.add(H);
  const full = clamp((width - 0.7) / 0.3, 0, 1); // fuller cheeks and jaw on a broader person
  const faceGeo = blob(0.112 + 0.006 * full, 0.148, 0.124, (v) => {
    const low = Math.exp(-((v.y + 0.45) ** 2) / 0.09);
    v.x *= 1 + low * (0.02 + 0.1 * full); if (v.z > 0) v.z *= 1 + low * 0.03;
    if (v.y < -0.75) v.y = -0.75 + (v.y + 0.75) * 0.75;
  }, 48);
  const col = new Float32Array(faceGeo.attributes.position.count * 3), fp = faceGeo.attributes.position, base = new THREE.Color(1, 1, 1), beard = new THREE.Color(0.62, 0.6, 0.62);
  for (let i = 0; i < fp.count; i++) { // a light shaved shadow on the jaw, a little warmth on the cheeks
    const y = fp.getY(i) / 0.148, z = fp.getZ(i) / 0.124, c = base.clone().lerp(beard, (moustache ? 0.55 : 0.2) * smooth(-y, 0.42, 0.75) * smooth(z, -0.35, 0.25));
    col.set([c.r, c.g, c.b], i * 3);
  }
  faceGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  add(faceGeo, mat(skin, 0.58, { vertexColors: true }), H);
  const fz = (x, y) => { // how far the face comes forward at (x, y)
    const v = y / 0.148, low = Math.exp(-((v + 0.45) ** 2) / 0.09), u = x / ((0.112 + 0.006 * full) * (1 + low * (0.02 + 0.1 * full)));
    return 0.124 * (1 + low * 0.03) * Math.sqrt(Math.max(0, 1 - u * u - v * v));
  };
  const white = mat(0xf7f3ec, 0.25), iris = mat(0x2a1710, 0.2), lipM = mat(new THREE.Color(skin).lerp(new THREE.Color(0x8c3b3b), 0.42), 0.55);
  const lids = [];
  for (const s of [-1, 1]) {
    const ear = add(blob(0.013, 0.031, 0.021), skinM, H, s * (0.115 + 0.01 * full), -0.002, -0.006); ear.rotation.set(0.1, s * 0.35, s * -0.12);
    add(blob(0.0195, 0.0125, 0.012), white, H, s * 0.043, 0.014, 0.107);
    add(blob(0.0092, 0.0092, 0.005, null, 16), iris, H, s * 0.042, 0.0135, 0.1165);
    add(blob(0.0024, 0.0024, 0.002, null, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), H, s * 0.042 + 0.0032, 0.0172, 0.1212);
    const lid = new THREE.Group(); lid.position.set(s * 0.043, 0.014, 0.106); H.add(lid); lids.push(lid);
    add(blob(0.0212, 0.0145, 0.0138, (v) => { if (v.y < 0) v.y = 0; }), skinM, lid);
    const brow = add(blob(0.028, 0.0062, 0.008, (v) => { v.y -= v.x * v.x * 0.9; v.y *= 1 - 0.35 * s * v.x; }), hairM, H, s * 0.046, 0.052, 0.109); brow.rotation.set(-0.2, s * 0.3, s * -0.06);
    add(blob(0.0105, 0.009, 0.0125), skinM, H, s * 0.0145, -0.031, 0.123);
  }
  add(blob(0.0185, 0.03, 0.021, (v) => { v.x *= 1 - 0.35 * v.y; }), skinM, H, 0, -0.018, 0.125);
  add(tube([-0.036, -0.018, 0, 0.018, 0.036].map((x) => { const y = -0.0755 + 8.5 * x * x; return [x, y, fz(x, y) + 0.0005]; }), 0.003), mat(0x4a201c, 0.6), H);
  add(blob(0.021, 0.006, 0.008), lipM, H, 0, -0.0835, fz(0, -0.0835) - 0.002);
  if (moustache) for (const s of [-1, 1]) {
    const m = add(blob(0.0265, 0.0088, 0.0085, (v) => { const q = s * v.x; v.y *= q > 0 ? 1 - 0.55 * q : 1; v.y -= q > 0 ? 0.55 * q * q : 0; }), hairM, H, s * 0.0205, -0.0555, fz(0.0205, -0.0555) + 0.001); m.rotation.y = s * 0.3;
  }
  if (goatee) { // short chin beard, hugging the chin
    const g = blob(0.019, 0.013, 0.004, null, 24), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i) - 0.111; q.setXYZ(i, x, y, fz(x, y) + q.getZ(i) * 0.7 - 0.0004); }
    g.computeVertexNormals(); add(g, mat(0x3a261c, 0.95), H);
  }

  /* hair: a cap with a real hairline, then swept tufts on top */
  const rnd = seeded(seed);
  const line = (v) => (v.z > 0.25 ? 0.5 - 0.08 * Math.abs(v.x) : v.z > -0.15 ? THREE.MathUtils.lerp(0.02, 0.5, smooth(v.z, -0.15, 0.3)) : THREE.MathUtils.lerp(-0.42, 0.02, smooth(v.z, -0.65, -0.15)));
  add(blob(0.1235, 0.152, 0.1305, (v) => {
    const o = smooth(v.y - line(v), -0.06, 0.1); v.multiplyScalar(0.9 + 0.155 * o + 0.05 * o * Math.max(0, v.y));
  }, 56), hairM, H);
  const tuft = blob(0.0205, 0.031, 0.0185, (v) => { if (v.y > 0) { v.x *= 1 - 0.22 * v.y; v.z *= 1 - 0.22 * v.y; } v.x += 0.5 * v.y * v.y; }, 14);
  const tufts = new THREE.InstancedMesh(tuft, hairM, 150), o = new THREE.Object3D();
  for (let i = 0; i < 150; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 150) * 0.9, x = Math.cos(a) * r, z = Math.sin(a) * r - 0.03, y = Math.sqrt(Math.max(0.05, 1 - x * x - z * z));
    o.position.set(x * 0.119, y * 0.15 + 0.004, z * 0.126);
    o.up.set(0, 0, 1); o.quaternion.setFromUnitVectors(V(0, 1, 0), V(x * 0.5 + 0.75 + (rnd() - 0.5) * 0.9, y * 0.75, z * 0.5 + 0.3 + (rnd() - 0.5) * 0.9).normalize());
    o.scale.setScalar(y < 0.5 ? 0.5 : 0.72 + rnd() * 0.4); o.updateMatrix(); tufts.setMatrixAt(i, o.matrix);
  }
  H.add(tufts);

  if (glasses) { // black rectangular frames
    const rr = (W, HH, r) => { const s = new THREE.Shape(), x = W / 2, y = HH / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
    const outer = rr(0.071, 0.047, 0.012); outer.holes.push(rr(0.0615, 0.0375, 0.009));
    const rim = new THREE.ExtrudeGeometry(outer, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, curveSegments: 8 });
    const lens = new THREE.MeshPhysicalMaterial({ color: 0xdfeaf5, transparent: true, opacity: 0.13, roughness: 0.05, clearcoat: 1, depthWrite: false });
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 0.0425, 0.013, 0.1335); g.rotation.y = s * 0.13; H.add(g);
      add(rim, black, g); add(new THREE.ShapeGeometry(rr(0.06, 0.036, 0.009)), lens, g, 0, 0, 0.002);
      const arm = add(new THREE.BoxGeometry(0.004, 0.0075, 0.13), black, H, s * (0.099 + 0.007 * full), 0.021, 0.066); arm.rotation.y = s * -0.36;
    }
    add(new RoundedBoxGeometry(0.02, 0.006, 0.006, 2, 0.002), black, H, 0, 0.021, 0.138);
  }
  if (lanyard) {
    const tag = new THREE.Group(); torso.add(tag); body.userData.tag = tag;
    const red = mat(0x9c1b26, 0.8), card = front(1.13) + 0.014;
    for (const s of [-1, 1]) add(tube([[s * 0.078, 1.475, 0.03], [s * 0.072, 1.42, front(1.42) + 0.006], [s * 0.045, 1.3, front(1.3) + 0.009], [0, 1.185, front(1.185) + 0.009]], 0.0036), red, tag);
    const id = add(new RoundedBoxGeometry(0.062, 0.084, 0.004, 2, 0.002), mat(0xece9e2, 0.5), tag, 0, 1.14, card); id.rotation.x = 0.06;
    add(new THREE.BoxGeometry(0.062, 0.018, 0.002), red, id, 0, 0.032, 0.003); add(blob(0.012, 0.014, 0.001, null, 12), skinM, id, 0, 0.002, 0.003);
  }

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.32, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.015; shadow.scale.set(1, 0.75, 1); group.add(shadow);

  /* ---- acting ---- */
  let name = "idle", bias = 0;
  const [R, L] = arms, set = (a, x, y, z, twist = 0) => { a.want.set(x, y, z); a.twistWant = twist; };
  const api = {
    group, head, arms,
    pose(n) { name = n; return api; },
    look(yaw) { bias = yaw; return api; },
    hold(l, r) { name = "hold"; if (l) set(L, l.x, l.y, l.z, 1.2); else set(L, w(0.27), 0.86, 0.06); if (r) set(R, r.x, r.y, r.z, -1.2); else set(R, -w(0.27), 0.86, 0.06); return api; },
    jacket(on) { coat.visible = on; if (body.userData.tag) body.userData.tag.visible = !on; arms.forEach((a) => a.coat.forEach((c) => (c.visible = on))); return api; },
    snap() { arms.forEach((a) => { a.now.copy(a.want); a.twist = a.twistWant; }); return api; },
    update(t, dt = 0.016) {
      const x = w(0.27) + 0.03;
      if (name !== "hold") { set(L, x, 0.85, 0.06, 0.9); set(R, -x, 0.85, 0.06, -0.9); }
      if (name === "wave") set(R, -(w(0.2) + 0.2 + Math.sin(t * 7) * 0.075), 1.71, 0.16, 0);
      if (name === "present") set(R, -(w(0.2) + 0.42), 1.24 + Math.sin(t * 1.6) * 0.025, 0.16, -0.5);
      if (name === "offer") set(R, -0.12, 1.2 + Math.sin(t * 2) * 0.012, 0.46, 0);
      const k = 1 - Math.exp(-dt * 9);
      for (const a of arms) { a.now.lerp(a.want, name === "wave" && a === R ? Math.min(1, k * 2.5) : k); a.twist += (a.twistWant - a.twist) * k; solve(a); }
      const br = Math.sin(t * 1.7 + seed); torso.scale.set(1 + br * 0.004, 1, 1 + br * 0.008); coat.scale.copy(torso.scale);
      head.rotation.set(Math.sin(t * 0.9 + seed) * 0.025, bias + Math.sin(t * 0.55 + seed) * 0.09, Math.sin(t * 0.7) * 0.025 + (name === "wave" ? 0.06 : 0));
      const bl = (t * 0.27 + seed * 0.13) % 1, shut = bl > 0.965 ? Math.sin(((bl - 0.965) / 0.035) * Math.PI) : 0;
      lids.forEach((l) => { l.scale.y = 1; l.rotation.x = -0.62 + shut * 1.25; });
      body.rotation.z = Math.sin(t * 0.8) * 0.008; legs[0].rotation.z = -0.03; legs[1].rotation.z = 0.03;
    },
  };
  api.jacket(false).snap().update(0, 1);
  return api;
}

/* Anirban's own look, in one place */
export const buildAnirban = () => buildPerson({
  width: 1, height: 1.03, skin: 0x7f5034, shirt: 0xe4dfe8, check: ["#e6e1ea", "#75659a", "#a8788d"], trousers: 0x22395c, shoes: 0x2f211a,
  glasses: true, moustache: true, goatee: true, lanyard: true, seed: 11,
});

/* ---------- things people hold ---------- */
export function buildProps() {
  const metal = mat(0xd5d8dc, 0.25, { metalness: 0.9 }), dark = mat(0x2a2b33, 0.45), grey = mat(0x8d9099, 0.5);
  const mesh = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };

  // giant key: round head, long blade (Thar day)
  const key = new THREE.Group();
  mesh(new RoundedBoxGeometry(0.46, 0.3, 0.05, 5, 0.024), grey, key, 0.26, 0, 0); mesh(new RoundedBoxGeometry(0.4, 0.24, 0.06, 5, 0.028), dark, key, 0.26, 0, 0);
  mesh(new RoundedBoxGeometry(0.09, 0.09, 0.02, 3, 0.009), grey, key, 0.18, 0, 0.032); mesh(new RoundedBoxGeometry(0.09, 0.09, 0.02, 3, 0.009), grey, key, 0.3, 0, 0.032);
  mesh(new THREE.TorusGeometry(0.05, 0.014, 10, 24), metal, key, 0.52, 0, 0);
  mesh(new THREE.BoxGeometry(0.56, 0.075, 0.022), metal, key, -0.22, 0, 0);
  for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.045, 0.03 + (i % 2) * 0.018, 0.022), metal, key, -0.46 + i * 0.085, -0.048, 0);

  // giant fob: a big quilted plate that says congratulations (Scorpio Classic day)
  const fob = new THREE.Group(), c = document.createElement("canvas"); c.width = 768; c.height = 432;
  const g = c.getContext("2d"); g.fillStyle = "#24222d"; g.fillRect(0, 0, 768, 432); g.strokeStyle = "#3b3847"; g.lineWidth = 5;
  for (let i = -12; i < 26; i++) { g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48 + 432, 432); g.moveTo(i * 48, 432); g.lineTo(i * 48 + 432, 0); g.stroke(); }
  g.fillStyle = "#f2b632"; g.textAlign = "center"; g.font = "700 104px Oswald, Arial Narrow, sans-serif"; g.fillText("NEW KEYS", 384, 210);
  g.fillStyle = "#f4efe6"; g.font = "500 46px Oswald, Arial Narrow, sans-serif"; g.fillText("WELCOME HOME", 384, 296);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  mesh(new RoundedBoxGeometry(0.86, 0.47, 0.05, 5, 0.024), grey, fob); mesh(new THREE.PlaneGeometry(0.78, 0.4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), fob, 0, 0, 0.027);

  // gift bag with rope handles
  const bag = new THREE.Group(); mesh(new RoundedBoxGeometry(0.33, 0.27, 0.12, 2, 0.006), mat(0x23242b, 0.7), bag, 0, -0.22, 0);
  mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0xf2b632, roughness: 0.5 }), bag, 0, -0.21, 0.062).rotation.z = Math.PI / 4;
  for (const z of [-0.035, 0.035]) mesh(tube([[-0.07, -0.09, z], [-0.05, -0.015, z * 0.5], [0, 0.012, 0], [0.05, -0.015, z * 0.5], [0.07, -0.09, z]], 0.005), mat(0x111114, 0.8), bag);

  // small key ring for "this seat is yours"
  const small = new THREE.Group(); mesh(new THREE.TorusGeometry(0.022, 0.003, 8, 20), metal, small, 0, -0.02, 0);
  mesh(new RoundedBoxGeometry(0.036, 0.062, 0.014, 3, 0.006), dark, small, 0, -0.074, 0); mesh(new RoundedBoxGeometry(0.012, 0.05, 0.004, 1, 0.001), metal, small, 0, -0.125, 0);

  // balloons tied to the bonnet
  const balloons = new THREE.Group(), balls = [[0, 0.17, 0], [-0.17, -0.05, 0.03], [0.17, -0.05, 0.03], [0.01, 0, 0.13]].map(([x, y, z], i) => {
    const b = mesh(blob(i === 3 ? 0.085 : 0.145, i === 3 ? 0.09 : 0.158, i === 3 ? 0.085 : 0.145, (v) => { if (v.y < -0.6) { v.x *= 0.8; v.z *= 0.8; } }), new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1 }), balloons, x, y, z);
    mesh(tube([[x, y - 0.14, z], [x * 0.6, -0.32, 0.05], [x * 0.9, -0.52, 0.04]], 0.003), mat(0xe9a6b4, 0.8), balloons); return b;
  });
  return { key, fob, bag, small, balloons, tint(list) { balls.forEach((b, i) => { b.visible = !!list[i]; if (list[i]) b.material.color.set(list[i]); }); } };
}
