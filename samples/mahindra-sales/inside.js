// "Sit inside": take a seat in the real cabin layout, look around, start the car and feel the road.
// The road, the traffic and the driving feel are a simple simulation, not a claim about any car's performance.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { gearOf } from "./screens.js";
const { lerp, clamp, damp } = THREE.MathUtils;
const LANE = 2.6, MAX = 100 / 3.6;

export const SKIES = {
  day: { top: "#3f86cf", bot: "#cfe2ee", sun: "#fff4df", sunI: 2.3, hemi: 1.15, night: 0 },
  evening: { top: "#3a3f78", bot: "#f6a463", sun: "#ffb070", sunI: 1.7, hemi: 0.75, night: 0.4 },
  night: { top: "#04060f", bot: "#131b30", sun: "#8fa6ff", sunI: 0.25, hemi: 0.22, night: 1 },
  rain: { top: "#5b6772", bot: "#a3adb3", sun: "#dfe6ec", sunI: 0.55, hemi: 0.95, night: 0.15 },
};

const PLOTS = [["#9fc75a", "#6f9a3c"], ["#d9c667", "#a8993f"], ["#8bbb55", "#5c8b3a"], ["#c4cf6a", "#8f9c44"]]; // young green to nearly ripe: [rice, soil under it]
const PLOT = (side, z) => PLOTS[(Math.floor(z / 30) + (side > 0 ? 2 : 0) + (side > 0 && z >= 60 ? 1 : 0)) % 4];

/* ---------- a Bengal highway: trees, palms, fields, houses, poles and traffic ---------- */
function tinted(g, hex, vary = 0) {
  const o = g.index ? g.toNonIndexed() : g, n = o.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3), y = o.attributes.position;
  o.computeBoundingBox(); const b = o.boundingBox, h = b.max.y - b.min.y || 1;
  for (let i = 0; i < n; i++) { const k = 1 - vary + vary * 2 * ((y.getY(i) - b.min.y) / h); a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  o.setAttribute("color", new THREE.BufferAttribute(a, 3)); o.deleteAttribute("uv"); return o;
}
const cyl = (r0, r1, h, x, y, z, hex, n = 7) => tinted(new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z), hex);
const box = (w, h, l, x, y, z, hex) => tinted(new THREE.BoxGeometry(w, h, l).translate(x, y, z), hex);
function leafBall(r, x, y, z, hex, seed, q = 13) { const g = new THREE.SphereGeometry(r, q, Math.round(q * 0.7)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + 0.16 * Math.sin(a * 5 / r + seed) * Math.sin(b * 6 / r + seed * 2) * Math.cos(c * 5 / r) + 0.07 * Math.sin(a * 9 / r + b * 7 / r) * Math.sin(c * 9 / r + seed); p.setXYZ(i, a * k, b * k * 0.82, c * k); } g.computeVertexNormals(); g.translate(x, y, z); return tinted(g, hex, 0.38); }
function treeGeo(s, greens) { const L = [cyl(0.16, 0.3, 3, 0, 1.5, 0, "#5a4636")]; for (let i = 0; i < 9; i++) { const a = i * 2.4 + s, q = i < 6 ? 1.45 : 0.6; L.push(leafBall((i < 6 ? 1.2 : 1.3) + 0.28 * Math.sin(s + i * 2), Math.cos(a) * q, 3.3 + (i % 3) * 0.55 + (i > 5 ? 1.1 : 0), Math.sin(a) * q, greens[i % greens.length], s + i)); } return mergeGeometries(L); }
function palmGeo() { const L = [cyl(0.13, 0.22, 8, 0, 4, 0, "#6c5a47")]; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, up = (i % 3) * 0.35 - 0.2, g = new THREE.ConeGeometry(0.62, 1.9, 5); g.scale(1, 1, 0.12); g.rotateX(Math.PI); g.translate(0, 1.15, 0); g.rotateZ(-Math.PI / 2 + up); g.rotateY(a); g.translate(0, 8.1, 0); L.push(tinted(g, i % 2 ? "#4c6e34" : "#5d7f3b", 0.2)); } return mergeGeometries(L); }
function houseGeo(wall, roof) { const L = [box(6, 3, 5, 0, 1.5, 0, wall), box(1, 2, 0.1, 0.8, 1, 2.53, "#5d3f2a"), box(1, 0.9, 0.1, -1.4, 1.7, 2.53, "#31424f"), box(6.3, 0.25, 6, 0, 0.12, 0.3, "#8d857b")]; const g = new THREE.CylinderGeometry(0.01, 4.6, 1.6, 4, 1); g.rotateY(Math.PI / 4); g.scale(1.1, 1, 0.95); g.translate(0, 3.8, 0); L.push(tinted(g, roof)); return mergeGeometries(L); }
function truckGeo(body) { const L = [box(2.3, 1.9, 1.9, 0, 1.75, 2.9, body), box(2.1, 0.75, 0.05, 0, 2.15, 3.87, "#141b22"), box(2.4, 0.45, 0.2, 0, 0.75, 3.85, "#2a2c30"), box(2.4, 1.7, 5.4, 0, 1.95, -0.95, "#8a5a2c"), box(2.45, 0.14, 5.45, 0, 2.85, -0.95, body), box(1.9, 0.3, 7, 0, 0.8, 0, "#1c1d20")]; for (const x of [-1, 1]) for (const z of [2.7, -1.8, -2.9]) { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16); g.rotateZ(Math.PI / 2); g.translate(x, 0.5, z); L.push(tinted(g, "#121214")); } return mergeGeometries(L); }
function carGeo(body) { // a plain small car, no particular make
  const L = [], side = (pts, depth, hex, bevel) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 }); g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2); L.push(tinted(g, hex)); };
  side([[-1.95, 0.36], [1.95, 0.36], [1.98, 0.7], [1.75, 0.84], [0.95, 0.92], [-1.7, 0.95], [-1.95, 0.85]], 1.52, body, 0.08); side([[-1.55, 0.95], [0.95, 0.92], [0.3, 1.4], [-1.05, 1.42]], 1.3, "#12181e", 0.05); side([[-1.02, 1.44], [0.28, 1.42], [0.22, 1.47], [-0.95, 1.49]], 1.22, body, 0.05); L.push(box(1.0, 0.16, 0.05, 0, 0.62, 2.05, "#15171a"));
  for (const x of [-0.8, 0.8]) for (const z of [-1.25, 1.25]) { const t = new THREE.CylinderGeometry(0.33, 0.33, 0.2, 18); t.rotateZ(Math.PI / 2); t.translate(x, 0.33, z); L.push(tinted(t, "#121214")); } return mergeGeometries(L);
}

function farTreeGeo(s, greens) { const L = [cyl(0.18, 0.3, 3, 0, 1.5, 0, "#5a4636", 4)]; for (let i = 0; i < 4; i++) { const a = i * 1.7 + s; L.push(leafBall(1.6, Math.cos(a) * 1.15 * (i < 3), 3.6 + i * 0.5, Math.sin(a) * 1.15 * (i < 3), greens[i % greens.length], s + i, 7)); } return mergeGeometries(L); }
function paddyGeo() { // one clump of rice: six leaning blades, dark at the root and light at the tip
  const p = [], c = [], n = [], root = new THREE.Color("#5d7a30"), tip = new THREE.Color("#f2f5c4"); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4, x = Math.cos(a), z = Math.sin(a), w = 0.035, h = 0.62 + (i % 3) * 0.1, l = 0.1 + (i % 2) * 0.09; p.push(x * 0.03 - z * w, 0, z * 0.03 + x * w, x * 0.03 + z * w, 0, z * 0.03 - x * w, x * l, h, z * l); for (const k of [root, root, tip]) c.push(k.r, k.g, k.b); for (let j = 0; j < 3; j++) n.push(x * 0.25, 0.97, z * 0.25); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g;
}
export function buildCountry(scatter, land, LEN, small) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(1.75, 1.75, 1.6) }), R = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(R(0, a.length))];
  const near = [[], [], []], palms = [], far = [[], []], homes = [[], [], []], poles = [], plots = [], shade = ["#ffffff", "#e6f0d2", "#f4ecc8", "#d5e6cf"];
  for (const side of [-1, 1]) {
    for (let z = R(0, 8); z < LEN; z += R(9, 17)) Math.random() < 0.28 ? palms.push([side * R(10, 17), z, { ry: R(0, 6), s: R(0.8, 1.15) }]) : pick(near).push([side * R(10, 15), z, { ry: R(0, 6), s: R(0.8, 1.35), color: pick(shade) }]);
    for (let i = 0; i < (small ? 60 : 120); i++) pick(far).push([side * R(44, 130), R(0, LEN), { ry: R(0, 6), s: R(1, 2), color: pick(shade) }]); // the tree line behind the fields
    for (let i = 0; i < 14; i++) palms.push([side * R(40, 100), R(0, LEN), { ry: R(0, 6), s: R(0.9, 1.4) }]);
    for (let z = R(20, 60); z < LEN; z += R(50, 90)) pick(homes).push([side * R(20, 27), z, { ry: side * -Math.PI / 2 }]);
    for (let z = 0; z < 120; z += 30) plots.push([side * 39, z + 15, { y: 0.012, color: PLOT(side, z)[1] }]);
  }
  for (let z = 6; z < LEN; z += 40) poles.push([-8.4, z]);
  const add = (geo, items, o) => items.length && scatter.field(land, geo, mat, items, { len: LEN, ...o });
  [treeGeo(1, ["#3f6a2e", "#4f7d36"]), treeGeo(4, ["#355f33", "#47763a", "#5b8a3e"]), treeGeo(7, ["#4a6f2b", "#5c8534"])].forEach((g, i) => add(g, near[i], { sway: 0.0012 }));
  [farTreeGeo(2, ["#41692f", "#54803a"]), farTreeGeo(5, ["#386136", "#4c7a3c"])].forEach((g, i) => add(g, far[i])); add(palmGeo(), palms, { sway: 0.0015 });
  [houseGeo("#e8d9b8", "#8c4a35"), houseGeo("#bcd3cf", "#7d8288"), houseGeo("#e7b9a0", "#6f7479")].forEach((g, i) => add(g, homes[i])); add(mergeGeometries([cyl(0.09, 0.13, 8, 0, 4, 0, "#9a978f"), box(1.5, 0.1, 0.1, 0, 7.4, 0, "#8a877f")]), poles);
  for (let k = 0; k < 3; k++) scatter.field(land, new THREE.PlaneGeometry(60, 29.4, 1, 6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial(), plots, { len: 120, far: 100 + k * 120 }); // three 120 m strips of fields, one behind the other
  // the rice itself: planted in rows, every clump sways in the wind
  const rice = [], row = small ? 0.72 : 0.56, gap = small ? 0.62 : 0.5, wide = small ? 24 : 30; for (const side of [-1, 1]) for (let z = 0; z < 120; z += gap) { if (z % 30 < 0.7) continue; const tint = PLOT(side, z)[0]; for (let x = 9; x < wide; x += row * (1 + (x - 9) * 0.04)) rice.push([side * (x + R(-0.08, 0.08)), z + R(-0.08, 0.08), { ry: R(0, 6), s: R(0.85, 1.25) * (small ? 1.35 : 1.15), color: tint }]); }
  for (let i = rice.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rice[i], rice[j]] = [rice[j], rice[i]]; } // shuffled, so drawing fewer thins the field evenly
  const crops = scatter.field(land, paddyGeo(), mat, rice, { len: 120, far: 100, fade: 30, sway: 0.16, mirror: false, upright: true });
  const lampTex = glowTexture(), traffic = [];
  for (const [geo, z, v, w] of [[truckGeo("#d9722c"), 40, 12, 1.9], [carGeo("#c9cdd2"), 130, 17, 1.3], [truckGeo("#2f6fb0"), 215, 11, 1.9], [carGeo("#a3242c"), 290, 18, 1.3]]) {
    const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); const lamps = [-1, 1].map((s) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); q.position.set(s * w / 2, w > 1.5 ? 0.95 : 0.72, w > 1.5 ? 4 : 2.2); g.add(q); return q; });
    g.visible = false; g.userData = { z, v, lamps }; traffic.push(g);
  }
  return { crops, traffic };
}
function glowTexture() { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,250,235,1)"); r.addColorStop(0.25, "rgba(255,238,205,.55)"); r.addColorStop(1, "rgba(255,230,190,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

/* ---------- sound, made live in the browser ---------- */
function makeSound() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  const ac = new C(), out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = b * 3; }
  const noise = (type, f, q = 0.7) => { const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k).connect(g).connect(out); s.start(); return { k, g: g.gain }; };
  const osc = (type, f = 40) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.value = 0; o.start(); o.connect(g); return { f: o.frequency, g: g.gain, n: g }; };
  const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 220; lp.connect(out);
  const e1 = osc("sawtooth"), e2 = osc("triangle"), e3 = osc("square"); for (const e of [e1, e2, e3]) e.n.connect(lp);
  const h1 = osc("sine"), h2 = osc("sine"); h1.n.connect(out); h2.n.connect(out);
  const road = noise("lowpass", 260), wind = noise("bandpass", 700, 0.5), rain = noise("highpass", 1800, 0.4);
  const horn = ac.createBiquadFilter(); horn.type = "lowpass"; horn.frequency.value = 1500; horn.connect(out); const t1 = osc("sawtooth", 415), t2 = osc("sawtooth", 520); t1.n.connect(horn); t2.n.connect(horn);
  const to = (p, v, k = 0.08) => p.setTargetAtTime(v, ac.currentTime, k);
  return {
    ac, on(v) { if (v) ac.resume(); to(out.gain, v ? 0.75 : 0, 0.05); }, horn(v) { to(t1.g, v ? 0.09 : 0, 0.012); to(t2.g, v ? 0.08 : 0, 0.012); }, sleep() { to(out.gain, 0, 0.05); setTimeout(() => ac.state === "running" && ac.suspend(), 350); },
    set({ on, ev, rpm, kmh, load, wet }) {
      const f = rpm * 1000 / 60 * 2, e = on && !ev ? 1 : 0, s = kmh / 100; to(e1.f, f); to(e2.f, f / 2); to(e3.f, f * 1.5); to(lp.frequency, 130 + rpm * 85 + load * 160); to(e1.g, e * (0.12 + load * 0.1)); to(e2.g, e * 0.2); to(e3.g, e * 0.025);
      const h = on && ev ? 1 : 0; to(h1.f, 180 + kmh * 7); to(h2.f, 271 + kmh * 10.6); to(h1.g, h * (0.006 + 0.016 * s + load * 0.01)); to(h2.g, h * (0.003 + 0.008 * s));
      to(road.g, Math.min(1, s * 1.5) * 0.55); to(road.k.frequency, 160 + kmh * 3.4); to(wind.g, s * s * 0.35); to(rain.g, wet ? 0.5 : 0, 0.3);
    },
  };
}

/* ---------- the mode itself ---------- */
export function createInside({ scene, renderer, world, bend, country, reduced }) {
  const phone = matchMedia("(max-width:700px), (pointer:coarse)").matches;
  const st = { on: false, kmh: 0, steer: 0, rpm: 0, power: 0, night: 0, dist: 0, auto: false };
  const I = { on: false, seat: "driver", sky: "day", wet: false, sound: true, engine: false, gas: false, brake: false, horn: false, v: 0, target: 0, car: null, st, yaw: 0, pitch: -0.2, ty: 0, tp: -0.2, heading: 0.5 };
  const HOME = { driver: phone ? [0.05, -0.27] : [0.1, -0.12], passenger: [-0.2, -0.17], back: [0, -0.1] };
  country.traffic.forEach((g) => world.add(g));

  const spot = new THREE.SpotLight(0xfff1d6, 0, 80, 0.62, 0.55, 1.1); spot.target.position.set(0, -0.6, -26); scene.add(spot, spot.target);
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); sunDisc.scale.setScalar(90); sunDisc.visible = false; scene.add(sunDisc);

  // one rear camera feeds all three mirrors
  const rt = new THREE.WebGLRenderTarget(phone ? 320 : 640, phone ? 100 : 200), rearCam = new THREE.PerspectiveCamera(34, 3.2, 0.3, 300); rearCam.position.set(0, 1.45, 2.6); rearCam.lookAt(0, 0.9, 30);
  const mirrorMat = new THREE.MeshBasicMaterial({ map: rt.texture }); let tick = 0;
  const uvMap = (mesh, f) => { if (mesh.userData.uv) return; const a = mesh.geometry.attributes.uv; for (let i = 0; i < a.count; i++) { const [u, v] = f(a.getX(i), a.getY(i)); a.setXY(i, u, v); } mesh.userData.uv = true; };

  // rain: falling streaks around the car and drops on the windscreen
  const N = phone ? 260 : 520, rp = new Float32Array(N * 6), seeds = Array.from({ length: N }, () => [(Math.random() - 0.5) * 26, Math.random() * 9, -22 + Math.random() * 28]);
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(rp, 3)); const streaks = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xcfdbe4, transparent: true, opacity: 0.32 })); streaks.frustumCulled = false; streaks.visible = false; scene.add(streaks);
  const dropMat = new THREE.PointsMaterial({ map: dropTexture(), size: 0.011, transparent: true, opacity: 0.6, depthWrite: false, color: 0xdfe9f0 }); let drops = null, wipe = 0;

  let sound = null;
  const swap = (car, inn) => { // clear glass and live mirrors only while someone sits inside
    const c = car.cabin; car.look?.(inn); car.glass.visible = car.wind.visible = !inn; c.group.renderOrder = inn ? -2 : 0; car.paint.envMapIntensity = inn ? 0.32 : 0.62; car.paint.clearcoat = inn ? 0.25 : 1; car.paint.specularIntensity = inn ? 0.25 : 0.7;
    for (const m of [c.mirror, ...c.sideMirrors]) { m.userData.old ||= m.material; m.material = inn ? mirrorMat : m.userData.old; }
    uvMap(c.mirror, (u, v) => [0.78 - u * 0.56, 0.12 + v * 0.8]); uvMap(c.sideMirrors[0], (u, v) => [1 - u * 0.36, 0.05 + v * 0.9]); uvMap(c.sideMirrors[1], (u, v) => [0.36 - u * 0.36, 0.05 + v * 0.9]);
    car.wipers.forEach((w) => (w.rotation.z = 0)); if (!inn) { car.bodyG.rotation.set(0, 0, 0); car.bodyG.position.set(0, 0, 0); c.steer.rotation.z = 0; }
  };
  function setCar(car) {
    if (I.car === car) return; if (I.car) swap(I.car, false); I.car = car; if (!car) return; swap(car, true); st.auto = car.spec.cab.lever !== "manual"; st.ev = !!car.spec.ev;
    drops?.geometry.dispose(); drops?.removeFromParent(); const P = []; for (let i = 0; i < (phone ? 260 : 480); i++) { const p = car.K.G((Math.random() * 2 - 1) * 0.92, 0.06 + Math.random() * 0.86, 0.006); P.push(p.x, p.y, p.z); }
    drops = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(P, 3)), dropMat); drops.visible = I.wet; car.bodyG.add(drops); st.on = I.engine; car.cabin.update(9, st);
  }
  const look = (seat = I.seat) => { [I.ty, I.tp] = HOME[seat]; };

  return Object.assign(I, {
    enter(car) { I.on = true; setCar(car); I.seat = "driver"; look(); I.yaw = I.ty; I.pitch = I.tp; I.v = I.target = 0; I.engine = false; world.position.x = LANE; I.n = I.sum = 0; },
    swapCar(car) { I.engine && I.stop(); I.v = I.target = 0; setCar(car); },
    exit() { I.stop(); I.on = false; setCar(null); drops?.removeFromParent(); world.position.x = 0; bend.value = 0; scene.environmentIntensity = 1; spot.intensity = 0; sunDisc.visible = streaks.visible = false; country.traffic.forEach((g) => (g.visible = false)); I.gas = I.brake = I.horn = false; sound?.horn(false); sound?.sleep(); },
    start() { I.engine = true; I.target = 50 / 3.6; I.wake(); }, stop() { I.engine = false; I.target = 0; I.gas = false; },
    wake() { sound ||= makeSound(); sound?.on(I.sound); }, setSound(v) { I.sound = v; if (v) I.wake(); else sound?.on(false); }, setHorn(v) { I.horn = v; if (v) I.wake(); sound?.horn(v); },
    setSeat(s) { I.seat = s; look(); }, setWet(v) { I.wet = v; if (drops) drops.visible = v; }, turn(dx, dy) { const L = I.seat === "back" ? 1.5 : 2.6; I.ty = clamp(I.ty + dx, -L, L); I.tp = clamp(I.tp + dy, -1.05, 0.75); },
    look: () => (I.wet && I.sky !== "night" ? { ...SKIES.rain, ...(I.sky === "evening" ? { hemi: 0.6, night: 0.45, bot: "#8d8a92", top: "#434a5c" } : {}) } : SKIES[I.sky]),
    curve: (d) => 0.00085 * Math.sin(d / 170) + 0.0006 * Math.sin(d / 71 + 1),

    drive(dt) { // speed, revs, bend of the road
      const top = 1 - I.v / MAX, ev = st.ev; let a;
      if (I.brake) { a = -7; I.target = Math.max(0, I.v + a * dt); } else if (I.engine && I.gas) { a = (ev ? 4 : 3.1) * Math.max(0, top) ** 0.6 + 0.02; I.target = I.v; } else a = clamp((I.target - I.v) * 0.7, I.engine ? -2 : -3.2, 2.1);
      I.v = clamp(I.v + a * dt, 0, MAX); if (I.v < 0.05 && I.target < 0.05) I.v = 0; I.a = damp(I.a || 0, I.v === 0 && a < 0 ? 0 : a, 5, dt);
      const kmh = I.v * 3.6, g = +gearOf(kmh) || 1, t = clamp((kmh - (g - 1) * 22) / 22, 0, 1.2), rpm = I.engine ? (g === 1 ? lerp(0.85, 2.7, t) : lerp(1.55, 2.6, t)) + (I.gas ? 0.35 : 0) : 0;
      st.on = I.engine; st.kmh = kmh; st.rpm = damp(st.rpm, rpm, 7, dt); st.power = damp(st.power || 0, I.engine ? clamp(0.06 + Math.max(0, I.a) * 0.2 + kmh / 420, 0, 1) * (I.v > 0 ? 1 : 0) : 0, 6, dt); st.dist += I.v * dt;
      const k = I.curve(st.dist) * clamp(st.dist / 60, 0, 1); bend.value = k; st.steer = damp(st.steer, clamp(k * 170, -0.3, 0.3) * clamp(I.v / 4, 0.25, 1), 5, dt); I.heading += I.v * 2 * k * dt; return I.v;
    },
    frame(dt, t, camera, S, sun) {
      const car = I.car, c = car.cabin, still = reduced ? 0 : 1, sp = I.v / MAX; st.night = S.night; c.update(dt, st); c.light(1 - S.night); scene.environmentIntensity = 1 - S.night * 0.86; c.sky?.color.copy(S.top).lerp(S.bot, 0.35);
      const lat = I.v * I.v * 2 * bend.value, B = car.bodyG, bump = still * sp * (Math.sin(t * 9.1) * 0.5 + Math.sin(t * 15.7 + 1) * 0.3 + Math.sin(t * 23.3) * 0.2), idle = still * (I.engine && !st.ev ? Math.sin(t * 92) * 0.00035 * (1 - sp) : 0);
      B.rotation.x = damp(B.rotation.x, clamp(I.a * 0.0055, -0.035, 0.022) * still, 6, dt); B.rotation.z = damp(B.rotation.z, clamp(lat * 0.012, -0.03, 0.03) * still, 4, dt); B.position.y = bump * 0.006 + idle;
      for (const w of car.wheels) { w.w.rotation.x -= w.sx * I.v * dt / car.spec.tyre; if (w.front) w.st.rotation.y = w.base - st.steer * 0.3; }

      // wipers and rain
      if (I.wet) { wipe = (wipe + dt * 0.72) % 1.35; const q = wipe < 1 ? 0.5 - 0.5 * Math.cos(wipe * Math.PI * 2) : 0; car.wipers.forEach((w) => (w.rotation.z = -q * 1.42)); drops.geometry.setDrawRange(0, Math.floor(drops.geometry.attributes.position.count * clamp(wipe < 0.25 ? 1 - wipe * 3.6 : (wipe - 0.25) * 0.8 + 0.1, 0.1, 1)));
        const half = car.spec.L / 2 + 0.15; seeds.forEach((s, i) => { s[1] -= dt * 11; s[2] += dt * I.v; if (s[1] < 0) { s[1] += 9; s[0] = (Math.random() - 0.5) * 26; } if (s[2] > 6) s[2] -= 28; const inn = Math.abs(s[0]) < 1.05 && Math.abs(s[2]) < half, y = inn ? -5 : s[1]; rp.set([s[0], y, s[2], s[0], y + 0.34, s[2] - I.v * 0.022], i * 6); }); rg.attributes.position.needsUpdate = true;
      } else if (car.wipers[0].rotation.z) { car.wipers.forEach((w) => (w.rotation.z = damp(w.rotation.z, 0, 6, dt))); }
      streaks.visible = I.wet;

      // sun and headlamps
      const az = I.heading + 0.4; sun.position.set(Math.sin(az) * 40, I.sky === "evening" ? 16 : 42, -Math.cos(az) * 40); sunDisc.visible = I.sky !== "night" && !I.wet; sunDisc.material.opacity = I.sky === "evening" ? 0.9 : 0.45; sunDisc.material.color.copy(S.sun); sunDisc.position.set(Math.sin(az) * 330, I.sky === "evening" ? 48 : 190, -Math.cos(az) * 330);
      spot.position.set(0, 0.85, car.front - 0.15); spot.intensity = S.night * 95;
      country.traffic.forEach((g) => { const u = g.userData; g.visible = true; u.z += (I.v + u.v) * dt; if (u.z > 40) { u.z = -280 - Math.random() * 90; u.v = 10 + Math.random() * 8; } g.position.set(LANE - 0.1 + bend.value * u.z * u.z, 0, u.z); g.rotation.y = Math.atan(2 * bend.value * u.z); const k = 0.25 + S.night * 1.7; u.lamps.forEach((q) => { q.scale.setScalar(k); q.material.opacity = 0.35 + S.night * 0.65; }); });

      // where the eyes are, and how the head follows the body
      const e = c.eyes[I.seat], k = reduced ? 1 : 1 - Math.exp(-dt * 9); I.yaw += (I.ty - I.yaw) * k; I.pitch += (I.tp - I.pitch) * k;
      I.eye = I.eye && I.eyeCar === car ? I.eye.lerp(e, 1 - Math.exp(-dt * 6)) : e.clone(); I.eyeCar = car;
      B.updateWorldMatrix(true, false); camera.position.copy(I.eye).add(new THREE.Vector3(clamp(lat * 0.006, -0.02, 0.02) * -still, 0, clamp(I.a * 0.004, -0.02, 0.012) * still)).applyMatrix4(B.matrixWorld);
      const turnIn = I.seat === "driver" ? st.steer * -0.12 * clamp(1 - Math.abs(I.yaw) * 1.4, 0, 1) * still : 0; camera.rotation.set(I.pitch + B.rotation.x * 0.4, I.yaw + turnIn, B.rotation.z * 0.45, "YXZ");
      sound?.set({ on: I.engine, ev: st.ev, rpm: st.rpm || 0.85, kmh: st.kmh, load: I.gas ? 1 : clamp(I.a, 0, 1) * 0.6, wet: I.wet });
    },
    mirrors(root) { if (++tick % (phone ? 4 : 3)) return; root.visible = false; const wet = streaks.visible; streaks.visible = false; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; rearCam.position.z = I.car.spec.L / 2 + 0.3; renderer.setRenderTarget(rt); renderer.render(scene, rearCam); renderer.setRenderTarget(null); renderer.toneMapping = tm; root.visible = true; streaks.visible = wet; },
    pace(dt) { // slower graphics chips get a slightly softer picture instead of a jerky one
      if (dt > 0.2) return; I.n = (I.n || 0) + 1; I.sum = (I.sum || 0) + dt; if (I.n < 45) return; const avg = I.sum / I.n; I.n = I.sum = 0; const r = renderer.getPixelRatio(), low = phone ? 0.8 : 0.62; const crop = country.crops; if (avg > 0.034 && crop.count > crop.userData.full * 0.3) crop.count = Math.floor(crop.count * 0.62); else if (avg > 0.027 && r > low) { renderer.setPixelRatio(Math.max(low, r * (avg > 0.045 ? 0.72 : 0.85))); }
    },
    fov: (aspect) => (aspect < 0.8 ? 82 : aspect < 1.2 ? 72 : 62),
  });
}
function dropTexture() { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"), r = g.createRadialGradient(13, 12, 1, 16, 16, 14); r.addColorStop(0, "rgba(255,255,255,.95)"); r.addColorStop(0.45, "rgba(200,215,225,.35)"); r.addColorStop(0.85, "rgba(120,140,155,.5)"); r.addColorStop(1, "rgba(120,140,155,0)"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }
