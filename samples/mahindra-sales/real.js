/* Real 3D models by artists on Sketchfab, used under CC BY 4.0 (names, links and changes are in the page footer).
   The outside of the car is the artist's model. When you sit inside, the hand-built car with its cabin takes over.
   Changed for this page: wheels separated so they turn, paint made changeable, plates and maker badges removed, files made small. */
import * as THREE from "three";

export const REAL = {
  "thar-roxx": { by: "ansari_studios", title: "Mahindra - Thar Roxx", url: "https://sketchfab.com/3d-models/mahindra-thar-roxx-f85210fe98774b7fab1199d8ee151ead", plates: [[0.605, -2.196, 0.42], [0.555, 1.925, 0.42]] },
  thar: { by: "MB_Mahesh", title: "THAR 4X4", url: "https://sketchfab.com/3d-models/thar-4x4-66ee970b18014c98a1750064b65657b0", mirrors: [0.99, 1.2, -0.42, "dark"], well: [0.5, 1.3], plates: [[0.62, -2.0, 0.42]] },
  "bolero-neo": { by: "Gouravsuthar", title: "Tuv 300 and Bolero neo", url: "https://sketchfab.com/3d-models/tuv-300-and-bolero-neo-9c535f8ff7974d948eb9bd80ace73434", well: [0.42, 1.3], plates: [[0.6, -1.95, 0.44]] },
  classic: { by: "Gouravsuthar", title: "Scorpio (high poly)", url: "https://sketchfab.com/3d-models/scorpio-high-poly-72d817ff5bb5467a9a4af5b8bcec3049", mirrors: [0.93, 1.27, -0.6, "paint"], plates: [[0.62, -2.2, 0.44], [0.93, 2.06, 0.44]] },
  xuv3xo: { by: "@ShreyanshChaurasia_12", title: "XUV 3XO", url: "https://sketchfab.com/3d-models/xuv-3xo-816995d6c3454462b62c8c44ea39ae65", skin: true, well: [0.412, 1.76], plates: [[0.47, -2.012, 0.44], [0.95, 1.972, 0.46]] },
};
const dir = new URL("./real/", import.meta.url).href, cache = new Map(), std = (color, roughness, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide, ...more });

async function read(id) {
  const r = await fetch(dir + id + ".bin"); if (!r.ok) throw new Error(r.status);
  const buf = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const tex = async (f, srgb) => { const t = await new THREE.TextureLoader().loadAsync(dir + f); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const maps = REAL[id].skin ? await Promise.all([tex(id + ".webp", true), tex(id + "-paint.webp")]) : null;
  return { head, buf, at: 4 + n, maps };
}
/** the model file, fetched once; null when it cannot be had, and then the hand-built body stays */
export function loadReal(id) {
  if (!REAL[id] || typeof DecompressionStream === "undefined") return Promise.resolve(null);
  if (!cache.has(id)) cache.set(id, read(id).catch(() => { cache.delete(id); return null; }));
  return cache.get(id);
}

let M = null;
const mats = (MAT) => (M ||= {
  plastic: std(0x1b1c1e, 0.7), dark: std(0x101113, 0.35, 0.3), grey: std(0x24262a, 0.55, 0.1), silver: std(0x8d9196, 0.45, 0.6), satin: std(0xa9adb2, 0.35, 0.8), alloy: std(0xc3c7cb, 0.28, 0.85), white: MAT.drl, tail: MAT.tail, amber: MAT.amber, tyre: std(0x141415, 0.92), under: MAT.under, gloss: MAT.gloss,
  lens: std(0xdfe4ea, 0.12, 0.7), smoke: std(0x14171b, 0.08, 0.4), chrome: MAT.chrome, redlens: MAT.redlens, lens2: std(0x2a0a0c, 0.1, 0.3), clear: std(0xffffff, 0.05, 0, { transparent: true, opacity: 0.18, depthWrite: false }), glass: new THREE.MeshPhysicalMaterial({ color: 0x06080a, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide }),
});

/** the one-piece skin: its picture holds everything except the paint, the second picture says how much paint light each point gets */
function skinMat(paint, [map, mask]) {
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.16, envMapIntensity: 0.55, side: THREE.DoubleSide }), u = { pm: { value: mask }, pc: { value: paint.color } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.fragmentShader = "uniform sampler2D pm; uniform vec3 pc;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\nfloat pk = texture2D(pm, vMapUv).g; diffuseColor.rgb += pc * pk * pk * 1.2;");
  };
  return m;
}

/** puts the artist's body and wheels over a hand-built car; car.look(true) shows the hand-built one again */
export function dress(car, data, MAT, tools) {
  const { head, buf, at, maps } = data, def = REAL[car.id], out = new THREE.Group(), wheel = new THREE.Group(), mm = { ...mats(MAT), paint: car.paint, roof: tools.roofMat };
  if (maps) mm.skin = skinMat(car.paint, maps);
  for (const p of head.parts) {
    const g = new THREE.BufferGeometry(), o = at, nm = (C, off, k, n) => new THREE.BufferAttribute(new C(buf, o + off, p.nv * k), k, n);
    g.setAttribute("position", nm(Int16Array, p.p, 4, true)); g.setAttribute("normal", nm(Int8Array, p.n, 4, true)); if (p.u !== undefined) g.setAttribute("uv", nm(Uint16Array, p.u, 2, true));
    g.setIndex(new THREE.BufferAttribute(p.b ? new Uint32Array(buf, o + p.i, p.ni) : new Uint16Array(buf, o + p.i, p.ni), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.75); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));
    const m = new THREE.Mesh(g, mm[p.m] || mm.plastic); m.position.fromArray(p.c); m.scale.setScalar(p.s); if (p.m === "clear") m.renderOrder = 3; (p.g === "wheel" ? wheel : out).add(m);
  }
  const [hx, hy, zf, zr] = head.hub, src = wheel.children.length ? wheel : tools.wheel, road = [];
  for (const sx of [-1, 1]) [zf, zr].forEach((z, i) => { const st = new THREE.Group(), w = src.clone(); st.position.set(sx * hx, hy, z); if (sx < 0) st.rotation.y = Math.PI; st.add(w); car.group.add(st); const e = { st, w, sx, front: i === 0, base: st.rotation.y }; road.push(e); });
  if (def.well) for (const z of [zf, zr]) { // dark wells behind the arches
    const t = new THREE.Mesh(new THREE.CylinderGeometry(def.well[0], def.well[0], def.well[1], 40, 1, true, -Math.PI * 0.12, Math.PI * 1.24), MAT.under); t.rotation.z = Math.PI / 2; t.position.set(0, hy, z); out.add(t);
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, def.well[0] * 1.9), MAT.under); d.position.set(0, hy + 0.12, z); out.add(d);
  }
  for (const [y, z, w] of def.plates) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.228), new THREE.MeshStandardMaterial({ map: tools.plate, roughness: 0.5 })); m.position.set(0, y, z); if (z < 0) m.rotation.y = Math.PI; out.add(m); }
  if (def.mirrors) tools.mirrors(out, mm, def.mirrors);
  const hand = [...car.bodyG.children], handWheels = [...car.wheels]; car.bodyG.add(out); car.wheels.push(...road); car.real = out;
  car.look = (inn) => { for (const o of hand) o.visible = inn; for (const w of handWheels) w.st.visible = inn; out.visible = !inn; for (const w of road) w.st.visible = !inn; if (car.cabin) car.cabin.group.visible = inn; };
  car.look(false); return car;
}
