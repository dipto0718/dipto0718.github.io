/*!
 * Village of Code · 3D tour guided by Pip · © 2026 Diptanil Chakraborty · Aflame-d-Blue · MIT
 * Every object here is built from code (low-poly primitives + canvas text). No external models.
 */
import * as THREE from "three";
import { VillagePip } from "./pipvillage.js";

// what Pip mutters while slithering (and when you tap him)
const CODE_LINES = [
  "while alive: live()", "import chai", "pip install happiness", 'print("Namaste!")',
  "for khet in gaon: grow(khet)", "if bug: squash(bug)", "def ghar(): return love", "return to_roots()",
  "while True: learn()", "from village import dreams", "x += 1  # growth", "if missed_call: reply()",
  "yield crops", "except Monsoon: dance()", "self.improve()", "git commit -m 'gaon se'",
  "async def harvest(): await rain()", "assert hard_work", "lambda: chai()", "sleep(0)  # code first",
];
const STOPS = ["gate", "ghar", "pond", "khet", "pathsala", "rasta", "haat", "dak"];
const ROAD = [[0, 0, 0], [6, 0, -40], [-4, 0, -80], [8, 0, -120], [-6, 0, -160], [4, 0, -200], [-4, 0, -240], [2, 0, -280]]
  .map((a) => new THREE.Vector3(...a));
const SIDE = new THREE.Vector3(8, 0, -6);       // objects sit to the right of the road
// camera + look-at offsets from each road stop: wide screens keep the left half free for the text card,
// phones keep the bottom free
const VIEW = {
  wide: { cam: new THREE.Vector3(-5, 5.5, 13), look: new THREE.Vector3(-0.5, 2.4, -4), fov: 52 },
  tall: { cam: new THREE.Vector3(3, 8, 25), look: new THREE.Vector3(5, 0.5, -6), fov: 64 },
};const LINES = {
  gate: "Here we are, the village gate! 🚪 I slid off his neck and wound round it. Scroll, the first stop is his ghar. Follow me!",
  ghar: "This is his ghar. Meet Priti Mom at the gate, the “Teacher of Discipline” of this house! 📏 Here, take the cycle from his home 🚲, we'll ride through the village! The walls are his education, brick by brick: Moregram High School, Rampurhat High School, then B.Tech CSE with CGPA 8.73. 💪",
  pond: "This pukur is my home! 🪷 I guard his capabilities here. Python first, always. 🐍",
  khet: "Other fields grow rice, his grow projects! Which one is yours? Tell me what you run in the card and I'll point at the right crop. 🌾",
  pathsala: "Mastermosai (School Master) er Pathshala! Akash Master is waiting at the gate with his book. The little ones in white uniforms are running about out front. Shh, ride slowly!",
  rasta: "The road so far. Every milestone stone is a step of his journey.",
  haat: "The village haat! Every stall is a website he built for a real business.",
  dak: "Last stop, the dak ghar. 📮 Address: Vill + P.O. Moregram, Murshidabad, PIN 742226. Want one of these for your business? Tap the post box and write to him!",
};

/* ------------------------------------------------------------ helpers */
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mat = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

function textCanvas(text, { font = "800 64px Inter, 'Segoe UI', sans-serif", color = "#fff", bg = "rgba(10,20,48,.82)", pad = 28, radius = 22 } = {}) {
  const c = document.createElement("canvas"), x = c.getContext("2d");
  x.font = font;
  const w = Math.ceil(x.measureText(text).width) + pad * 2, h = parseInt(font.match(/(\d+)px/)[1], 10) + pad * 1.6;
  c.width = w; c.height = h;
  x.font = font;
  if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, h, radius); x.fill(); }
  x.fillStyle = color; x.textBaseline = "middle"; x.textAlign = "center";
  x.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { tex: t, aspect: w / h };
}
function label(text, height = 1, opts) {
  const { tex, aspect } = textCanvas(text, opts);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(height * aspect, height, 1);
  return s;
}
function stripes(a, b, n = 8) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64;
  const x = c.getContext("2d");
  for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect((i * 256) / n, 0, 256 / n + 1, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function panel(cw, ch, w, h, draw, matOpts = {}) {
  const c = document.createElement("canvas"); c.width = cw; c.height = ch;
  const ctx = c.getContext("2d"); draw(ctx, cw, ch);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, ...matOpts }));
  return { mesh, ctx, tex, cw, ch };
}
const BN = "'Nirmala UI','Vrinda','Noto Sans Bengali','Kohinoor Bangla','Shonar Bangla',sans-serif";
const easeOutBack = (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);

/* ------------------------------------------------------------ builders */
function tree(x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2.2 * s, 6), mat(0x7a4a22));
  trunk.position.y = 1.1 * s; g.add(trunk);
  const leaf = mat(rnd() > 0.5 ? 0x4f9140 : 0x5ea64a);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry((1.4 - i * 0.25) * s, 0), leaf);
    b.position.set((rnd() - 0.5) * 0.8 * s, (2.6 + i * 0.9) * s, (rnd() - 0.5) * 0.8 * s); g.add(b);
  }
  g.position.set(x, 0, z); return g;
}
function palm(x, z, s = 1) {
  const g = new THREE.Group();
  const pts = [0, 1, 2, 3, 4].map((i) => new THREE.Vector3(Math.sin(i * 0.35) * 0.6 * s, i * 1.3 * s, 0));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.22 * s, 6), mat(0x8a5a2b)));
  const top = pts[4], leaf = mat(0x3f8f3a, { side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const l = new THREE.Mesh(new THREE.ConeGeometry(0.5 * s, 3.4 * s, 4), leaf);
    l.position.copy(top); l.rotation.z = Math.PI / 2.4; l.rotation.y = (i / 6) * Math.PI * 2;
    l.translateY(1.4 * s); g.add(l);
  }
  g.position.set(x, 0, z); return g;
}
function hut(x, z, s = 1, lit = []) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(4 * s, 2.6 * s, 3.4 * s), mat(0xd9a36a)); wall.position.y = 1.3 * s; g.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6 * s, 2.2 * s, 4), mat(0xb97f2c)); roof.position.y = 3.7 * s; roof.rotation.y = Math.PI / 4; g.add(roof);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.8 * s, 0.7 * s, 0.1), new THREE.MeshLambertMaterial({ color: 0xfff1c1, emissive: 0x000000 }));
  win.position.set(-1 * s, 1.5 * s, 1.72 * s); g.add(win); lit.push(win.material);
  g.position.set(x, 0, z); return g;
}

/* ------------------------------------------------------------ world */
export function startVillage({ canvas, bubble, night, reduced, lines }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const tick = [];                              // per-frame animations: (t, dt, cur) => void
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 600);
  scene.fog = new THREE.Fog(0xbfe6ff, 60, 210);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x4f9140, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1c1, 1.5); sun.position.set(40, 80, 30); scene.add(sun, sun.target);
  sun.castShadow = true;
  { const sc = sun.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 220; }
  const smap = window.innerWidth < 700 ? 1024 : 2048; sun.shadow.mapSize.set(smap, smap);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;

  // gradient sky dome + stars
  const skyU = { top: { value: new THREE.Color(0x5fa8f0) }, bottom: { value: new THREE.Color(0xd6efff) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying float h; void main(){ float k = smoothstep(-0.05, 0.55, h); gl_FragColor = vec4(mix(bottom, top, k), 1.0);\n#include <colorspace_fragment>\n}",
  }));
  sky.renderOrder = -1; sky.userData.noShadow = true; scene.add(sky);
  const starPos = [];
  for (let i = 0; i < 700; i++) { const a = rnd() * Math.PI * 2, y = 0.08 + rnd() * 0.92, r = Math.sqrt(1 - y * y); starPos.push(Math.cos(a) * r * 400, y * 400, Math.sin(a) * r * 400); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3)),
    new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 }));
  scene.add(stars);
  const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,230,160,1)"); r.addColorStop(0.3, "rgba(255,190,90,.45)"); r.addColorStop(1, "rgba(255,170,60,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c); })();
  const lampGlows = [];
  const lampGlow = (size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); lampGlows.push(s); return s; };
  const litWindows = [];

  // sky bodies
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffc94a, fog: false }));
  scene.add(sunBall);

  // ground + hills
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 700, 40, 60), mat(0x74b45d));
  ground.rotation.x = -Math.PI / 2; ground.position.z = -150;
  const gp = ground.geometry.attributes.position;
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i); if (Math.abs(x) > 30) gp.setZ(i, (rnd() - 0.3) * Math.min(6, (Math.abs(x) - 30) / 8)); }
  ground.geometry.computeVertexNormals(); scene.add(ground);
  for (let i = 0; i < 18; i++) {
    const h = new THREE.Mesh(new THREE.IcosahedronGeometry(20 + rnd() * 25, 1), mat(i % 2 ? 0xa9d18e : 0x8cc66b));
    h.scale.y = 0.45; h.position.set((i % 2 ? 1 : -1) * (90 + rnd() * 60), -6, 20 - i * 22); scene.add(h);
  }

  // road
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 40), ...ROAD, new THREE.Vector3(0, 0, -320)]);
  const N = 400, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = curve.getPointAt(u), tg = curve.getTangentAt(u), sd = new THREE.Vector3(-tg.z, 0, tg.x).multiplyScalar(2.6);
    pos.push(p.x + sd.x, 0.05, p.z + sd.z, p.x - sd.x, 0.05, p.z - sd.z);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const roadGeo = new THREE.BufferGeometry(); roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  roadGeo.setIndex(idx); roadGeo.computeVertexNormals();
  const roadMat = mat(0xd8a96f, { side: THREE.DoubleSide }); const roadMesh = new THREE.Mesh(roadGeo, roadMat); scene.add(roadMesh);

  // arc-length position of each stop on the road
  const stopS = ROAD.map((r) => {
    let best = 0, bd = Infinity;
    for (let i = 0; i <= 2000; i++) { const d = curve.getPointAt(i / 2000).distanceToSquared(r); if (d < bd) { bd = d; best = i / 2000; } }
    return best;
  });
  // the pukur and khet are big: they sit a little further from the road so nothing overlaps it
  const EXTRA = { 2: new THREE.Vector3(4.5, 0, -1), 3: new THREE.Vector3(7, 0, -2) };
  const obj = (i) => ROAD[i].clone().add(SIDE).add(EXTRA[i] || new THREE.Vector3());
  const PAN = ROAD.map((_, i) => (EXTRA[i] ? EXTRA[i].clone().multiplyScalar(i === 3 ? 1.35 : 0.55) : new THREE.Vector3()));
  const roadPts = Array.from({ length: 700 }, (_, k) => curve.getPointAt(k / 699));
  function clearOfRoad(p, min) {                         // push a point out sideways until it is at least `min` from the road's centre
    let best = roadPts[0], bd = Infinity;
    for (const q of roadPts) { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; best = q; } }
    const d = Math.sqrt(bd);
    if (d < min) { p.x = best.x + ((p.x - best.x) / (d || 1)) * min; p.z = best.z + ((p.z - best.z) / (d || 1)) * min; }
    return p;
  }
  const langTags = [];
  function langTag(s, names, height, opts = { bg: "rgba(10,20,48,.85)" }) { s.userData.sx = s.scale.x; s.userData.sy = s.scale.y; langTags.push({ s, names, height, opts, at: "en" }); }
  tick.push(() => {
    const L = document.documentElement.dataset.lang || "en";
    langTags.forEach((o) => {
      if (o.at === L) return; o.at = L;
      const { tex, aspect } = textCanvas(o.names[L] || o.names.en, L === "bng" && o.names.bng ? { ...o.opts, font: `800 64px ${BN}` } : o.opts);
      o.s.material.map?.dispose(); o.s.material.map = tex; o.s.material.needsUpdate = true; o.s.scale.set(o.height * aspect, o.height, 1);
      o.s.userData.sx = o.height * aspect; o.s.userData.sy = o.height;
    });
  });

  /* --- gate (stop 0): bamboo torana dressed for a festival --- */
  const gatePetals = [];
  { const g = new THREE.Group(), bamboo = mat(0xb88a3d);
    for (const x of [-4.2, 4.2]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 7, 8), bamboo); p.position.set(x, 3.5, 0); g.add(p);
      for (let k = 0; k < 6; k++) { const n = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 5, 14), mat(0x8a6428)); n.rotation.x = Math.PI / 2; n.position.set(x, 0.8 + k * 1.1, 0); g.add(n); }
      // marigold garlands wound down each pillar
      for (let k = 0; k < 26; k++) { const a = k * 0.9, m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), mat(k % 3 ? 0xff9f1c : 0xffc93c)); m.position.set(x + Math.cos(a) * 0.45, 6.6 - k * 0.24, Math.sin(a) * 0.45); g.add(m); }
      // purna kumbha: brass pot with mango leaves and a coconut at the foot of each pillar
      const kp = new THREE.Group();
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), mat(0xd4a017)); pot.scale.y = 0.85; pot.position.y = 0.55; kp.add(pot);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.3, 12), mat(0xd4a017)); neck.position.y = 1.1; kp.add(neck);
      for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.7, 4), mat(0x2f7d32)); const a = (k / 7) * Math.PI * 2; lf.position.set(Math.cos(a) * 0.28, 1.4, Math.sin(a) * 0.28); lf.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); kp.add(lf); }
      const coco = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat(0x7a5230)); coco.position.y = 1.5; kp.add(coco);
      const swas = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), mat(0xd63a2f)); swas.position.set(0, 0.6, 0.52); kp.add(swas);
      kp.position.set(x + (x < 0 ? -1.2 : 1.2), 0, 0.8); g.add(kp);
      // a banana plant on each side, like at every Bengali celebration
      const bn = new THREE.Group();
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3, 8), mat(0x7fa650)); st.position.y = 1.5; bn.add(st);
      for (let k = 0; k < 5; k++) { const lf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 2.2), mat(0x4f9a3a)); const a = (k / 5) * Math.PI * 2;
        lf.position.set(Math.cos(a) * 0.7, 3.1, Math.sin(a) * 0.7); lf.rotation.set(0, -a + Math.PI / 2, 0.5); lf.rotation.order = "YXZ"; bn.add(lf); }
      bn.position.set(x + (x < 0 ? -2.3 : 2.3), 0, -0.4); g.add(bn);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.3, 8, 24, Math.PI), bamboo); arch.position.y = 6.6; g.add(arch);
    // the board: red, gold border, alpana corners, স্বাগতম in gold
    const board = panel(1024, 360, 4.6, 1.62, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#c4161c"); gr.addColorStop(1, "#8e0d12"); x.fillStyle = gr;
      x.beginPath(); x.roundRect(0, 0, w, h, 40); x.fill();
      x.strokeStyle = "#f6c453"; x.lineWidth = 12; x.beginPath(); x.roundRect(14, 14, w - 28, h - 28, 30); x.stroke();
      x.lineWidth = 3; x.beginPath(); x.roundRect(34, 34, w - 68, h - 68, 22); x.stroke();
      x.fillStyle = "#f6c453";
      for (let k = 0; k < 44; k++) { x.beginPath(); x.arc(60 + k * ((w - 120) / 43), 24, 5, 0, 7); x.fill(); x.beginPath(); x.arc(60 + k * ((w - 120) / 43), h - 24, 5, 0, 7); x.fill(); }
      const motif = (cx, cy) => {                                       // little alpana lotus in the corners
        x.strokeStyle = "#fff4d6"; x.lineWidth = 3;
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, 16, 7, a, 0, 7); x.stroke(); }
        x.fillStyle = "#f6c453"; x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill();
      };
      motif(110, h / 2); motif(w - 110, h / 2);
      x.textAlign = "center"; x.textBaseline = "middle";
      x.font = `800 150px ${BN}`;
      x.fillStyle = "rgba(60,0,0,.55)"; x.fillText("স্বাগতম", w / 2 + 5, h / 2 - 10);
      const tg = x.createLinearGradient(0, 60, 0, 260); tg.addColorStop(0, "#fff3b0"); tg.addColorStop(0.5, "#f6c453"); tg.addColorStop(1, "#d99a1e");
      x.fillStyle = tg; x.fillText("স্বাগতম", w / 2, h / 2 - 15);
      x.font = "700 30px Inter, sans-serif"; x.fillStyle = "#fff4d6"; x.fillText("WELCOME TO MY VILLAGE", w / 2, h - 62);
    }, { side: THREE.DoubleSide });
    const signG = new THREE.Group(); signG.position.y = 7.9; g.add(signG);
    board.mesh.material.emissive = new THREE.Color(0x330000); signG.add(board.mesh);
    for (const sx of [-1.4, 1.4]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4), mat(0x6b4a24)); rope.position.set(sx, 1.25, -0.02); signG.add(rope); }
    tick.push((t) => { signG.rotation.z = Math.sin(t * 0.9) * 0.025; signG.position.y = 7.9 + Math.sin(t * 1.3) * 0.05; });
    // mango-leaf toran with marigold balls hanging from the arch
    const mari = mat(0xff9f1c), mari2 = mat(0xffc93c), leafM = mat(0x2f7d32, { side: THREE.DoubleSide });
    const swing = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI * (i / 16), x0 = Math.cos(a) * 4.2, y0 = 6.6 + Math.sin(a) * 4.2;
      if (i % 2 === 0) {
        const str = new THREE.Group(); str.position.set(x0, y0 - 0.3, 0.32);
        const len = 3 + (i % 4);
        for (let k = 0; k < len; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 1), k % 2 ? mari2 : mari); m.position.y = -k * 0.3; str.add(m); }
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 4), leafM); lf.rotation.x = Math.PI; lf.position.y = -len * 0.3; str.add(lf);
        str.userData.i = i; g.add(str); swing.push(str);
      } else {
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 4), leafM); lf.position.set(x0 * 0.93, y0 * 0.93 + 0.4, 0.3); lf.rotation.z = a - Math.PI / 2 + Math.PI; g.add(lf);
      }
    }
    tick.push((t) => swing.forEach((s) => { s.rotation.z = Math.sin(t * 1.6 + s.userData.i) * 0.08; }));
    // diyas on the ground along the path, flickering
    for (let k = 0; k < 8; k++) {
      const side = k < 4 ? -1 : 1, x = side * (3 + (k % 4) * 0.01), z = 2.5 + (k % 4) * 1.6;
      const dy = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.14, 10), mat(0xb5562b)); dy.position.set(x * 0.9, 0.07, z); g.add(dy);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), new THREE.MeshBasicMaterial({ color: 0xffb703 })); fl.position.set(x * 0.9, 0.24, z); g.add(fl);
      const gl = lampGlow(1.1); gl.position.copy(fl.position); g.add(gl);
      tick.push((t) => { const f = 0.85 + Math.sin(t * 13 + k * 2) * 0.1 + Math.sin(t * 7.3 + k) * 0.08; fl.scale.set(1, f, 1); });
    }
    // marigold petals drifting down through the gate
    for (let k = 0; k < 40; k++) {
      const pt = new THREE.Mesh(new THREE.CircleGeometry(0.09, 6), mat(k % 3 ? 0xff9f1c : 0xffd23f, { side: THREE.DoubleSide }));
      pt.userData = { k, x: (rnd() - 0.5) * 8, z: (rnd() - 0.5) * 3, sp: 0.6 + rnd() * 0.5, ph: rnd() * 10, noShadow: true };
      g.add(pt); gatePetals.push(pt);
    }
    tick.push((t, dt, cur) => {
      const near = cur < 1.3;
      gatePetals.forEach((pt) => {
        pt.visible = near; if (!near) return;
        const u = pt.userData, life = ((t * 0.09 * u.sp) + u.ph) % 1;
        pt.position.set(u.x + Math.sin(t * 1.1 + u.k) * 0.6, 10.5 - life * 10.5, u.z + Math.cos(t * 0.8 + u.k) * 0.4);
        pt.rotation.set(t * 2 + u.k, t * 1.4, t + u.k);
      });
    });
    g.position.set(0, 0, -10); scene.add(g); }

  /* --- ghar: house of education bricks (stop 1) --- */
  const bricks = [];
  { const g = new THREE.Group(), o = obj(1);
    // a Bengali mud house: sun-baked clay bricks (his education) on a raised dawa, under a do-chala thatch roof
    const clay = ["#b4643a", "#a85a34", "#bf7043", "#9e5532", "#b8683d", "#a95f37", "#c27445", "#9a5230"];
    const texts = ["10th · Moregram HS", "12th · Rampurhat HS", "B.Tech CSE", "MAKAUT", "CGPA 8.73", "Class of 2023", "AI & DS · Jadavpur", "Data · Microsoft"];
    const PL = 0.5;                                                    // plinth height
    texts.forEach((t, i) => {
      const c = clay[i];
      const face = panel(512, 180, 1, 1, (x, w, h) => {
        x.fillStyle = c; x.fillRect(0, 0, w, h);
        for (let k = 0; k < 900; k++) {                                // fired-clay speckle
          x.fillStyle = rnd() > 0.5 ? "rgba(255,225,190,.10)" : "rgba(60,25,10,.13)";
          x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 2 + rnd() * 3);
        }
        x.fillStyle = "#d8c3a0"; x.fillRect(0, 0, w, 7); x.fillRect(0, h - 7, w, 7);   // lime mortar lines
        x.fillStyle = "rgba(40,15,5,.25)"; x.fillRect(0, 7, 5, h - 14); x.fillRect(w - 5, 7, 5, h - 14);
        x.textAlign = "center"; x.textBaseline = "middle";
        x.font = "800 54px Inter, sans-serif";
        const fs = Math.min(54, Math.floor(54 * (w - 70) / x.measureText(t).width));
        x.font = `800 ${fs}px Inter, sans-serif`;
        x.fillStyle = "rgba(50,18,6,.45)"; x.fillText(t, w / 2 + 2, h / 2 + 4);           // pressed-in look
        x.fillStyle = "#fff1d6"; x.fillText(t, w / 2, h / 2 + 2);                         // whitewash lettering
      });
      const side = mat(new THREE.Color(c).multiplyScalar(0.85));
      const b = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 1.2), [side, side, side, side, face.mesh.material, side]);
      const row = Math.floor(i / 2), col = i % 2;
      b.userData.home = new THREE.Vector3(col ? 1.75 : -1.75, PL + 0.6 + row * 1.25, 0);
      b.position.copy(b.userData.home).setY(14 + i * 2); b.visible = false; g.add(b); bricks.push(b);
    });
    // raised mud plinth (dawa) with a little step and alpana at the door
    const mud = mat(0xa9875c), plaster = mat(0xc99d6c);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.4, PL, 7.6), mud); plinth.position.set(0, PL / 2, -1.2); g.add(plinth);
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 0.8), mud); step.position.set(0, 0.125, 2.95); g.add(step);
    const alp = panel(256, 256, 2.2, 2.2, (x, w) => {
      x.clearRect(0, 0, w, w); x.strokeStyle = "#fffaf0"; x.fillStyle = "#fffaf0"; x.lineWidth = 6; x.lineCap = "round";
      const m = w / 2;
      for (let r = 30; r <= 110; r += 40) { x.beginPath(); x.arc(m, m, r, 0, Math.PI * 2); x.stroke(); }
      for (let k = 0; k < 8; k++) {                                   // lotus petals of rice paste
        const a = (k / 8) * Math.PI * 2; x.beginPath();
        x.ellipse(m + Math.cos(a) * 70, m + Math.sin(a) * 70, 22, 9, a, 0, Math.PI * 2); x.fill();
      }
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; x.beginPath(); x.arc(m + Math.cos(a) * 118, m + Math.sin(a) * 118, 5, 0, 7); x.fill(); }
    }, { transparent: true, depthWrite: false });
    alp.mesh.rotation.x = -Math.PI / 2; alp.mesh.position.set(0, PL + 0.02, 1.7); alp.mesh.userData.noShadow = true; g.add(alp.mesh);
    // the rest of the house (side + back mud walls, gables, bamboo posts) rises with the bricks
    const shell = new THREE.Group(); shell.position.y = PL; g.add(shell);
    const WH = 5.8;                                                    // wall height (eave stays above the top bricks)
    [-1, 1].forEach((sx) => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.9, WH, 3.9), plaster); sw.position.set(sx * 3.05, WH / 2, -2.55); shell.add(sw);
      const tri = new THREE.Shape(); tri.moveTo(-0.6, WH); tri.lineTo(4.5, WH); tri.lineTo(1.95, WH + 2.7); tri.lineTo(-0.6, WH);
      const gab = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat(0xc0925f, { side: THREE.DoubleSide }));
      gab.rotation.y = Math.PI / 2; gab.position.x = sx * 3.45; shell.add(gab);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, WH - 0.2, 7), mat(0xc9a86a)); post.position.set(sx * 4.25, (WH - 0.2) / 2, 2.25); shell.add(post);
      for (let k = 0; k < 4; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 4, 10), mat(0x8a6a3a)); ring.rotation.x = Math.PI / 2; ring.position.set(sx * 4.25, 0.6 + k * 1.2, 2.25); shell.add(ring); }
    });
    const back = new THREE.Mesh(new THREE.BoxGeometry(7, WH, 0.9), plaster); back.position.set(0, WH / 2, -4.05); shell.add(back);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(7, WH - 4.95, 1.1), plaster); lintel.position.set(0, (WH + 4.95) / 2, 0); shell.add(lintel);
    // door and a barred window on the side wall that faces the road
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 1.3), mat(0x6e4220)); door.position.set(-3.55, 1.25, -2.3); shell.add(door);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.8, 1.65), mat(0x4a2c14)); frame.position.set(-3.52, 1.4, -2.3); shell.add(frame);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.9), mat(0x2a1a10)); win.position.set(-3.52, 3.2, -0.95); shell.add(win);
    for (let k = 0; k < 4; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.05), mat(0x7a5a3a)); bar.position.set(-3.58, 3.2, -1.3 + k * 0.23); shell.add(bar); }
    const doorLamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a })); doorLamp.position.set(-3.7, 2.95, -2.3); shell.add(doorLamp);
    // clay pots (kolshi) on the dawa
    [[3.4, 1.6], [3.9, 0.9]].forEach(([px, pz], k) => {
      const pot = new THREE.Group(), tc = mat(k ? 0xa4532c : 0xb8643a);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), tc); body.scale.y = 0.9; body.position.y = 0.4; pot.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.25, 10), tc); neck.position.y = 0.82; pot.add(neck);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 5, 12), tc); lip.rotation.x = Math.PI / 2; lip.position.y = 0.95; pot.add(lip);
      pot.position.set(px, PL, pz); g.add(pot);
    });
    shell.scale.y = 0.001; shell.visible = false;
    tick.push((t) => {
      if (brickStart === null) return;
      const k = THREE.MathUtils.clamp((t - brickStart) / 1.4, 0, 1);
      shell.visible = true; shell.scale.y = Math.max(0.001, 1 - Math.pow(1 - k, 3));
    });
    // do-chala thatch roof: two straw slopes, a ridge, a ragged fringe; it drops in last like before
    const strawTex = (() => {
      const c = document.createElement("canvas"); c.width = 512; c.height = 256; const x = c.getContext("2d");
      x.fillStyle = "#c99a45"; x.fillRect(0, 0, 512, 256);
      for (let k = 0; k < 1400; k++) {
        const sx = rnd() * 512, sy = rnd() * 256, l = 18 + rnd() * 40;
        x.strokeStyle = ["#e0b860", "#a87a32", "#d4a64e", "#8f6428", "#ecc977"][k % 5]; x.lineWidth = 1 + rnd() * 2;
        x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (rnd() - 0.5) * 6, sy + l); x.stroke();
      }
      for (let r = 0; r < 4; r++) { x.fillStyle = "rgba(90,60,20,.22)"; x.fillRect(0, 50 + r * 60, 512, 5); }   // tied layers
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    })();
    const roof = new THREE.Group(), thatch = new THREE.MeshLambertMaterial({ map: strawTex });
    const RZ = -1.95, RY = PL + WH + 2.75, HD = 4.5, DROP = 2.9, ang = Math.atan2(DROP, HD), LEN = Math.hypot(HD, DROP) + 0.3;
    [1, -1].forEach((sd) => {
      const sl = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.4, LEN), thatch);
      sl.position.set(0, RY - DROP / 2, RZ + sd * HD / 2); sl.rotation.x = sd * ang; roof.add(sl);
      for (let k = 0; k < 26; k++) {                                   // straw fringe hanging off the eave
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55 + rnd() * 0.3, 4), mat(k % 2 ? 0xb48a3c : 0xc99a45));
        f.rotation.x = Math.PI; f.position.set(-4.7 + k * 0.375, RY - DROP - 0.35, RZ + sd * (HD + 0.15)); roof.add(f);
      }
    });
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 9.8, 8), mat(0x8f6428)); ridge.rotation.z = Math.PI / 2; ridge.position.set(0, RY + 0.12, RZ); roof.add(ridge);
    for (let k = 0; k < 5; k++) { const tie = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 4, 10), mat(0x5e4020)); tie.rotation.y = Math.PI / 2; tie.position.set(-4 + k * 2, RY + 0.12, RZ); roof.add(tie); }
    g.add(roof);
    roof.userData.home = 0; roof.position.y = 30; bricks.roof = roof;
    const sign = label("Aflame-d-Blue", 0.8); sign.position.y = 9.9; g.add(sign);
    g.position.copy(o); g.rotation.y = -0.5; scene.add(g);
    scene.add(hut(o.x + 9, o.z - 6, 0.8, litWindows));
    // tulsi mancha in the courtyard
    const tm = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1, 1.1, 1), mat(0xe8dcc4)); base.position.y = 0.55; tm.add(base);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.2, 1.25), mat(0xc0392b)); top.position.y = 1.15; tm.add(top);
    for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), mat(0x3f8f3a)); l.position.set((rnd() - 0.5) * 0.5, 1.4 + rnd() * 0.5, (rnd() - 0.5) * 0.5); tm.add(l); }
    tm.position.set(o.x - 9, 0, o.z + 0.5); scene.add(tm);
    // khor-gada (haystack)
    const hay = new THREE.Group(), straw = mat(0xd9b25a);
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 1.8, 10), straw); hb.position.y = 0.9; hay.add(hb);
    const ht = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.6, 10), straw); ht.position.y = 2.6; hay.add(ht);
    const hp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 5), mat(0x7a4a22)); hp.position.y = 3.6; hay.add(hp);
    hay.position.set(o.x + 6, 0, o.z + 3); scene.add(hay);
    // key qualities on little wooden signboards in the courtyard
    const signpost = new THREE.Group();
    const spPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 4.6, 6), mat(0x6e4a2a)); spPost.position.y = 2.3; signpost.add(spPost);
    signpost.position.set(o.x - 13.5, 0, o.z + 3.5); signpost.rotation.y = 0.5; scene.add(signpost);
    ["🧭 Leader", "🧯 Situation handler", "💪 Hard-working", "⚡ Quick learner"].forEach((q, k) => {
      const sb = new THREE.Group();
      const bd = panel(512, 128, 2.3, 0.58, (x, w, h) => {
        x.fillStyle = "#8a5a2b"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(0,0,0,.12)"; for (let r = 0; r < 6; r++) x.fillRect(0, r * 22 + 6, w, 3);
        x.strokeStyle = "#5a3a1a"; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10);
        x.fillStyle = "#fff4d6"; x.textAlign = "center"; x.textBaseline = "middle";
        x.font = "800 52px Inter, 'Segoe UI Emoji', sans-serif";
        const fs = Math.min(52, Math.floor(52 * (w - 60) / x.measureText(q).width));   // shrink long words to fit the plank
        x.font = `800 ${fs}px Inter, 'Segoe UI Emoji', sans-serif`; x.fillText(q, w / 2, h / 2 + 3);
      }, { side: THREE.DoubleSide });
      bd.mesh.position.x = (k % 2 ? -1 : 1) * 1.05; sb.add(bd.mesh);       // planks point left / right like a road sign
      sb.position.y = 4.1 - k * 0.72; sb.rotation.y = (k % 2 ? 0.25 : -0.25);
      sb.scale.setScalar(0.001); signpost.add(sb);
      tick.push((t) => {
        if (brickStart === null) return;
        const kk = THREE.MathUtils.clamp((t - brickStart - 2.6 - k * 0.25) / 0.6, 0, 1);
        sb.scale.setScalar(Math.max(0.001, easeOutBack(kk)));
        sb.rotation.z = Math.sin(t * 1.4 + k) * 0.03;
      });
    });
    // chulha smoke curling up from the roof once the house is built
    const smokeMat = new THREE.MeshLambertMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.5, depthWrite: false });
    const puffs = Array.from({ length: 10 }, (_, k) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), smokeMat.clone()); m.userData = { k, noShadow: true }; scene.add(m); return m; });
    const chim = new THREE.Vector3(o.x + 2.25, 9.2, o.z - 1);       // chulha smoke seeping through the thatch
    tick.push((t) => puffs.forEach((m) => {
      const life = (t * 0.22 + m.userData.k / 10) % 1;
      m.position.set(chim.x + Math.sin(life * 6 + m.userData.k) * 0.5 + life * 1.5, chim.y + life * 7, chim.z + Math.cos(life * 5) * 0.3);
      m.scale.setScalar(0.4 + life * 2.2); m.material.opacity = 0.45 * (1 - life) * Math.min(1, life * 6);
      m.visible = brickStart !== null;
    })); }

  /* --- pond with skill stones (stop 2): rippling water shader, a ghat, lotuses, ducks --- */
  const pondU = { time: { value: 0 } };
  { const o = obj(2), g = new THREE.Group();
    const bank = new THREE.Mesh(new THREE.CircleGeometry(7.6, 40), mat(0x6f8f4a)); bank.rotation.x = -Math.PI / 2; bank.position.y = 0.03; bank.scale.y = 0.72; g.add(bank);
    const wm = new THREE.MeshPhongMaterial({ color: 0x3f8fae, specular: 0xdff4ff, shininess: 140, transparent: true, opacity: 0.94 });
    wm.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = pondU.time;
      sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader
        .replace("#include <beginnormal_vertex>", `
          float wr = max(length(position.xy), 0.001);
          float a1 = wr * 2.4 - uTime * 1.9, a2 = position.x * 1.3 + position.y * 0.7 + uTime * 1.2;
          float wv = sin(a1) * 0.05 + sin(a2) * 0.03;
          vec2 grad = cos(a1) * 2.4 * 0.05 * position.xy / wr + cos(a2) * 0.03 * vec2(1.3, 0.7);
          vec3 objectNormal = normalize(vec3(-grad, 1.0));`)
        .replace("#include <begin_vertex>", "vec3 transformed = vec3(position); transformed.z += wv;");
    };
    const water = new THREE.Mesh(new THREE.RingGeometry(0.01, 6.6, 56, 14), wm);
    water.rotation.x = -Math.PI / 2; water.position.y = 0.12; water.scale.y = 0.72; water.receiveShadow = true; water.userData.noShadow = true; g.add(water);
    // ghat: laterite steps going down into the water
    const stone = mat(0xb39a7c);
    for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7 - k * 0.15, 3), stone); st.position.set(-7.4 + k * 0.8, (0.7 - k * 0.15) / 2, 0); g.add(st); }
    for (const z of [-1.7, 1.7]) { const w = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 0.35), stone); w.position.set(-6.3, 0.45, z); g.add(w); }
    // lily pads + lotus flowers
    const pad = mat(0x3e8e41), petal = mat(0xf7a1c4), petal2 = mat(0xffd1e3);
    for (let k = 0; k < 9; k++) {
      const a = rnd() * Math.PI * 2, r = 1.5 + rnd() * 3.6, px = Math.cos(a) * r, pz = Math.sin(a) * r * 0.7;
      const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 14, 1, false, 0.3, Math.PI * 1.85), pad); pd.position.set(px, 0.17, pz); pd.rotation.y = rnd() * 6; g.add(pd);
      if (k % 3 === 0) {
        const fl = new THREE.Group();
        for (let q = 0; q < 8; q++) { const pt = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), q % 2 ? petal : petal2); pt.scale.set(0.6, 1.6, 0.6); pt.position.set(Math.cos(q * 0.785) * 0.16, 0.18, Math.sin(q * 0.785) * 0.16); pt.rotation.z = Math.cos(q * 0.785) * -0.6; pt.rotation.x = Math.sin(q * 0.785) * 0.6; fl.add(pt); }
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat(0xffd84d)); core.position.y = 0.25; fl.add(core);
        fl.position.set(px + 0.2, 0.17, pz); g.add(fl);
      }
    }
    // skill stones
    ["Python", "AI / ML", "Automation", "Data & DBMS", "Web", "Java · C++"].forEach((t, i) => {
      const a = (i / 6) * Math.PI * 2 + 0.5, st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), mat(0x9b8f80));
      st.position.set(Math.cos(a) * 7.4, 0.55, Math.sin(a) * 5.3); st.scale.y = 0.75; g.add(st);
      const l = label(t, 0.7, { bg: i === 0 ? "#3f7fd8" : "rgba(10,20,48,.85)" }); l.position.set(st.position.x, 1.9, st.position.z); g.add(l);
      tick.push((tt) => { l.position.y = 1.9 + Math.sin(tt * 1.4 + i) * 0.08; });
    });
    // ducks paddling in circles, leaving ripple rings
    const duckMat = mat(0xffffff), beak = mat(0xff9f1c);
    const ducks = [0, 2.1, 4.2].map((ph) => {
      const d = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), duckMat); body.scale.set(1.4, 0.8, 0.9); d.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), duckMat); head.position.set(0.42, 0.32, 0); d.add(head);
      const bk = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), beak); bk.rotation.z = -Math.PI / 2; bk.position.set(0.66, 0.3, 0); d.add(bk);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 5), duckMat); tail.rotation.z = Math.PI / 2.6; tail.position.set(-0.5, 0.15, 0); d.add(tail);
      d.userData.ph = ph; g.add(d); return d;
    });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
    const rings = Array.from({ length: 8 }, (_, k) => { const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), ringMat.clone()); r.rotation.x = -Math.PI / 2; r.userData = { born: -10 - k, noShadow: true }; g.add(r); return r; });
    let ri = 0, nextRing = 0;
    tick.push((t) => {
      pondU.time.value = t;
      ducks.forEach((d, k) => {
        const a = t * 0.18 + d.userData.ph, x = Math.cos(a) * (3.4 + k * 0.6), z = Math.sin(a) * (2.3 + k * 0.4);
        d.position.set(x, 0.2 + Math.sin(t * 3 + k) * 0.03, z); d.rotation.y = -a - Math.PI;
        d.children[1].position.y = 0.32 + Math.max(0, Math.sin(t * 2 + k * 2)) * 0.06;
      });
      if (t > nextRing) {
        const r = rings[ri++ % rings.length], d = ducks[ri % 3];
        r.position.set(d.position.x, 0.2, d.position.z); r.userData.born = t; nextRing = t + 0.7;
      }
      rings.forEach((r) => { const age = t - r.userData.born; r.visible = age < 2.4; if (r.visible) { r.scale.setScalar(0.3 + age * 0.9); r.material.opacity = 0.45 * (1 - age / 2.4); } });
    });
    g.position.copy(o); scene.add(g); }

  /* --- khet: paddy fields of projects (stop 3) ---
     ~3,000 instanced rice blades bend in a GPU wind shader (gusts roll across the field),
     the field grows outward from the centre when you arrive, project saplings pop up with a spring. */
  let brickStart = null, growStart = null;
  const fruits = [], field = { time: { value: 0 }, grow: { value: 0 } }, butterflies = [];
  let plantCrops = () => {}, pickRing = null, picked = null, khet = null;
  let scarecrow, pollen;
  { const o = obj(3), g = new THREE.Group();
    const W = 15, PLOT = 3, BUND = 0.55, ROWS = 4, depth = ROWS * PLOT + (ROWS + 1) * BUND;
    const z0 = -depth / 2 + BUND + PLOT / 2, rowZ = (r) => z0 + r * (PLOT + BUND);
    // earth bed, paddy water and the raised aal (bunds) between plots
    const bed = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.3, depth + 0.6), mat(0x6b4423)); bed.position.y = 0.05; g.add(bed);
    const bund = mat(0x8a6236), water = new THREE.MeshPhongMaterial({ color: 0x5f8a78, specular: 0xbfe0ee, shininess: 110, flatShading: false });
    khet = { g, W, depth, rowZ, bund, rows: [], sides: [] };
    for (let r = 0; r <= ROWS; r++) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, W, 4, 8), bund);
      b.rotation.z = Math.PI / 2; b.scale.set(1, 1, 0.85); b.position.set(0, 0.32, rowZ(r) - PLOT / 2 - BUND / 2); g.add(b); khet.rows.push(b);
    }
    for (const x of [-W / 2 - 0.3, W / 2 + 0.3]) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, depth, 4, 8), bund); b.rotation.x = Math.PI / 2; b.position.set(x, 0.32, 0); g.add(b); khet.sides.push(b);
    }
    for (let r = 0; r < ROWS; r++) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(W, PLOT), water); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.22, rowZ(r)); g.add(w);
    }
    // project saplings, one plot per row of the 2D field (bots · client work · tools · earlier harvests)
    const DEFAULT_CROPS = [
      [["restaurant", "🍛"], ["gym", "💪"], ["real_estate", "🏢"], ["salon", "💇"], ["coaching", "📚"], ["clinic", "🩺"]],
      [["boithok", "☕"], ["dearbro-ops", "🧥"]],
      [["engine", "🐍"], ["store", "🔐"], ["widget", "🧩"], ["pawst", "🐾"], ["mastermosai", "🧑‍🏫"], ["reels", "🎬"]],
      [["interior", "🛋️"], ["voice", "🎙️"], ["price", "🏠"]],
    ];
    const cropX = (c, n) => (c - (n - 1) / 2) * Math.min(2.5, (W - 2) / n);
    const spots = [];
    DEFAULT_CROPS.forEach((row, r) => row.forEach((_, c) => spots.push([cropX(c, row.length), rowZ(r)])));
    const emojiFont = "64px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
    plantCrops = (rows) => {
      fruits.splice(0).forEach((f) => g.remove(f.userData.plant));
      let k = 0;
      rows.forEach((row, r) => row.forEach(([id, emoji], c) => {
        const x = cropX(c, row.length), z = rowZ(Math.min(r, ROWS - 1));
        const p = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 2.2, 6), mat(0x4f9a3a)); stem.position.y = 1.1; p.add(stem);
        for (let l = 0; l < 4; l++) {
          const lf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 4), mat(l % 2 ? 0x62b047 : 0x4f9a3a));
          lf.scale.set(1.6, 0.25, 0.7); lf.position.set(0, 0.7 + l * 0.32, 0); lf.rotation.y = l * 1.7; lf.translateX(0.38); p.add(lf);
        }
        p.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        const f = label(emoji, 0.95, { bg: "rgba(255,246,220,.95)", font: emojiFont, radius: 60 });
        f.position.y = 2.75; f.userData = { base: 2.75, k: k++, id, sx: f.scale.x, sy: f.scale.y, plant: p, hl: -99 }; p.add(f); fruits.push(f);
        p.userData.fruit = f;
        p.position.set(x, 0.2, z); p.scale.setScalar(growStart === null ? 0.001 : 1); g.add(p);
      }));
    };
    plantCrops(DEFAULT_CROPS);
    // a glowing ring that marks the crop Pip recommends
    pickRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.95 }));
    pickRing.rotation.x = -Math.PI / 2; pickRing.visible = false; pickRing.userData.noShadow = true; g.add(pickRing);
    // rice: instanced blades with a wind + grow vertex shader
    const blade = new THREE.ConeGeometry(0.035, 1, 3, 4); blade.translate(0, 0.5, 0);
    const riceMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    riceMat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = field.time; sh.uniforms.uGrow = field.grow;
      sh.vertexShader = "uniform float uTime;\nuniform float uGrow;\n" + sh.vertexShader.replace("#include <project_vertex>", `
        vec4 mvPosition = vec4(transformed, 1.0);
        float hh = clamp(transformed.y, 0.0, 1.3);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          vec3 ip = instanceMatrix[3].xyz;
        #else
          vec3 ip = vec3(0.0);
        #endif
        float gr = clamp(uGrow * 2.4 - length(ip.xz) / 8.0, 0.0, 1.0);
        gr = gr * gr * (3.0 - 2.0 * gr);
        mvPosition.y = ip.y + (mvPosition.y - ip.y) * gr;
        float gust = sin(uTime * 1.25 - ip.x * 0.33 + ip.z * 0.12);
        float wv = (0.6 + 0.4 * gust) * sin(uTime * 2.7 + ip.x * 0.9 + ip.z * 0.7) * 0.3 + (gust * 0.5 + 0.5) * 0.45;
        mvPosition.x += wv * hh * hh * 0.42 * gr;
        mvPosition.z += wv * hh * hh * 0.14 * gr;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
    };
    const per = [];
    for (let r = 0; r < ROWS; r++) for (let x = -W / 2 + 0.3; x < W / 2 - 0.2; x += 0.42) for (let z = -PLOT / 2 + 0.3; z < PLOT / 2 - 0.2; z += 0.45) {
      const px = x + (rnd() - 0.5) * 0.12, pz = rowZ(r) + z + (rnd() - 0.5) * 0.12;
      if (spots.some(([sx, sz]) => Math.abs(sx - px) < 0.7 && Math.abs(sz - pz) < 0.6)) continue;
      for (let b = 0; b < 3; b++) per.push([px, pz, r]);
    }
    const rice = new THREE.InstancedMesh(blade, riceMat, per.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
    per.forEach(([x, z, r], i) => {
      e.set((rnd() - 0.5) * 0.5, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.5);
      const h = (r === 3 ? 0.85 : 0.75) + rnd() * 0.4;
      m4.compose(ps.set(x, 0.2, z), q.setFromEuler(e), sc.set(1, h, 1)); rice.setMatrixAt(i, m4);
      // last plot ("earlier harvests") is ripe and golden, the rest are young green
      col.setHSL(r === 3 ? 0.12 + rnd() * 0.03 : 0.26 + rnd() * 0.05, r === 3 ? 0.65 : 0.55, r === 3 ? 0.52 + rnd() * 0.08 : 0.36 + rnd() * 0.1);
      rice.setColorAt(i, col);
    });
    rice.frustumCulled = false; g.add(rice);
    // kaktarua (scarecrow) watching the crops
    scarecrow = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 6), mat(0x7a4a22)); pole.position.y = 1.8; scarecrow.add(pole);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), mat(0x7a4a22)); arm.rotation.z = Math.PI / 2; arm.position.y = 2.7; scarecrow.add(arm);
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.5), new THREE.MeshLambertMaterial({ map: stripes("#c0392b", "#f4d35e", 6) })); shirt.position.y = 2.4; scarecrow.add(shirt);
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), mat(0xb5562b)); pot.position.y = 3.35; scarecrow.add(pot);
    const face = label("◕‿◕", 0.32, { bg: null, color: "#fff", font: "800 60px sans-serif" }); face.position.set(0, 3.35, 0.45); scarecrow.add(face);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.55, 14), mat(0xd9b25a)); hat.position.y = 3.85; scarecrow.add(hat);
    scarecrow.position.set(W / 2 - 1.2, 0.2, rowZ(1) + PLOT / 2 + BUND / 2); g.add(scarecrow);
    // butterflies
    const wingG = new THREE.PlaneGeometry(0.32, 0.24); wingG.translate(0.16, 0, 0);
    [0xff9f1c, 0xffd84d, 0xffffff, 0xf472b6, 0x7dd3fc].forEach((c, k) => {
      const b = new THREE.Group(), wm = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
      const L = new THREE.Mesh(wingG, wm), R = new THREE.Mesh(wingG, wm); R.scale.x = -1; b.add(L, R);
      b.userData = { L, R, k }; g.add(b); butterflies.push(b);
    });
    // floating pollen
    const pp = [];
    for (let i = 0; i < 180; i++) pp.push((rnd() - 0.5) * W, 0.6 + rnd() * 2.6, (rnd() - 0.5) * depth);
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3));
    pollen = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xfff3b0, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
    pollen.userData.base = pp.slice(); g.add(pollen);
    g.position.copy(o); g.rotation.y = -0.35; scene.add(g); }

  // a small flock of birds that crosses the sky
  const flock = new THREE.Group();
  { const wm = mat(0x2d2a32);
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Group();
      const L = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.32), wm), R = L.clone();
      L.geometry = L.geometry.clone(); L.geometry.translate(-0.45, 0, 0); R.geometry = R.geometry.clone(); R.geometry.translate(0.45, 0, 0);
      b.add(L, R, new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), wm));
      b.position.set(-Math.abs(i - 3) * 1.4, Math.abs(i - 3) * 0.3, (i - 3) * 1.6); b.userData = { L, R, k: i }; flock.add(b);
    }
    scene.add(flock); }

  /* --- pathsala (stop 4): a lime-washed Bengal village school with a tiled roof, verandah, bell,
     a blackboard that writes itself, a waving flag, a banyan tree and books that fly like birds --- */
  let bellPivot = null, bellRing = -10;
  { const o = obj(4), g = new THREE.Group();
    const wall = mat(0xf0d9a0), trim = mat(0xfaf6ea), green = mat(0x2f7d4f), floor = mat(0xb9ab95);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(13, 0.6, 7.4), floor); plinth.position.set(0, 0.3, 0.4); g.add(plinth);
    for (let k = 0; k < 3; k++) { const h = 0.2 * (3 - k); const st = new THREE.Mesh(new THREE.BoxGeometry(3, h, 0.45), floor); st.position.set(0, h / 2, 4.3 - k * 0.42); g.add(st); }
    const body = new THREE.Mesh(new THREE.BoxGeometry(11, 3.6, 4.4), wall); body.position.set(0, 2.4, -0.7); g.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.35, 4.5), mat(0xc4643c)); band.position.set(0, 0.78, -0.7); g.add(band);
    for (const x of [-1.2, 1.2]) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.3, 0.12), green); d.position.set(x, 1.75, 1.56); g.add(d); }
    for (const x of [-4.2, -2.9, 2.9, 4.2]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.12), mat(0x203a2c)); w.position.set(x, 2.5, 1.56); g.add(w);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.2), green); fr.position.set(x, 3.1, 1.6); g.add(fr);
      for (let b = -1; b <= 1; b++) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 4), trim); bar.position.set(x + b * 0.25, 2.5, 1.64); g.add(bar); }
    }
    for (let k = 0; k < 6; k++) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.6, 10), trim); pl.position.set(-5.2 + k * 2.08, 2.4, 3.35); g.add(pl); }
    const slab = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.22, 2.4), trim); slab.position.set(0, 4.3, 2.4); slab.rotation.x = 0.06; g.add(slab);
    // terracotta tiled gable roof
    const tileTex = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d");
      x.fillStyle = "#b5462d"; x.fillRect(0, 0, 256, 128);
      for (let r = 0; r < 8; r++) for (let q = 0; q < 16; q++) { x.fillStyle = (r + q) % 3 ? "#c4583a" : "#a63e28"; x.beginPath(); x.arc(q * 16 + (r % 2) * 8 + 8, r * 16 + 16, 8, Math.PI, 0); x.fill(); x.strokeStyle = "rgba(60,20,10,.35)"; x.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1.5); return t; })();
    const tileMat = new THREE.MeshLambertMaterial({ map: tileTex });
    for (const sd of [-1, 1]) { const rf = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.2, 3.6), tileMat); rf.position.set(0, 5.2, -0.7 + sd * 1.45); rf.rotation.x = sd * 0.55; g.add(rf); }
    const gable = new THREE.Shape(); gable.moveTo(-2.3, 0); gable.lineTo(2.3, 0); gable.lineTo(0, 1.5); gable.closePath();
    const gMat = mat(0xf0d9a0, { side: THREE.DoubleSide });
    for (const x of [-5.5, 5.5]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), gMat); gm.rotation.y = Math.PI / 2; gm.position.set(x, 4.2, -0.7); g.add(gm); }
    // name board (Bengali + English)
    const nb = panel(1024, 200, 9.8, 1.92, (x, w, h) => {
      x.fillStyle = "#7a1f1a"; x.fillRect(0, 0, w, h); x.strokeStyle = "#f4d35e"; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
      x.fillStyle = "#ffe9c2"; x.textAlign = "center"; x.font = `700 84px ${BN}`; x.fillText("মাস্টারমশাইয়ের পাঠশালা", w / 2, 104);
      x.font = "800 46px Inter, sans-serif"; x.fillStyle = "#f4d35e"; x.fillText("MASTERMOSAI ER PATHSHALA", w / 2, 170);
    });
    nb.mesh.position.set(0, 5.05, 3.64); nb.mesh.rotation.x = -0.05; g.add(nb.mesh);
    const staff = label("Principal: Akash Master", 0.6, { bg: "rgba(10,20,48,.85)" }); staff.position.set(0, 8.3, -0.7); g.add(staff);
    // bell on a little frame, swings when you arrive
    const bf = new THREE.Group();
    for (const x of [-0.7, 0.7]) { const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.6, 6), mat(0x6e4a2a)); pp.position.set(x, 1.3, 0); bf.add(pp); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), mat(0x6e4a2a)); bar.rotation.z = Math.PI / 2; bar.position.y = 2.6; bf.add(bar);
    bellPivot = new THREE.Group(); bellPivot.position.y = 2.55;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 0.55, 14, 1, true), mat(0xe3b04b, { side: THREE.DoubleSide })); bell.position.y = -0.35; bellPivot.add(bell);
    const clap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(0x6b5a2a)); clap.position.y = -0.62; bellPivot.add(clap);
    bf.add(bellPivot); bf.position.set(-7.6, 0, 0.4); g.add(bf);
    // blackboard on an easel that writes itself in chalk
    const bb = panel(512, 320, 3.2, 2, (x, w, h) => { x.fillStyle = "#23412f"; x.fillRect(0, 0, w, h); });
    bb.mesh.position.set(5.8, 2.1, 4.62); bb.mesh.rotation.y = -0.35; g.add(bb.mesh);
    const bbFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 0.08), mat(0x7a4a22)); bbFrame.position.set(5.8, 2.1, 4.56); bbFrame.rotation.y = -0.35; g.add(bbFrame);
    for (const dx of [-1.3, 1.3]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), mat(0x7a4a22)); leg.position.set(5.8 + dx * Math.cos(0.35), 1.5, 4.5 + dx * Math.sin(0.35)); leg.rotation.x = 0.15; g.add(leg); }
    const HAND = "italic 600 44px 'Segoe Print','Comic Sans MS',cursive";
    const CHALK = [["অ আ ক খ", `600 46px ${BN}`], ["a² + b² = c²", HAND], ["F = m · a", HAND], ['print("Namaste")', "600 34px 'JetBrains Mono',monospace"]];
    const total = CHALK.reduce((n, [l]) => n + l.length, 0);
    let chalk = 0, shown = -1, wipeAt = 0;
    tick.push((t, dt, cur) => {
      if (Math.abs(cur - 4) > 1.2) return;
      if (chalk >= total) { if (!wipeAt) wipeAt = t + 4; if (t > wipeAt) { chalk = 0; wipeAt = 0; } } else chalk += dt * 9;
      const n = Math.floor(chalk); if (n === shown) return; shown = n;
      const x = bb.ctx; x.fillStyle = "#23412f"; x.fillRect(0, 0, 512, 320);
      x.fillStyle = "rgba(255,255,255,.06)"; for (let k = 0; k < 40; k++) x.fillRect((k * 97) % 512, (k * 53) % 320, 30, 2);
      let left = n; x.fillStyle = "rgba(250,250,240,.92)"; x.textBaseline = "top";
      CHALK.forEach(([line, font], r) => { if (left <= 0) return; x.font = font; x.fillText(line.slice(0, left), 28, 22 + r * 72); left -= line.length; });
      bb.tex.needsUpdate = true;
    });
    // tricolour on a pole, waving
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 7, 6), trim); pole.position.set(-8.8, 3.5, 5.6); g.add(pole);
    const fl = panel(240, 160, 1.8, 1.2, (x, w, h) => {
      x.fillStyle = "#ff9933"; x.fillRect(0, 0, w, h / 3); x.fillStyle = "#ffffff"; x.fillRect(0, h / 3, w, h / 3); x.fillStyle = "#138808"; x.fillRect(0, (2 * h) / 3, w, h / 3);
      x.strokeStyle = "#000080"; x.lineWidth = 2.5; x.beginPath(); x.arc(w / 2, h / 2, 22, 0, 7); x.stroke();
      for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w / 2 + Math.cos(a) * 22, h / 2 + Math.sin(a) * 22); x.lineWidth = 1; x.stroke(); }
    }, { side: THREE.DoubleSide });
    fl.mesh.geometry = new THREE.PlaneGeometry(1.8, 1.2, 14, 4); fl.mesh.geometry.translate(0.9, 0, 0);
    fl.mesh.position.set(-8.8, 6.4, 5.6); fl.mesh.userData.noShadow = true; g.add(fl.mesh);
    const fpos = fl.mesh.geometry.attributes.position, fx0 = Float32Array.from({ length: fpos.count }, (_, k) => fpos.getX(k));
    tick.push((t, dt, cur) => { if (Math.abs(cur - 4) > 1.5) return; for (let k = 0; k < fpos.count; k++) { const xx = fx0[k]; fpos.setZ(k, Math.sin(xx * 3 - t * 5) * 0.12 * xx); } fpos.needsUpdate = true; });
    // banyan (bot) tree with aerial roots
    const ban = new THREE.Group(), bark = mat(0x6b4a2e), leaf = mat(0x3f7f36);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 5, 9), bark); trunk.position.y = 2.5; ban.add(trunk);
    for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + rnd() * 1.2, 0), k % 2 ? leaf : mat(0x4a8f3e)); const a = (k / 9) * Math.PI * 2; c.position.set(Math.cos(a) * 3.2, 5.6 + rnd() * 1.4, Math.sin(a) * 2.6); c.scale.y = 0.7; ban.add(c); }
    for (let k = 0; k < 12; k++) { const a = rnd() * Math.PI * 2, r = 1.5 + rnd() * 2.4, root = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 4.6, 4), bark); root.position.set(Math.cos(a) * r, 2.6, Math.sin(a) * r * 0.8); ban.add(root); }
    ban.position.set(9.5, 0, 1.5); g.add(ban);
    // books flying over the school like a flock, covers flapping
    const covers = [0xd63a2f, 0x2f6bff, 0x2f7d4f, 0xe3b04b, 0x8e44ad, 0xff7a2f, 0x3f7fd8, 0x16a085, 0xc0392b], subj = ["Math", "Physics", "AI", "ML", "Python", "Website", "Coding", "CAT", "Verbal"];
    const books = covers.map((c, k) => {
      const b = new THREE.Group(), cm = mat(c), pg = mat(0xfffaf0);
      const L = new THREE.Group(), R = new THREE.Group();
      const lc = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.95), cm); lc.position.x = -0.35; L.add(lc);
      const lp = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.88), pg); lp.position.set(-0.33, 0.05, 0); L.add(lp);
      const rc = lc.clone(); rc.position.x = 0.35; R.add(rc); const rp = lp.clone(); rp.position.x = 0.33; R.add(rp);
      b.add(L, R);
      const tag = label(subj[k], 0.36, { bg: "rgba(10,20,48,.8)", font: `700 48px Inter, ${BN}` }); tag.position.y = 0.55; b.add(tag);
      b.userData = { L, R, k }; g.add(b); return b;
    });
    tick.push((t, dt, cur) => {
      books.forEach((b) => {
        const k = b.userData.k, a = t * 0.35 + (k / books.length) * Math.PI * 2;
        b.position.set(Math.cos(a) * 8.2, 8.6 + Math.sin(t * 1.2 + k) * 0.7, Math.sin(a) * 5 - 0.5);
        b.rotation.y = -a; b.rotation.z = Math.sin(t * 1.2 + k) * 0.15;
        const f = 0.25 + Math.abs(Math.sin(t * 5 + k)) * 0.9; b.userData.L.rotation.z = f; b.userData.R.rotation.z = -f;
      });
      bellPivot.rotation.z = Math.sin((t - bellRing) * 7) * 0.55 * Math.exp(-(t - bellRing) * 1.1);
      if (Math.abs(cur - 4) < 0.3 && t - bellRing > 9) bellRing = t;
    });
    g.position.copy(o); g.rotation.y = -0.4; scene.add(g); }

  /* --- the irrigation channel: water always flowing out of the pukur, through a gap in the aal, into the khet.
     All the pond's skills ride the current, by name, into the project field. --- */
  {
    const A = obj(2), kg = khet.g; kg.updateMatrixWorld(true);
    // where it enters the khet: the bund facing the pukur, at the middle of a plot
    const lp = kg.worldToLocal(A.clone()), d = new THREE.Vector2(lp.x, lp.z).normalize();
    const SX = khet.W / 2 + 0.3, SZ = khet.depth / 2 - 0.275;
    const viaSide = SX / Math.max(Math.abs(d.x), 1e-3) < SZ / Math.max(Math.abs(d.y), 1e-3);
    const inlet = new THREE.Vector3(), inward = new THREE.Vector3();
    function openGap(old, along, at, span) {                    // swap one bund for two pieces with a gap at `at`
      kg.remove(old);
      for (const [from, to] of [[-span / 2, at - 0.75], [at + 0.75, span / 2]]) {
        if (to - from < 0.2) continue;
        const piece = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, to - from, 4, 8), khet.bund);
        piece.rotation.copy(old.rotation); piece.scale.copy(old.scale); piece.position.copy(old.position);
        piece.position[along] = (from + to) / 2; kg.add(piece);
      }
    }
    if (viaSide) {
      const sx = Math.sign(d.x) || 1, ty = (SX / Math.abs(d.x)) * d.y;
      let best = 0; for (let r = 0; r < 4; r++) if (Math.abs(khet.rowZ(r) - ty) < Math.abs(khet.rowZ(best) - ty)) best = r;
      const gz = khet.rowZ(best);
      openGap(khet.sides[sx < 0 ? 0 : 1], "z", gz, khet.depth);
      inlet.set(sx * SX, 0, gz); inward.set(-sx, 0, 0);
    } else {
      const sz = Math.sign(d.y) || 1, gx = THREE.MathUtils.clamp((SZ / Math.abs(d.y)) * d.x, -khet.W / 2 + 1.2, khet.W / 2 - 1.2);
      openGap(khet.rows[sz < 0 ? 0 : khet.rows.length - 1], "x", gx, khet.W);
      inlet.set(gx, 0, sz * SZ); inward.set(0, 0, -sz);
    }
    const toWorld = (v) => kg.localToWorld(v.clone()).setY(0);
    const outer = toWorld(inlet.clone().addScaledVector(inward, -1.3)), gateW = toWorld(inlet), end = toWorld(inlet.clone().addScaledVector(inward, 1.4));
    // where it leaves the pukur: towards the khet, but not through one of the skill stones
    let ang = Math.atan2((outer.z - A.z) / 5.3, (outer.x - A.x) / 7.4);
    for (let i = 0; i < 6; i++) {
      const st = (i / 6) * Math.PI * 2 + 0.5, df = Math.atan2(Math.sin(ang - st), Math.cos(ang - st));
      if (Math.abs(df) < 0.4) ang = st + (df >= 0 ? 0.52 : -0.52);
    }
    const ell = (k) => new THREE.Vector3(A.x + Math.cos(ang) * 7.4 * k, 0, A.z + Math.sin(ang) * 5.3 * k);
    const start = ell(0.72), edge = ell(1.18);
    const pts = [start, edge];
    const mid = edge.clone().lerp(outer, 0.5); pts.push(clearOfRoad(mid, 5));
    pts.push(outer, gateW, end);
    const ch = new THREE.CatmullRomCurve3(pts), len = ch.getLength(), N = Math.ceil(len * 4), cp = [], cuv = [], ci = [];
    const sv = new THREE.Vector3(), sideAt = (u, v) => { const tg = ch.getTangentAt(u); return v.set(-tg.z, 0, tg.x).normalize(); };
    const inPond = (p) => ((p.x - A.x) / 7.0) ** 2 + ((p.z - A.z) / 5.0) ** 2 < 1;
    const inKhet = (p) => { const l = kg.worldToLocal(p.clone()); return Math.abs(l.x) < SX + 0.2 && Math.abs(l.z) < SZ + 0.2; };
    const yAt = (p) => 0.14 + 0.11 * (1 - THREE.MathUtils.smoothstep(p.distanceTo(gateW), 1.4, 4.5));   // rises a touch to meet the paddy water
    const bankL = [], bankR = [];
    for (let k = 0; k <= N; k++) {
      const u = k / N, p = ch.getPointAt(u); sideAt(u, sv); const y = yAt(p);
      cp.push(p.x + sv.x * 0.55, y, p.z + sv.z * 0.55, p.x - sv.x * 0.55, y, p.z - sv.z * 0.55);
      cuv.push((u * len) / 2.2, 1, (u * len) / 2.2, 0);
      if (k < N) { const a = k * 2; ci.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      if (!inPond(p) && !inKhet(p)) { bankL.push(p.clone().addScaledVector(sv, 0.72).setY(y - 0.03)); bankR.push(p.clone().addScaledVector(sv, -0.72).setY(y - 0.03)); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(cp, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(cuv, 2));
    geo.setIndex(ci); geo.computeVertexNormals();
    const c = document.createElement("canvas"); c.width = 256; c.height = 64; const x = c.getContext("2d");
    const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#2f7896"); gr.addColorStop(0.5, "#4fa6c6"); gr.addColorStop(1, "#2f7896");
    x.fillStyle = gr; x.fillRect(0, 0, 256, 64);
    x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = 3; x.lineCap = "round";
    for (let k = 0; k < 9; k++) { const y = 8 + ((k * 23) % 48), x0 = (k * 61) % 256; x.beginPath(); x.moveTo(x0, y); x.quadraticCurveTo(x0 + 14, y - 4, x0 + 30, y); x.stroke(); }
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
    const flow = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ map: tex, shininess: 120, specular: 0xdff4ff, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    flow.userData.noShadow = true; flow.receiveShadow = true; scene.add(flow);
    const mud = mat(0x8a6236);
    if (bankL.length > 3) for (const bk of [bankL, bankR]) scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bk), bankL.length * 2, 0.2, 6), mud));
    // a little bamboo sluice gate where it cuts through the aal
    const sl = new THREE.Group(), bam = mat(0xc9a86a); sl.position.copy(gateW); kg.getWorldQuaternion(sl.quaternion);
    const across = new THREE.Vector3(-inward.z, 0, inward.x);
    for (const sd of [-0.8, 0.8]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.1, 6), bam); post.position.copy(across).multiplyScalar(sd).setY(0.55); sl.add(post); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), bam); bar.position.y = 1.05; bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), across); sl.add(bar);
    scene.add(sl);
    // Python rides the current from the skills pond into the project field
    // every skill from the pond, by its full name, floats down the channel into the khet
    const SKILLS = [["Python", "পাইথন", "#3f7fd8"], ["AI / ML", "AI / ML", "#2f9e6e"], ["Automation", "অটোমেশন", "#e08a1e"], ["Data & DBMS", "ডেটা ও DBMS", "#7b4fc9"], ["Web", "ওয়েব", "#d6453c"], ["Java · C++", "Java · C++", "#4f5866"]];
    // a soft rounded glow the shape of a tile (the tile covers the middle; the blur spills out around it)
    const haloTex = (() => {
      const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d");
      x.shadowColor = "#fff"; x.shadowBlur = 34; x.fillStyle = "#fff";
      for (let k = 0; k < 3; k++) { x.beginPath(); x.roundRect(64, 40, 128, 48, 22); x.fill(); }
      return new THREE.CanvasTexture(c);
    })();
    const rideTiles = SKILLS.map(([en, bng, bg], i) => {
      const l = label(en, 0.58, { bg }); l.userData.ph = i / SKILLS.length; l.renderOrder = 2; scene.add(l);
      langTag(l, { en, bng }, 0.58, { bg });
      const halo = lampGlow(1); halo.material.map = haloTex; halo.material.color.set(bg).lerp(new THREE.Color(0xffffff), 0.25); halo.renderOrder = 1;   // shows at night only
      scene.add(halo); l.userData.halo = halo;
      return l;
    });
    const leaves = [0.17, 0.5, 0.84].map((ph) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.13), mat(0x6fbf4a)); l.userData.ph = ph; scene.add(l); return l; });
    const sign = label("Skills → projects 🌾", 0.48, { bg: "rgba(10,20,48,.85)" });
    const sp = ch.getPointAt(0.45); sign.position.set(sp.x, 1.9, sp.z); scene.add(sign);
    langTag(sign, { en: "Skills → projects 🌾", bng: "স্কিল → প্রজেক্ট 🌾" }, 0.48);
    const splash = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
    splash.rotation.x = -Math.PI / 2; splash.position.copy(end).setY(0.27); splash.userData.noShadow = true; scene.add(splash);
    const speed = 0.9 / len;                                         // ~0.9 m a second, never stops
    tick.push((t, dt) => {
      tex.offset.x -= dt * 0.55;
      const along = (o, lift, wob) => {
        const u = (t * speed + o.userData.ph) % 1, p = ch.getPointAt(u); sideAt(u, sv); const w = Math.sin(t * 1.3 + o.userData.ph * 9) * wob;
        o.position.set(p.x + sv.x * w, yAt(p) + lift, p.z + sv.z * w);
        const fade = Math.min(1, u * 12, (1 - u) * 12); return fade;
      };
      rideTiles.forEach((l) => {
        const f = along(l, 0.38 + Math.sin(t * 3 + l.userData.ph * 7) * 0.05, 0.15); l.material.opacity = f;
        const h = l.userData.halo; h.position.copy(l.position); h.scale.set(l.scale.x * 2, l.scale.y * 2.67, 1);
        h.material.opacity = f * (0.85 + Math.sin(t * 2.4 + l.userData.ph * 11) * 0.15);
      });
      leaves.forEach((l) => { along(l, 0.04, 0.25); l.rotation.y = t * 0.8 + l.userData.ph * 6; });
      sign.position.y = 1.9 + Math.sin(t * 1.4) * 0.07;
      const k = (t * 1.4) % 1; splash.scale.setScalar(0.6 + k * 1.6); splash.material.opacity = 0.6 * (1 - k);
    });
  }

  /* --- two books at a time leave the pathshala's flock, fly to the khet and sprinkle glowing dust on the crops --- */
  {
    const home = obj(4).add(new THREE.Vector3(0, 9, 0)), K = obj(3), over = K.clone().add(new THREE.Vector3(5.5, 4.6, 0));
    const pageGlow = new THREE.MeshStandardMaterial({ color: 0xfffaf0, emissive: 0xffd36b, emissiveIntensity: 0.55 });
    function courier(color) {
      const b = new THREE.Group(), cm = mat(color), L = new THREE.Group(), R = new THREE.Group();
      const lc = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.95), cm); lc.position.x = -0.35; L.add(lc);
      const lp = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.88), pageGlow); lp.position.set(-0.33, 0.05, 0); L.add(lp);
      const rc = lc.clone(); rc.position.x = 0.35; R.add(rc); const rp = lp.clone(); rp.position.x = 0.33; R.add(rp);
      const aura = lampGlow(2.2); aura.visible = true; lampGlows.splice(lampGlows.indexOf(aura), 1);   // a warm glow, day and night
      aura.material.color.set(0xffd36b); aura.material.opacity = 0.55; b.add(L, R, aura);
      b.scale.setScalar(1.25); b.userData = { L, R }; scene.add(b); return b;
    }
    const PAIRS = [[0x2f6bff, 0xe3b04b], [0xd63a2f, 0x16a085], [0x8e44ad, 0xff7a2f]];
    const pair = [courier(PAIRS[0][0]), courier(PAIRS[0][1])];
    // glowing sprinkles: a small pool of points that fall, settle on the paddy and twinkle out
    const NP = 420, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3), pv = new Float32Array(NP * 3), born = new Float32Array(NP).fill(-99);
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pc, 3));
    const dust = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.8, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    dust.frustumCulled = false; scene.add(dust);
    let pi = 0, trip = -1;
    const P = 20, bez = (a, c, b, u, out) => out.copy(a).multiplyScalar((1 - u) ** 2).addScaledVector(c, 2 * u * (1 - u)).addScaledVector(b, u * u);
    const ctrlOut = home.clone().lerp(over, 0.5).add(new THREE.Vector3(0, 7, 0)), ctrlBack = ctrlOut.clone().add(new THREE.Vector3(-4, 2, 0));
    const pos = new THREE.Vector3(), prev = [new THREE.Vector3(), new THREE.Vector3()], ease = (u) => u * u * (3 - 2 * u);
    tick.push((t, dt) => {
      const T = t % P, n = Math.floor(t / P);
      if (n !== trip) {                                           // a new pair of colours every trip
        trip = n; const cols = PAIRS[n % PAIRS.length];
        pair.forEach((b, j) => [b.userData.L.children[0], b.userData.R.children[0]].forEach((m) => (m.material = mat(cols[j]))));
      }
      pair.forEach((b, j) => {
        const sd = j ? 1.3 : -1.3;
        let scale = 1.25, sprinkling = false;
        if (T < 5) bez(home, ctrlOut, over, ease(T / 5), pos);                          // out from the flock
        else if (T < 12) {                                                             // figure-eights over the field
          const w = ((T - 5) / 7) * Math.PI * 2;
          pos.set(K.x + Math.cos(w) * 5.5, K.y + 4.6 + Math.sin(w * 2) * 0.4, K.z + Math.sin(w * 2) * 3.6 * (j ? -1 : 1)); sprinkling = true;
        } else if (T < 17) bez(over, ctrlBack, home, ease((T - 12) / 5), pos);            // back home
        else { pos.copy(home); scale = 0.001; }                                        // rejoin the flock for a bit
        pos.y += Math.sin(t * 1.6 + j) * 0.25; pos.x += T < 17 && !sprinkling ? sd * 0.6 : 0;
        b.position.copy(pos); b.scale.setScalar(scale);
        const v = pos.clone().sub(prev[j]); prev[j].copy(pos);
        if (v.lengthSq() > 1e-6) b.rotation.y = Math.atan2(v.x, v.z);
        b.rotation.z = Math.sin(t * 1.3 + j) * 0.15;
        const f = 0.25 + Math.abs(Math.sin(t * 6 + j * 1.7)) * 0.9; b.userData.L.rotation.z = f; b.userData.R.rotation.z = -f;
        if (sprinkling) for (let e = Math.random() < (dt * 55) % 1 ? Math.ceil(dt * 55) : Math.floor(dt * 55); e > 0; e--) {
          const i = pi++ % NP; born[i] = t;
          pp[i * 3] = pos.x + (Math.random() - 0.5) * 0.5; pp[i * 3 + 1] = pos.y - 0.2; pp[i * 3 + 2] = pos.z + (Math.random() - 0.5) * 0.5;
          pv[i * 3] = (Math.random() - 0.5) * 0.9; pv[i * 3 + 1] = -0.9 - Math.random() * 0.8; pv[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
        }
      });
      for (let i = 0; i < NP; i++) {
        const age = t - born[i];
        if (age > 3.2) { pc[i * 3] = pc[i * 3 + 1] = pc[i * 3 + 2] = 0; continue; }
        if (pp[i * 3 + 1] > 0.55) { pp[i * 3] += pv[i * 3] * dt; pp[i * 3 + 1] += pv[i * 3 + 1] * dt; pp[i * 3 + 2] += pv[i * 3 + 2] * dt; pv[i * 3] *= 0.985; pv[i * 3 + 2] *= 0.985; }
        const k = (1 - age / 3.2) * (0.65 + 0.35 * Math.sin(age * 18 + i));               // twinkle as it fades
        pc[i * 3] = 1 * k; pc[i * 3 + 1] = 0.84 * k; pc[i * 3 + 2] = 0.38 * k;
      }
      pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    });
  }

  /* --- rasta: milestones (stop 5) --- */
  [["10th · Moregram", -36, "দশম · মোরগ্রাম"], ["12th · Rampurhat", -27, "দ্বাদশ · রামপুরহাট"], ["2023 · B.Tech", -18, "২০২৩ · বি.টেক"], ["JU · AI & DS training", -9, "যাদবপুর · AI ও ডেটা সায়েন্স"], ["2023 · Eden Media × Mahindra", 0, "২০২৩ · Eden Media × Mahindra"], ["2025–26 · SAS", 9, "২০২৫–২৬ · SAS"]].forEach(([t, dz, tb], i) => {
    const p = curve.getPointAt(THREE.MathUtils.clamp(stopS[5] + dz / 400, 0, 1));
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 0.6), mat(0xffffff)); st.position.set(p.x + 4, 0.8, p.z); scene.add(st);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.6, 12, 1, false, 0, Math.PI), mat(0xff7a2f)); cap.rotation.z = Math.PI / 2; cap.rotation.y = Math.PI / 2; cap.position.set(p.x + 4, 1.6, p.z); scene.add(cap);
    const l = label(t, 0.55); l.position.set(p.x + 4, 2.6, p.z); scene.add(l);
    langTag(l, { en: t, bng: tb }, 0.55);
    tick.push((tt, dt, cur) => {               // labels pop in one after another as you walk the rasta
      const k = THREE.MathUtils.clamp((cur - 4.4) * 2.2 - i * 0.18, 0, 1), e = Math.max(0.001, easeOutBack(k));
      l.scale.set(l.userData.sx * e, l.userData.sy * e, 1);
      l.position.y = 2.6 + Math.sin(tt * 1.5 + i) * 0.06;
    });
  });
  // hurricane-lamp posts along the road (they glow at night)
  for (let u = 0.04; u < 0.98; u += 0.045) {
    if (stopS.some((v) => Math.abs(v - u) < 0.03)) continue;
    if (u > stopS[6] - 0.03 && u < stopS[6] + 28 / curve.getLength()) continue;     // the haat lane has its own lanterns
    const p = curve.getPointAt(u), tg = curve.getTangentAt(u), sd = new THREE.Vector3(-tg.z, 0, tg.x);
    const lp = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.4, 6), mat(0x4a3a2a)); post.position.y = 1.7; lp.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.06), mat(0x4a3a2a)); arm.position.set(0.3, 3.3, 0); lp.add(arm);
    const lm = new THREE.MeshLambertMaterial({ color: 0xfff1c1, emissive: 0x000000 }); litWindows.push(lm);
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 8), lm); lan.position.set(0.6, 3.0, 0); lp.add(lan);
    const gl = lampGlow(2.6); gl.position.set(0.6, 3.0, 0); lp.add(gl);
    lp.position.set(p.x - sd.x * 3.4, 0, p.z - sd.z * 3.4); lp.rotation.y = Math.atan2(sd.x, sd.z) + Math.PI / 2; scene.add(lp);
  }

  /* --- haat (stop 6): every stall "sells" a real website, its screenshot hangs as the shop sign --- */
  { const o = obj(6), g = new THREE.Group(), loader = new THREE.TextureLoader();
    const awnings = [["#ff7a2f", "#fff4e0"], ["#2f6bff", "#eaf1ff"], ["#2f7d4f", "#f0ffe8"], ["#d63a2f", "#fff0e8"]];
    awnings.push(["#7a3e12", "#fff1d6"], ["#8e44ad", "#f6ecff"]);
    const soonSign = () => panel(512, 316, 2.6, 1.6, (x, w, h) => {       // the stall that is still being set up
      x.fillStyle = "#2a1a10"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#c9a24a"; for (let k = 0; k < 9; k++) x.fillRect(0, k * 36, w, 5);   // shutter slats
      x.fillStyle = "#fff4d6"; x.textAlign = "center"; x.font = "800 58px Inter, sans-serif"; x.fillText("onustaan.com", w / 2, 130);
      x.fillStyle = "#ffb703"; x.beginPath(); x.roundRect(86, 170, w - 172, 74, 37); x.fill();
      x.fillStyle = "#2a1a10"; x.font = "800 40px Inter, sans-serif"; x.fillText("OPENING SOON", w / 2, 221);
    }).mesh;
    const ROAD_LEN = curve.getLength();
    const HAAT_SLOTS = [[1, 2.5], [-1, 6], [1, 9.5], [-1, 13], [1, 16.5], [-1, 20]];   // [side of the road, metres ahead]
    const STALLS = [["Dear Bro", "dearbro"], ["Maa Durga Traders", "maadurga"], ["DJ Biraj", "djbiraj"], ["PAWST", "pawst"], ["Cafe Boithok-Khana", "cafe-boithok", "LINK SOON"], ["Onustaan", null, "OPENING SOON"]];
    STALLS.forEach(([t, img, tag], i) => {
      const s = new THREE.Group();
      const table = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 1.5), mat(0x9a6a3a)); table.position.set(0, 0.5, 0.4); s.add(table);
      for (const x of [-1.45, 1.45]) for (const z of [-0.7, 1.1]) { const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, z < 0 ? 3.6 : 3.0, 5), mat(0x6e4a2a)); pp.position.set(x, z < 0 ? 1.8 : 1.5, z); s.add(pp); }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 2.3), new THREE.MeshLambertMaterial({ map: stripes(...awnings[i]) })); roof.position.set(0, 3.3, 0.2); roof.rotation.x = 0.2; s.add(roof);
      for (let q = 0; q < 8; q++) { const v = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.32, 3), mat(new THREE.Color(awnings[i][0]))); v.rotation.x = Math.PI; v.position.set(-1.5 + q * 0.43, 2.95, 1.42); s.add(v); }
      let sign;
      if (img) { const tex = loader.load(`assets/img/sites/${img}.jpg`); tex.colorSpace = THREE.SRGBColorSpace; sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ map: tex })); }
      else sign = soonSign();
      sign.position.set(0, 2.05, -0.66); s.add(sign);
      if (tag) {                                                        // a little swinging tag under the name
        const tg = label(tag, 0.34, { bg: "#ffb703", color: "#2a1a10", font: "800 44px Inter, sans-serif" }); tg.position.set(0, 3.62, 0.5); s.add(tg);
        tick.push((tt) => { tg.position.y = 3.62 + Math.sin(tt * 2.2 + i) * 0.06; });
      }
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 0.06), mat(0x3b2a1a)); frame.position.set(0, 2.05, -0.72); s.add(frame);
      for (let q = 0; q < 7; q++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), mat([0xff9f1c, 0xd63a2f, 0x7cb342, 0xffd84d][(q + i) % 4])); f.position.set(-1.1 + (q % 4) * 0.25, 1.12 + Math.floor(q / 4) * 0.2, 0.6 + (q % 2) * 0.2); s.add(f); }
      for (const x of [0.6, 1.1]) { const pot = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), mat(0xb5562b)); pot.scale.y = 0.85; pot.position.set(x, 1.22, 0.55); s.add(pot); }
      const l = label(t, 0.55); l.position.set(0, 4.15, 0.3); s.add(l);
      const lm = new THREE.MeshLambertMaterial({ color: 0xfff1c1, emissive: 0x000000 }); litWindows.push(lm);
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lm); lan.position.set(1.2, 2.85, 1.2); s.add(lan);
      const gl = lampGlow(2); gl.position.copy(lan.position); s.add(gl);
      const [side, d] = HAAT_SLOTS[i], uu = stopS[6] + d / ROAD_LEN;
      const rp = curve.getPointAt(uu), rt = curve.getTangentAt(uu), rs = new THREE.Vector3(-rt.z, 0, rt.x).normalize();
      s.position.copy(rp).addScaledVector(rs, side * 5.4).setY(0);
      const face = rs.clone().multiplyScalar(-side).addScaledVector(rt, -1.1).normalize();
      s.rotation.y = Math.atan2(face.x, face.z); scene.add(s);
      tick.push((tt) => { lan.position.x = 1.2 + Math.sin(tt * 1.6 + i) * 0.05; gl.position.x = lan.position.x; });
    });
    // bunting across the haat, fluttering
    const flags = [], fcols = [0xff7a2f, 0xffd84d, 0x2f6bff, 0x2f7d4f, 0xd63a2f, 0xf472b6];
    [4.25, 11.25, 18.25].forEach((d, line) => {
      const uu = stopS[6] + d / ROAD_LEN, rp = curve.getPointAt(uu), rt = curve.getTangentAt(uu), rs = new THREE.Vector3(-rt.z, 0, rt.x).normalize();
      const a = rp.clone().addScaledVector(rs, 5.6), b = rp.clone().addScaledVector(rs, -5.6);
      for (const end of [a, b]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.2, 5), mat(0x6e4a2a)); pole.position.copy(end).setY(2.6); scene.add(pole); }
      for (let q = 0; q <= 16; q++) {
        const k = q / 16, f = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.38, 3), mat(fcols[(q + line) % fcols.length]));
        f.position.lerpVectors(a, b, k).setY(4.95 - Math.sin(k * Math.PI) * 0.7); f.rotation.set(Math.PI, Math.atan2(rs.x, rs.z), 0);
        f.userData.q = q + line * 17; scene.add(f); flags.push(f);
      }
    });
    tick.push((t) => flags.forEach((f) => { f.rotation.z = Math.sin(t * 4 + f.userData.q * 0.7) * 0.35; }));
    g.position.copy(o); g.rotation.y = -0.3; scene.add(g); }

  /* --- dak ghar (stop 7): post office, the red post box, the postman's cycle, letters flying out --- */
  const letter = new THREE.Group();
  const mailables = [];                         // tap these to write to me
  { const o = obj(7), g = new THREE.Group(), red = mat(0xd63a2f);
    const office = hut(-4.6, -1.6, 1.5, litWindows); office.rotation.y = 0.22; g.add(office);      // the room stands alone on the left, everything else is on the right
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.6, 0.1), mat(0x7a3b1e)); door.position.set(0.95, 1.3, 2.58); office.add(door);
    const step = new THREE.Mesh(new THREE.BoxGeometry(2, 0.22, 0.8), mat(0xcbb892)); step.position.set(0.95, 0.11, 2.95); office.add(step);
    const ob = panel(768, 160, 4.8, 1, (x, w, h) => {
      x.fillStyle = "#d63a2f"; x.fillRect(0, 0, w, h); x.strokeStyle = "#ffd24a"; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10);
      x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `900 78px Inter, ${BN}`; x.fillText("DAK GHAR · ডাকঘর", w / 2, 108); });
    ob.mesh.scale.setScalar(1.2); ob.mesh.position.set(0, 4.35, 3.95);      // on the edge of the roof
     office.add(ob.mesh);
    const PX = 1.5, post = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 2, 8), mat(0x6e4a2a)); post.position.set(PX, 1, 0); g.add(post);
    const box = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.6, 18), red); box.position.set(PX, 3.3, 0); g.add(box);
    const top = new THREE.Mesh(new THREE.SphereGeometry(1.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), red); top.position.set(PX, 4.6, 0); g.add(top);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 0.2), mat(0x2a0d0a)); slot.position.set(PX, 4.15, 1.15); g.add(slot);
    const plate = label("DAK ✉", 0.75, { bg: "#f4d35e", color: "#5a1410" }); plate.position.set(PX, 3.1, 1.3); g.add(plate);
    mailables.push(post, box, top, slot, plate);
    const cyc = new THREE.Group(), steel = mat(0x222831);
    for (const x of [-0.85, 0.85]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 24), steel); w.position.set(x, 0.55, 0); cyc.add(w); }
    const fr1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), mat(0x2f6bff)); fr1.rotation.z = Math.PI / 2; fr1.position.set(0, 0.95, 0); cyc.add(fr1);
    const fr2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 5), mat(0x2f6bff)); fr2.rotation.z = 0.5; fr2.position.set(-0.3, 0.75, 0); cyc.add(fr2);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.15), steel); seat.position.set(-0.4, 1.2, 0); cyc.add(seat);
    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 5), steel); hbar.rotation.x = Math.PI / 2; hbar.position.set(0.75, 1.3, 0); cyc.add(hbar);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.3), mat(0x8a5a2b)); bag.position.set(-0.75, 1.15, 0.25); cyc.add(bag);
    cyc.position.set(2.1, 0, 2.6); cyc.rotation.set(0, 0.2, 0.08); g.add(cyc);
    const env = (c) => { const e = new THREE.Group(); e.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.92, 0.05), mat(c)));
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.46, 3), mat(0xe9d6ae)); fl.rotation.set(Math.PI / 2, 0, Math.PI); fl.scale.z = 0.05; fl.position.set(0, 0.24, 0.04); e.add(fl);
      const stamp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.02), mat(0xd63a2f)); stamp.position.set(0.48, 0.24, 0.04); e.add(stamp);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.06), mat(0x2f6bff)); edge.position.set(0, -0.42, 0); e.add(edge);
      return e; };
    letter.add(env(0xfffaf0)); letter.position.set(PX, 6.3, 0.6); g.add(letter);
    const flying = Array.from({ length: 6 }, (_, k) => { const e = env([0xfffaf0, 0xffe9c2, 0xe8f1ff][k % 3]); e.userData.k = k; g.add(e); return e; });
    tick.push((t, dt, cur) => {
      const near = Math.abs(cur - 7) < 1.3;
      flying.forEach((e) => {
        e.visible = near; if (!near) return;
        const k = e.userData.k, life = (t * 0.28 + k / 6) % 1, a = k * 1.05, r = life * 9;
        e.position.set(PX + Math.cos(a) * r * 0.8, 4.4 + Math.sin(life * Math.PI) * 3.4 + life * 1.6, 1.6 + Math.sin(a) * r * 0.4 + life * 2.4);
        e.rotation.set(Math.sin(life * 5 + k) * 0.5, Math.sin(life * 4 + k) * 0.9, Math.sin(life * 8) * 0.4);   // flutter, mostly face-on
        e.scale.setScalar(Math.max(0.001, Math.min(1, life * 6) * (1 - life * 0.4)));
      });
    });
    // a giant envelope that opens when you arrive; the letter inside rises up as the invitation
    const envBig = new THREE.Group(); envBig.position.set(6.6, 0.55, 0.4); envBig.rotation.y = -0.35; envBig.scale.setScalar(1.25); g.add(envBig);
    const easel = mat(0x6e4a2a);
    for (const x of [-1.2, 1.2]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), easel); lg.position.set(x, 1.1, -0.2); lg.rotation.x = -0.12; envBig.add(lg); }
    const E = new THREE.Group(); E.position.y = 3.2; envBig.add(E);
    const envBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 0.06), mat(0xe2cfa6)); envBack.position.z = -0.08; E.add(envBack);
    const note = panel(512, 300, 3, 1.76, (x, w, h) => {
      x.fillStyle = "#fffaf0"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(47,107,255,.18)"; x.lineWidth = 2; for (let k = 1; k < 8; k++) { x.beginPath(); x.moveTo(20, k * 36 + 10); x.lineTo(w - 20, k * 36 + 10); x.stroke(); }
      x.fillStyle = "#d63a2f"; x.fillRect(w - 96, 16, 76, 88); x.fillStyle = "#fffaf0"; x.fillRect(w - 88, 24, 60, 72);
      x.fillStyle = "#d63a2f"; x.font = "40px 'Segoe UI Emoji', sans-serif"; x.textAlign = "center"; x.fillText("🔥", w - 58, 76);
      x.strokeStyle = "rgba(20,30,80,.45)"; x.lineWidth = 3; x.beginPath(); x.arc(w - 120, 92, 34, 0, 7); x.stroke();
      x.textAlign = "left"; x.fillStyle = "#1b2a52";
      x.font = `800 40px ${BN}`; x.fillText("প্রিয় অতিথি,", 30, 64);
      x.font = "700 33px Inter, sans-serif"; x.fillText("Want a bot or a", 30, 124); x.fillText("website for your shop?", 30, 164);
      x.font = "900 36px Inter, sans-serif"; x.fillStyle = "#d63a2f"; x.fillText("Tap to write ✉️", 30, 232);
      x.font = "italic 600 22px Inter, sans-serif"; x.fillStyle = "#7a6a55"; x.fillText("— Aflame-d-Blue", 300, 276);
    });
    note.mesh.position.set(0, -0.2, 0); E.add(note.mesh); mailables.push(E);
    const pocket = panel(512, 300, 3.4, 1.5, (x, w, h) => {
      x.fillStyle = "#f1e4c8"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(120,90,50,.35)"; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.lineTo(w / 2, h * 0.55); x.lineTo(w, 0); x.stroke();
      for (let k = 0; k < 10; k++) { x.fillStyle = k % 2 ? "#d63a2f" : "#2f6bff"; x.fillRect(k * (w / 10), h - 14, w / 20, 14); }   // airmail edge
    });
    pocket.mesh.position.set(0, -0.35, 0.06); E.add(pocket.mesh);
    const flapPivot = new THREE.Group(); flapPivot.position.set(0, 1.1, 0.07); E.add(flapPivot);
    const tri = new THREE.Shape(); tri.moveTo(-1.7, 0); tri.lineTo(1.7, 0); tri.lineTo(0, -1.25); tri.lineTo(-1.7, 0);
    const flap = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat(0xe8d6b0, { side: THREE.DoubleSide })); flapPivot.add(flap);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), mat(0xb3121b)); seal.rotation.x = Math.PI / 2; seal.position.set(0, -1.1, 0.04); flapPivot.add(seal);
    tick.push((t, dt, cur) => {
      const k = THREE.MathUtils.clamp((cur - 6.35) / 0.55, 0, 1), e = k * k * (3 - 2 * k);
      flapPivot.rotation.x = e * Math.PI * 0.94; flapPivot.position.z = 0.07 - 0.2 * e;   // flap folds back behind the letter
      const r = THREE.MathUtils.clamp((cur - 6.6) / 0.4, 0, 1);
      note.mesh.position.y = -0.2 + (1 - Math.pow(1 - r, 3)) * 1.55 + Math.sin(t * 1.5) * 0.04 * r;   // letter slides out
      E.rotation.z = Math.sin(t * 0.9) * 0.015;
    });
    // pigeons carrying letters, circling the post box
    const pigeons = Array.from({ length: 4 }, (_, k) => {
      const b = new THREE.Group(), grey = mat(k % 2 ? 0x9aa3ad : 0xc5ccd3);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), grey); body.scale.set(1.6, 0.9, 0.9); b.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), grey); head.position.set(0.48, 0.14, 0); b.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 5), mat(0xf4a259)); beak.rotation.z = -Math.PI / 2; beak.position.set(0.66, 0.12, 0); b.add(beak);
      const wings = [1, -1].map((sd) => { const pv = new THREE.Group(); pv.position.set(0, 0.12, sd * 0.12);
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.7), grey); w.position.z = sd * 0.35; pv.add(w); b.add(pv); return [pv, sd]; });
      const tiny = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.02), mat(0xfffaf0)); tiny.position.set(0.1, -0.3, 0); b.add(tiny);
      b.userData = { k, wings }; g.add(b); return b;
    });
    tick.push((t, dt, cur) => {
      const near = cur > 6.55;
      pigeons.forEach((b) => {
        b.visible = near; if (!near) return;
        const { k, wings } = b.userData, a = t * (0.55 + k * 0.08) + k * 1.6, r = 4.5 + k * 0.9;
        b.position.set(Math.cos(a) * r, 6.5 + k * 0.6 + Math.sin(t * 1.3 + k) * 0.5, Math.sin(a) * r * 0.7);
        b.rotation.y = -a - Math.PI / 2; b.rotation.z = Math.sin(t * 1.3 + k) * 0.15;
        wings.forEach(([pv, sd]) => { pv.rotation.x = sd * Math.sin(t * 14 + k) * 0.7; });
      });
    });
    // parcels tied with jute twine by the office door, and a hanging lantern
    [[-4.6, 0.3, 0.9, 0xc69c6d], [-4.55, 0.95, 0.7, 0xb08457], [-3.7, 0.3, 0.8, 0xd2aa78]].forEach(([x, y, s, c]) => {
      const pc = new THREE.Group(); const bx = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s * 0.8), mat(c)); pc.add(bx);
      const tw = mat(0x6b4a24);
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(s + 0.02, s * 0.7 + 0.02, 0.05), tw); pc.add(t1);
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, s * 0.7 + 0.02, s * 0.8 + 0.02), tw); pc.add(t2);
      pc.position.set(x, y + s * 0.35, -0.6); pc.rotation.y = rnd() * 0.5; g.add(pc);
    });
    g.position.copy(o); g.rotation.y = -0.25; scene.add(g); }

  // scenery
  for (let i = 0; i < 70; i++) {
    const s = rnd() * 0.9, side = rnd() > 0.5 ? 1 : -1, z = 30 - rnd() * 330;
    const x = side * (16 + rnd() * 40) + (side > 0 ? 6 : 0);
    if (side > 0 && ROAD.some((r) => Math.abs(r.z - 7 - z) < 12)) continue;      // keep stop objects clear
    scene.add(rnd() > 0.35 ? tree(x, z, 0.8 + s) : palm(x, z, 0.8 + s));
  }
  for (let i = 0; i < 6; i++) scene.add(hut(-24 - rnd() * 30, -20 - i * 50, 0.7, litWindows));

  // clouds + fireflies
  const clouds = new THREE.Group(), cmat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  for (let i = 0; i < 10; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + rnd() * 2, 0), cmat); b.position.set(k * 3.5, rnd() * 1.5, 0); c.add(b); }
    c.position.set(-80 + rnd() * 160, 34 + rnd() * 10, 20 - i * 34); clouds.add(c);
  }
  scene.add(clouds);
  const ffGeo = new THREE.BufferGeometry(), ff = [];
  for (let i = 0; i < 160; i++) ff.push(-30 + rnd() * 60, 0.5 + rnd() * 4, 10 - rnd() * 300);
  ffGeo.setAttribute("position", new THREE.Float32BufferAttribute(ff, 3));
  const fireflies = new THREE.Points(ffGeo, new THREE.PointsMaterial({ color: 0xe8ff8a, size: 0.9, map: glowTex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(fireflies);

  /* --- people of the village: Priti Mom (the "Teacher of Discipline") at the house gate, Akash Master at the
     pathshala gate, children in white uniforms playing out front, and the visitor's cycle from the house --- */
  function person({ h = 1, skin = 0xc68a5e, top = 0xffffff, bottom = 0xffffff, hair = 0x1b1410, sari = 0, border = 0xd63a2f, bun = false, smile = false, book = false, frock = false, belt = false } = {}) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const skinM = mat(skin), topM = mat(top), botM = mat(bottom), hairM = mat(hair), shoe = mat(0x2a1a10);
    const legs = [-0.12, 0.12].map((sx) => {
      const pv = new THREE.Group(); pv.position.set(sx, 0.92, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.86, 6), frock || sari ? skinM : botM); leg.position.y = -0.43; pv.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), shoe); foot.position.set(0, -0.88, 0.05); pv.add(foot);
      body.add(pv); return pv;
    });
    if (sari) {                                                    // sari: a long skirt with a red border, and the pallu over the shoulder
      const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.4, 1.02, 12), mat(sari)); sk.position.y = 0.52; body.add(sk);
      const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.405, 0.41, 0.1, 12), mat(border)); bd.position.y = 0.06; body.add(bd);
    } else if (frock) {
      const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.42, 10), botM); sk.position.y = 0.86; body.add(sk);
    } else {
      const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.24, 8), botM); hip.position.y = 0.92; body.add(hip);
    }
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.64, 8), sari ? mat(sari) : topM); torso.position.y = 1.32; body.add(torso);
    if (sari) { const pal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.5), mat(border)); pal.position.set(0.02, 1.35, 0); pal.rotation.z = 0.55; body.add(pal); }
    if (belt) {                                                    // shirt tucked in: a leather belt with a brass buckle, and a collar
      const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.236, 0.236, 0.075, 12), mat(0x2a1a10)); bl.position.y = 1.03; body.add(bl);
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.065, 0.03), mat(0xd9b44a)); bk.position.set(0, 1.03, 0.235); body.add(bk);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.09, 10), topM); col.position.y = 1.67; body.add(col);
      for (const k of [0, 1, 2]) { const bt = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), mat(0xcfcfcf)); bt.position.set(0, 1.55 - k * 0.17, 0.215); body.add(bt); }
    }
    const arms = [-1, 1].map((sd) => {
      const pv = new THREE.Group(); pv.position.set(sd * 0.28, 1.58, 0);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.6, 6), sari ? skinM : topM); arm.position.y = -0.3; pv.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), skinM); hand.position.y = -0.62; pv.add(hand);
      body.add(pv); return pv;
    });
    if (book) { const bk = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.07), mat(0x7a1f1a)); bk.position.set(0, -0.6, 0.12); arms[0].add(bk); arms[0].rotation.x = -0.7; }
    const head = new THREE.Group(); head.position.y = 1.86; body.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), skinM));
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.215, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM); hairCap.position.y = 0.02; hairCap.rotation.x = smile ? -0.72 : -0.25; head.add(hairCap);
    if (bun) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), hairM); b.position.set(0, 0.02, -0.21); head.add(b); }
    if (sari) { const bindi = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), mat(0xc4161c)); bindi.position.set(0, 0.07, 0.195); head.add(bindi); }
    let face = null;
    if (smile) {                                                   // bright eyes, brows, and a smile that keeps coming back
      const ink = new THREE.MeshBasicMaterial({ color: 0x1a1210 }), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), lip = new THREE.MeshBasicMaterial({ color: 0xa8443c });
      const eyes = [-1, 1].map((sx) => { const e = new THREE.Group(); e.position.set(sx * 0.074, 0.03, 0.176); head.add(e);
        const w = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), white); w.scale.z = 0.5; e.add(w); const p = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), ink); p.position.set(0, -0.002, 0.011); e.add(p);
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.014, 0.02), hairM); b.position.set(sx * 0.076, 0.094, 0.176); b.rotation.z = sx * -0.2; head.add(b); return e; });
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), skinM); nose.position.set(0, 0, 0.205); head.add(nose);
      const half = new THREE.Shape(); half.moveTo(-0.082, 0); half.absarc(0, 0, 0.082, Math.PI, Math.PI * 2, false); half.lineTo(-0.082, 0);
      const mouth = new THREE.Group(); mouth.position.set(0, -0.055, 0.203); mouth.rotation.x = 0.28; head.add(mouth);
      const m1 = new THREE.Mesh(new THREE.ShapeGeometry(half, 16), lip); mouth.add(m1);
      const teeth = new THREE.Mesh(new THREE.PlaneGeometry(0.118, 0.022), white); teeth.position.set(0, -0.013, 0.004); mouth.add(teeth);
      face = { eyes, mouth, teeth };
    }
    g.scale.setScalar(h);
    g.userData = { legs, arms, body, head, face };
    return g;
  }
  function bicycle(frame = 0x2f6bff) {
    const cyc = new THREE.Group(), steel = mat(0x222831), fr = mat(frame), wheels = [];
    for (const x of [-0.85, 0.85]) {
      const w = new THREE.Group(); w.position.set(x, 0.55, 0);
      w.add(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 24), steel));
      for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.02, 0.02), mat(0x9aa3ad)); sp.rotation.z = (k * Math.PI) / 3; w.add(sp); }
      cyc.add(w); wheels.push(w);
    }
    const f1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.6, 5), fr); f1.rotation.z = Math.PI / 2; f1.position.set(0, 0.95, 0); cyc.add(f1);
    const f2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 5), fr); f2.rotation.z = 0.5; f2.position.set(-0.3, 0.75, 0); cyc.add(f2);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.16), steel); seat.position.set(-0.4, 1.22, 0); cyc.add(seat);
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 5), steel); hb.rotation.x = Math.PI / 2; hb.position.set(0.75, 1.32, 0); cyc.add(hb);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.42), mat(0xb8864b)); basket.position.set(1.05, 1.12, 0); cyc.add(basket);
    cyc.userData.wheels = wheels;
    return cyc;
  }
  const people = [];
  // Priti Mom waits at the house gate (a little bamboo gate in front of the dawa)
  { const o = obj(1), g = new THREE.Group(); g.position.copy(o); scene.add(g);
    const bam = mat(0xc9a86a);
    for (const x of [-1.5, 1.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 7), bam); p.position.set(x, 1.25, 5.2); g.add(p); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 7), bam); bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.45, 5.2); g.add(bar);
    const mom = person({ h: 1.25, sari: 0x1f8a70, border: 0xd63a2f, bun: true, skin: 0xc48a60 }); mom.position.set(2.4, 0, 5.4); mom.rotation.y = -0.55; g.add(mom);
    const tag = label("Priti Mom", 0.5, { bg: "rgba(10,20,48,.85)" }); tag.position.set(2.4, 3.05, 5.4); g.add(tag);
    langTag(tag, { en: "Priti Mom", bng: "প্রীতি মা" }, 0.5);
    const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.11), mat(0xe2b85a)); ruler.position.set(0, -0.98, 0.02); mom.userData.arms[1].add(ruler);
    people.push({ p: mom, stop: 1, wave: true });
    // her title gets stamped above her when you arrive, holds for a while, then fades (and comes back if you linger)
    const stamp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0 }));
    stamp.position.set(2.4, 3.95, 5.4); stamp.visible = false; g.add(stamp);
    let stampLang = "", sw = 1, sh = 0.3, shownAt = -1, inside = false;
    const drawStamp = (L) => {
      const text = L === "bng" ? "“শৃঙ্খলার শিক্ষিকা”" : "“Teacher of Discipline”";
      const c = document.createElement("canvas"), x = c.getContext("2d"), font = L === "bng" ? `700 70px ${BN}` : "italic 700 68px Georgia, 'Times New Roman', serif";
      x.font = font; const tw = Math.ceil(x.measureText(text).width);
      c.width = tw + 190; c.height = 150;
      x.fillStyle = "#fff6dc"; x.beginPath(); x.roundRect(6, 6, c.width - 12, c.height - 12, 22); x.fill();
      x.lineWidth = 9; x.strokeStyle = "#c62f25"; x.stroke();
      x.setLineDash([10, 8]); x.lineWidth = 3; x.strokeStyle = "#e0a93a"; x.beginPath(); x.roundRect(20, 20, c.width - 40, c.height - 40, 14); x.stroke(); x.setLineDash([]);
      x.font = "64px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif"; x.textBaseline = "middle"; x.fillText("📏", 34, c.height / 2 + 4);
      x.font = font; x.fillStyle = "#7a1f1a"; x.textAlign = "center"; x.fillText(text, (c.width + 80) / 2, c.height / 2 + 4);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      stamp.material.map?.dispose(); stamp.material.map = tex; stamp.material.needsUpdate = true;
      sh = 0.82; sw = sh * (c.width / c.height);
    };
    tick.push((t, dt, cur) => {
      const L = document.documentElement.dataset.lang || "en";
      if (L !== stampLang) { stampLang = L; drawStamp(L); }
      const d = Math.abs(cur - 1);
      if (d < 0.25 && (!inside || t - shownAt > 30)) { inside = true; shownAt = t; }
      if (d > 0.7) inside = false;
      const e = shownAt < 0 ? 99 : t - shownAt - 0.9;          // a beat after you stop, then: thud
      let sc = 0, op = 0, rot = -0.05;
      if (e >= 0 && e < 0.4) { const k = e / 0.4, q = 1 - (1 - k) ** 3; sc = 1.9 - 0.9 * q; op = Math.min(1, k * 2.5); rot = -0.05 + (1 - q) * 0.3; }
      else if (e >= 0.4 && e < 8.5) { sc = 1 + Math.sin((e - 0.4) * 2) * 0.02 + Math.max(0, 0.06 - (e - 0.4) * 0.3) * Math.sin((e - 0.4) * 40); op = 1; }
      else if (e >= 8.5 && e < 9.3) { const k = (e - 8.5) / 0.8; sc = 1 - k * 0.25; op = 1 - k; stamp.position.y = 3.95 + k * 0.4; }
      if (e < 8.5) stamp.position.y = 3.95;
      stamp.visible = op > 0.01; stamp.material.opacity = op; stamp.material.rotation = rot;
      stamp.scale.set(sw * sc, sh * sc, 1);
    });
  }
  // the pathshala gate: Akash Master with his book; children in white playing in the yard
  { const o = obj(4), g = new THREE.Group(); g.position.copy(o); scene.add(g);
    const brick = mat(0xb4643a), lime = mat(0xf3ead2);
    const GX = -1.3, GZ = 8.2;                        // the gate, in front of the yard
    for (const x of [GX - 2.2, GX + 2.2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.5, 0.6), brick); p.position.set(x, 1.25, GZ); g.add(p);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.8), lime); cap.position.set(x, 2.59, GZ); g.add(cap);
    }
    const master = person({ h: 1.6, top: 0xfbfbf8, bottom: 0x16171b, hair: 0x2a2420, smile: true, book: true, belt: true, skin: 0xb98058 });
    master.position.set(GX - 0.7, 0, GZ + 1.7); master.rotation.y = -0.35; g.add(master);
    const t1 = label("Akash Master", 0.45, { bg: "rgba(10,20,48,.85)" }); t1.position.set(GX - 0.7, 0.32, GZ + 2.7); g.add(t1);
    people.push({ p: master, stop: 4, nod: true }); langTag(t1, { en: "Akash Master", bng: "আকাশ মাস্টার" }, 0.45);
    const kids = [];
    const KID_SKIN = [0xc68a5e, 0xb07a52, 0xd29a6c, 0xa86f48, 0xc48a60, 0xbd8458, 0xd6a070, 0xb57c50];
    for (let k = 0; k < 8; k++) {
      const kid = person({ h: 0.6 + (k % 3) * 0.05, top: 0xffffff, bottom: 0xffffff, frock: k % 3 === 1, bun: k % 3 === 1, skin: KID_SKIN[k] });
      g.add(kid);
      kids.push({ kid, k, mode: k < 6 ? "run" : "jump", ph: k * 0.78, sp: 0.55 + (k % 4) * 0.08, dir: k % 2 ? 1 : -1 });
    }
    tick.push((t, dt, cur) => {
      const near = Math.abs(cur - 4) < 1.6; kids.forEach((c) => (c.kid.visible = near)); if (!near) return;
      kids.forEach((c) => {
        const u = c.kid.userData;
        if (c.mode === "run") {                     // chasing round the yard (a game of chhowa-chhuyi)
          const a = c.dir * t * c.sp + c.ph, x = -0.8 + Math.cos(a) * 3.8, z = 6.2 + Math.sin(a) * 0.9;
          const vx = -Math.sin(a) * 3.8 * c.dir, vz = Math.cos(a) * 0.9 * c.dir;
          c.kid.position.set(x, Math.abs(Math.sin(t * 11 + c.k)) * 0.08, z); c.kid.rotation.y = Math.atan2(vx, vz);
          const sw = Math.sin(t * 11 + c.k) * 0.9;
          u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw; u.arms[0].rotation.x = -sw * 0.8; u.arms[1].rotation.x = sw * 0.8;
        } else {                                    // two at the side, jumping (hopscotch)
          const hop = Math.abs(Math.sin(t * 4 + c.k));
          c.kid.position.set(c.k === 6 ? 4.2 : 3.4, hop * 0.45, 6.6 + (c.k === 6 ? 0 : 0.5)); c.kid.rotation.y = -0.6;
          u.arms[0].rotation.z = -0.4 - hop * 0.9; u.arms[1].rotation.z = 0.4 + hop * 0.9;
          u.legs[0].rotation.x = -hop * 0.4; u.legs[1].rotation.x = -hop * 0.2;
        }
      });
    });
  }
  const tmpFace = new THREE.Vector3();
  // grown-ups: small idle sway, a wave when you arrive at their stop, the master nods over his book
  tick.push((t, dt, cur) => {
    people.forEach(({ p, stop, wave, nod }, k) => {
      const u = p.userData, near = Math.abs(cur - stop) < 0.6;
      u.body.rotation.z = Math.sin(t * 0.9 + k) * 0.025;
      if (wave) { const target = near ? 2.5 + Math.sin(t * 6 + k) * 0.35 : 0.08; u.arms[1].rotation.z += (target - u.arms[1].rotation.z) * Math.min(1, dt * 6); }
      if (nod) {                                               // he looks down at his book, looks up at you, and smiles; again and again
        const c = (t % 4.2) / 4.2, on = THREE.MathUtils.smoothstep(c, 0.12, 0.3) * (1 - THREE.MathUtils.smoothstep(c, 0.82, 0.97)), giggle = on * Math.sin(t * 9) * 0.03;
        tmpFace.setFromMatrixPosition(p.matrixWorld); const yaw = Math.atan2(camera.position.x - tmpFace.x, camera.position.z - tmpFace.z) - p.rotation.y, turn = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        u.head.rotation.x = 0.22 * (1 - on) - 0.06 * on + giggle; u.head.rotation.y = THREE.MathUtils.clamp(turn, -1.1, 1.1) * (0.35 + 0.65 * on); u.head.rotation.z = Math.sin(t * 1.5) * 0.08 * on;
        const { eyes, mouth, teeth } = u.face, blink = (t % 3.1) < 0.13 ? 0.1 : 1;
        mouth.scale.set(0.62 + 0.5 * on, 0.14 + 0.72 * on + giggle * 3, 1); teeth.visible = on > 0.3; eyes.forEach((e) => { e.scale.set(1, blink * (1 - 0.18 * on), 1); });
      }
    });
  });
  // the post office address, on a little signboard by the post box
  { const o = obj(7), g = new THREE.Group(); g.position.copy(o); scene.add(g);
    const sb = panel(768, 230, 4.4, 1.32, (x, w, h) => {
      x.fillStyle = "#fffaf0"; x.fillRect(0, 0, w, h); x.strokeStyle = "#d63a2f"; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12);
      x.textAlign = "center"; x.fillStyle = "#d63a2f"; x.font = "900 50px Inter, sans-serif"; x.fillText("VILL + P.O. MOREGRAM", w / 2, 66);
      x.fillStyle = "#1b2a52"; x.font = "700 32px Inter, sans-serif"; x.fillText("Dist. Murshidabad · West Bengal · PIN 742226", w / 2, 124);
      x.font = `700 33px ${BN}`; x.fillText("গ্রাম ও পোঃ মোরগ্রাম, মুর্শিদাবাদ · ৭৪২২২৬", w / 2, 186);
    });
    // low, on the right, under the big letter: it hides nothing
    sb.mesh.position.set(6.9, 1.15, 2.7); sb.mesh.rotation.y = -0.35; g.add(sb.mesh);
    for (const dx of [-1.7, 1.7]) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1, 6), mat(0x6e4a2a)); lg.position.set(6.9 + dx * Math.cos(0.35), 0.5, 2.62 + dx * Math.sin(0.35)); g.add(lg); }
  }
  // the visitor's cycle: parked at the house gate; in the cycle view it rides beside Pip for the rest of the tour
  const ride = bicycle(0xd63a2f), rider = person({ h: 0.95, top: 0x3f7fd8, bottom: 0x2b2f3a, skin: 0xc68a5e });
  rider.position.set(-0.4, 0.36, 0); rider.rotation.y = Math.PI / 2; rider.userData.legs.forEach((l) => (l.rotation.x = -1.1)); rider.userData.arms.forEach((a) => (a.rotation.x = -1.1)); ride.add(rider);
  scene.add(ride);
  const parked = obj(1).add(new THREE.Vector3(-2.7, 0, 5.4)), rp = new THREE.Vector3(), rt = new THREE.Vector3();
  let rideDist = 0, lastRide = null, roadLen = 0, haatFwd = -6;
  const SAME_SIDE = new Set([2, 3, 4, 7]);
  // at the haat Pip keeps you company on the left of your view: find where to stop so his head sits there
  const pA = new THREE.Vector3(), pT = new THREE.Vector3(), pS = new THREE.Vector3(), pH = new THREE.Vector3();
  function pipOnLeft(s) {
    if (view() === VIEW.wide) return -2;      // wide screens: the card covers the left, stop close so the stalls fill the free side, Pip beside them on the left
    curve.getPointAt(THREE.MathUtils.clamp(s, 0.0005, 0.9995), pH);
    const hf = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect);
    const target = hf * 0.55;
    let best = -6, bestErr = Infinity;
    for (let off = -18; off <= 4; off += 1) {
      const uu = THREE.MathUtils.clamp(s - 0.003 + off / roadLen, 0.0005, 0.9995);
      curve.getPointAt(uu, pA); curve.getTangentAt(uu, pT); pS.set(-pT.z, 0, pT.x).normalize();
      const dd = tmpFoc.copy(FOCUS[6]).sub(pA).dot(pS);
      pA.addScaledVector(pS, -Math.sign(dd || 1) * Math.min(8, Math.max(2.4, (ROOM[6] || 13) - 3 - Math.abs(dd))));
      const lx = FOCUS[6].x - pA.x, lz = FOCUS[6].z - pA.z, px = pH.x - pA.x, pz = pH.z - pA.z;
      const a = Math.atan2(px * lz - pz * lx, px * lx + pz * lz);          // + = to the left of where you look
      // keep Pip a few steps away (not filling the view) and the stalls close enough to see
      const err = Math.abs(a - target) + (Math.hypot(px, pz) < 8 ? 1 : 0) + (Math.hypot(lx, lz) > 20 ? 1 : 0);
      if (err < bestErr) { bestErr = err; best = off; }
    }
    return best;
  }
  function rideCycle(s, t, cur) {
    // only in the cycle view does it leave the house; in the drone view it stays parked at the gate
    const k = mode === "cycle" || povMix > 0.02 ? THREE.MathUtils.smoothstep(cur, 1.05, 1.6) : 0;
    // level with Pip's head while riding; at a stop, roll a little past Pip so his long body stays behind you, not across the view
    const ns = Math.min(ROAD.length - 1, Math.round(cur)), atStop = ns > 1 ? 1 - THREE.MathUtils.smoothstep(Math.abs(cur - ns), 0.15, 0.5) : 0;
    roadLen ||= curve.getLength();
    if (ns === 6 && atStop > 0) haatFwd = THREE.MathUtils.lerp(haatFwd, pipOnLeft(s), 0.08);
    const fwd = ns === 6 ? haatFwd : AHEAD[ns] || 5;
    const u = THREE.MathUtils.clamp(s - 0.003 + (fwd / roadLen) * atStop, 0.0005, 0.9995);
    curve.getPointAt(u, rp); curve.getTangentAt(u, rt);
    // ride on the far side of the road; at a stop, pull over to the verge AWAY from the place, so all of it fits in your eyes
    tmpSide.set(-rt.z, 0, rt.x).normalize();
    let side = -2.4;
    if (atStop > 0) {
      const d = tmpFoc.copy(FOCUS[ns]).sub(rp).dot(tmpSide), want = (ROOM[ns] || 13) - 3;   // d: how far the place is to the side
      // pukur, khet, pathshala, dak ghar: pull over on their own side of the road, so Pip (on the road) is never between you and them
      const away = SAME_SIDE.has(ns) ? Math.sign(d || 1) * 3.2 : -Math.sign(d || 1) * Math.min(LAT[ns] || 8, Math.max(2.4, want - Math.abs(d)));
      side = THREE.MathUtils.lerp(side, away, atStop);
    }
    rp.addScaledVector(tmpSide, side);
    // still too close to take it all in? brake earlier on the road (the camera stays in your eyes, the cycle just stops sooner)
    if (atStop > 0 && ns !== 6) {
      const want = ROOM[ns] || 13; let u2 = u;
      for (let it = 0; it < 4; it++) {
        const dist = Math.hypot(FOCUS[ns].x - rp.x, FOCUS[ns].z - rp.z);
        if (dist >= want - 0.3) break;
        u2 = THREE.MathUtils.clamp(u2 - ((want - dist) * 1.2 / roadLen) * atStop, 0.0005, 0.9995);
        curve.getPointAt(u2, rp); curve.getTangentAt(u2, rt); tmpSide.set(-rt.z, 0, rt.x).normalize(); rp.addScaledVector(tmpSide, side);
      }
    }
    rp.lerpVectors(parked, rp, k);
    const heading = Math.atan2(-rt.z, rt.x);
    ride.position.copy(rp); ride.rotation.set(0, THREE.MathUtils.lerp(-0.75, heading, k), k < 0.02 ? 0.12 : 0);
    if (lastRide) rideDist += lastRide.distanceTo(rp); lastRide = (lastRide || new THREE.Vector3()).copy(rp);
    ride.userData.wheels.forEach((w) => (w.rotation.z = -rideDist / 0.55));
    rider.visible = k > 0.02;
    const pedal = rideDist * 2.2;
    rider.userData.legs[0].rotation.x = -1.1 + Math.sin(pedal) * 0.45; rider.userData.legs[1].rotation.x = -1.1 - Math.sin(pedal) * 0.45;
  }
  const tmpSide = new THREE.Vector3(), tmpFoc = new THREE.Vector3();
  const ROOM = [0, 0, 0, 17, 18, 12, 14, 17];         // how far back you stop from each place, so all of it fits in your eyes
  const LAT = [0, 0, 8, 8, 8, 8, 8, 8], AHEAD = [0, 0, 7, 7, 5, -8, 5, 5]; if (window.innerWidth < window.innerHeight) { ROOM[7] = 21; ROOM[3] = 27; AHEAD[2] = -9; AHEAD[3] = -16; }      // a narrow screen: stop a little earlier, so the place and Pip both fit

  const pip = new VillagePip(scene, curve, stopS[0] + 0.012, renderer.capabilities.maxTextureSize >= 4096, Math.min(window.innerWidth, window.innerHeight) < 700);
  const codeCanvas = document.createElement("canvas"), codeCtx = codeCanvas.getContext("2d");
  codeCanvas.width = 1024; codeCanvas.height = 120;
  const codeTex = new THREE.CanvasTexture(codeCanvas); codeTex.colorSpace = THREE.SRGBColorSpace;
  const codeBubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: codeTex, transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
  codeBubble.renderOrder = 10; codeBubble.userData.noShadow = true; codeBubble.scale.set(0.75 * 1024 / 120, 0.75, 1); scene.add(codeBubble);
  let codeUntil = -1, nextCodeAt = 0, hopAt = -9, lastCode = "";
  function showCode(line, t, hold = 2.8) {
    const font = "700 40px 'JetBrains Mono', Consolas, 'Courier New', monospace";
    const CW = codeCanvas.width, h = 96;                 // fixed canvas size: the GPU texture keeps its size, only the pixels change
    codeCtx.clearRect(0, 0, CW, codeCanvas.height);
    codeCtx.font = font;
    const w = Math.min(CW - 4, Math.ceil(codeCtx.measureText(line).width) + 64), x0 = (CW - w) / 2;
    codeCtx.fillStyle = "rgba(12,22,46,.92)"; codeCtx.beginPath(); codeCtx.roundRect(x0 + 2, 2, w - 4, h - 4, 26); codeCtx.fill();
    codeCtx.strokeStyle = "#ffd84d"; codeCtx.lineWidth = 4; codeCtx.stroke();
    codeCtx.beginPath(); codeCtx.moveTo(CW / 2 - 16, h - 4); codeCtx.lineTo(CW / 2, h + 18); codeCtx.lineTo(CW / 2 + 16, h - 4); codeCtx.fillStyle = "rgba(12,22,46,.92)"; codeCtx.fill();
    codeCtx.textBaseline = "middle"; codeCtx.textAlign = "left";
    codeCtx.fillStyle = "#7ee787"; codeCtx.fillText(">", x0 + 22, h / 2 + 2);
    codeCtx.fillStyle = "#e6edf3"; codeCtx.fillText(line, x0 + 52, h / 2 + 2);
    codeTex.needsUpdate = true;
    codeUntil = t + hold; lastCode = line;
  }
  const randomCode = () => { let l; do { l = CODE_LINES[Math.floor(Math.random() * CODE_LINES.length)]; } while (l === lastCode); return l; };
  scene.traverse((o) => {
    if (!o.isMesh || o.userData.noShadow || o === sky) return;
    if (o.material && o.material.transparent) return;
    o.castShadow = !o.isInstancedMesh; o.receiveShadow = true;
  });
  ground.castShadow = false; roadMesh.castShadow = false;

  /* ------------------------------------------------ theme */
  const day = { sky: 0xbfe6ff, hemi: 1.1, sun: 1.5, ground: 0x74b45d, road: 0xd8a96f };
  const nite = { sky: 0x0b1430, hemi: 0.35, sun: 0.35, ground: 0x24452f, road: 0x5a4630 };
  function setNight(n) {
    const p = n ? nite : day;
    skyU.top.value.set(n ? 0x050a1c : 0x5fa8f0); skyU.bottom.value.set(n ? 0x1d2d55 : 0xd6efff);
    scene.fog.color.set(n ? 0x1d2d55 : 0xd6efff); stars.visible = n; lampGlows.forEach((g) => (g.visible = n));
    hemi.intensity = p.hemi; sun.intensity = p.sun; sun.color.set(n ? 0x9fb4ff : 0xfff1c1);
    ground.material.color.set(p.ground); roadMat.color.set(p.road);
    sunBall.material.color.set(n ? 0xf3efd2 : 0xffc94a);
    litWindows.forEach((m) => m.emissive.set(n ? 0xffc04d : 0x000000));
    fireflies.visible = n; clouds.visible = !n; flock.visible = !n; pollen.visible = !n;
  }
  setNight(night);

  /* ------------------------------------------------ scroll → tour */
  let centers = [], leaves = [], cur = 0, target = 0, enterAt = null, lastStop = -1, offX = 0;
  function measure() {
    const vh = window.innerHeight, rects = STOPS.map((id) => document.getElementById(id)?.getBoundingClientRect());
    centers = rects.map((r, i) => (i === 0 || !r ? vh / 2 : r.top + window.scrollY - vh * 0.25));   // arrive a little before the card
    // stay at a stop while its card is on screen (long cards like the khet one), move on only near its end
    leaves = rects.map((r, i) => {
      if (i === 0 || !r || i === STOPS.length - 1) return centers[i];
      const end = r.bottom + window.scrollY - vh * 0.9;
      return THREE.MathUtils.clamp(end, centers[i], centers[i + 1] - vh * 0.45);
    });
  }
  function progress() {
    const y = window.scrollY + window.innerHeight / 2, vh = window.innerHeight;
    for (let i = 0; i < centers.length - 1; i++) {
      // on the cycle you park at each place and look around: ride on only when the next place is close
      const lv = mode === "cycle" && i > 0 ? Math.max(leaves[i], centers[i + 1] - vh * 0.5) : leaves[i];
      if (y < lv) return i;
      if (y < centers[i + 1]) return i + THREE.MathUtils.clamp((y - lv) / (centers[i + 1] - lv), 0, 1);
    }
    return STOPS.length - 1;
  }
  const rv0 = document.querySelector("#reveal .f2 img");
  const view = () => (window.innerWidth >= 1000 || window.innerWidth > window.innerHeight * 1.15 ? VIEW.wide : VIEW.tall);
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = view().fov; camera.clearViewOffset(); offX = 0; camera.updateProjectionMatrix(); measure();
  }
  window.addEventListener("resize", resize);
  new ResizeObserver(measure).observe(document.body);
  resize();
  pip.build(view() === VIEW.tall, view().fov);
  if (rv0) pip.loadMe(rv0.getAttribute("src"), renderer).catch(() => { pip.noMe = true; });

  const NAMES = [["Swagat", "স্বাগত"], ["Ghar", "ঘর"], ["Pukur", "পুকুর"], ["Khet", "খেত"], ["Mastermosai er Pathshala", "মাস্টারমশাইয়ের পাঠশালা"], ["Rasta", "রাস্তা"], ["Haat", "হাট"], ["Dak ghar", "ডাকঘর"]];
  const flash = document.createElement("div"); flash.className = "stop-flash"; flash.setAttribute("aria-hidden", "true"); document.body.appendChild(flash);
  function showFlash(i) {
    if (i === 0) return;
    const L = document.documentElement.dataset.lang || "en", local = {};
    const big = L === "bng" ? NAMES[i][1] : (i === 4 && local[L]) || NAMES[i][0], small = L === "bng" ? NAMES[i][0] : (i === 4 && (L === "en" || L === "hi") ? "Mastermosai = School Master · " : "") + NAMES[i][1];
    flash.innerHTML = `<small>Stop ${i} / 7</small><b>${big}</b><span lang="${L === "bng" ? "en" : "bn"}">${small}</span><i></i>`;
    flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go");
  }
  let typing = null, autoMin = 0;
  function say(i) { if (mode === "cycle" && i > 0) { bubble?.querySelector(".pip-text").replaceChildren(); clearInterval(typing); return; } sayText(((lines && lines()) || LINES)[STOPS[i]]); }
  function sayText(text) {
    if (!bubble) return;
    const el = bubble.querySelector(".pip-text");
    clearInterval(typing); el.textContent = "";
    if (reduced) { el.textContent = text; return; }
    bubble.classList.remove("auto-min", "pop"); clearTimeout(autoMin); void bubble.offsetWidth; bubble.classList.add("pop");
    const chars = Array.from(text);                            // whole characters, so emoji never show half-typed
    let k = 0; typing = setInterval(() => {
      el.textContent = chars.slice(0, ++k).join("");
      if (k >= chars.length) { clearInterval(typing); if (window.innerWidth < 700) autoMin = setTimeout(() => bubble.classList.add("auto-min"), 5000); }
    }, 18);
  }

  const clock = new THREE.Clock();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  /* ---- two ways to take the tour: the drone view (default), or riding the cycle from his house beside Pip ---- */
  const VTXT = {
    en: { q: "How do you want to see the village?", drone: "Drone view", droneS: "fly above, the classic tour", cycle: "Ride beside Pip", cycleS: "first person, on his cycle", hop: "Hop on! 🚲 Tring tring… I slither, you pedal. Stay beside me!", fly: "Back up in the sky! 🚁 I'll keep leading from down here.", scared: "I know you're scared of snakes 🤣", bite: "I don't bite. 😌" },
    bng: { q: "গ্রামটা কীভাবে দেখবে?", drone: "ড্রোন ভিউ", droneS: "উপর থেকে, আগের মতো", cycle: "পিপের পাশে সাইকেলে", cycleS: "নিজের চোখে, সাইকেল চালিয়ে", hop: "উঠে পড়ো! 🚲 ক্রিং ক্রিং… আমি এঁকেবেঁকে চলি, তুমি প্যাডেল করো। আমার পাশে থেকো!", fly: "আবার আকাশে! 🚁 আমি নিচ থেকে পথ দেখাচ্ছি।", scared: "জানি জানি, তুমি সাপে ভয় পাও 🤣", bite: "আমি কামড়াই না। 😌" },
    bn: { q: "Gram-ta kibhabe dekhbe?", drone: "Drone view", droneS: "upor theke, aager moto", cycle: "Pip-er pashe cycle-e", cycleS: "nijer chokhe, cycle chaliye", hop: "Uthe poro! 🚲 Kring kring… ami eNkebeNke choli, tumi pedal koro. Amar pashe theko!", fly: "Abar akashe! 🚁 Ami niche theke rasta dekhachhi.", scared: "Jani jani, tumi shap-e bhoy pao 🤣", bite: "Ami kamrai na. 😌" },
    hi: { q: "Gaon kaise dekhna hai?", drone: "Drone view", droneS: "upar se, pehle jaisa", cycle: "Pip ke saath cycle pe", cycleS: "apni aankhon se, cycle chalate hue", hop: "Chalo baitho! 🚲 Tring tring… main reng ke chalunga, tum pedal maaro. Mere saath rehna!", fly: "Phir aasmaan mein! 🚁 Main neeche se raasta dikhata hoon.", scared: "Pata hai, tumhe saanpon se darr lagta hai 🤣", bite: "Main kaatta nahi. 😌" },
  };
  const vt = () => VTXT[document.documentElement.dataset.lang] || VTXT.en;
  const TIPS = {
    en: { more: "Read more", close: "Back to the village", s: ["", "His ghar! 🏠 Priti Mom keeps the discipline here. The walls are his education.", "My home, the pukur! 🪷 His skills float here. Python first.", "His khet grows projects, not rice. 🌾 Tap any plant!", "Akash Master is smiling at you! 😄 Each room here teaches a subject.", "Every milestone here is one step of his journey. 🛤️", "The haat! 🛍️ Every stall is a website he built.", "Dak ghar, last stop! 📮 Tap the red box and write to him."] },
    bng: { more: "আরও পড়ো", close: "গ্রামে ফিরি", s: ["", "এটা ওর ঘর! 🏠 প্রীতি মা এখানে শৃঙ্খলা সামলান। দেয়ালগুলো ওর পড়াশোনা।", "এই পুকুর আমার ঘর! 🪷 ওর দক্ষতা এখানে ভাসে। সবার আগে পাইথন।", "ওর খেতে ধান নয়, প্রজেক্ট ফলে। 🌾 যে কোনো গাছে ট্যাপ করো!", "আকাশ মাস্টার তোমায় দেখে হাসছে! 😄 এখানে এক এক ঘরে এক এক বিষয়।", "প্রতিটা মাইলফলক ওর পথচলার এক একটা ধাপ। 🛤️", "গ্রামের হাট! 🛍️ প্রতিটা দোকান ওর বানানো ওয়েবসাইট।", "ডাকঘর, শেষ স্টপ! 📮 লাল বাক্সে ট্যাপ করে ওকে চিঠি লেখো।"] },
    bn: { more: "Aro poro", close: "Gram-e phiri", s: ["", "Eta oor ghar! 🏠 Priti Mom ekhane discipline dekhen. Deyal gulo oor porashona.", "Ei pukur amar ghor! 🪷 Oor skill gulo ekhane bhashe. Shobar age Python.", "Oor khet-e dhaan noy, project phole. 🌾 Je kono gachh-e tap koro!", "Akash Master tomay dekhe hashchhe! 😄 Ekhane ek ek ghor-e ek ek bishoy.", "Protiti milestone oor journey-r ek ek ta dhaap. 🛤️", "Gramer haat! 🛍️ Protiti dokan oor banano website.", "Dak ghar, shesh stop! 📮 Lal box-e tap kore oke chithi lekho."] },
    hi: { more: "Aur padho", close: "Gaon mein wapas", s: ["", "Yeh uska ghar! 🏠 Discipline Priti Mom sambhalti hain. Deewarein uski padhai hain.", "Ye pukur mera ghar hai! 🪷 Uski skills yahan tairti hain. Sabse pehle Python.", "Iske khet mein dhaan nahi, project ugte hain. 🌾 Kisi bhi paudhe pe tap karo!", "Akash Master aapko dekh ke muskura rahe hain! 😄 Yahan har kamre mein ek vishay.", "Har milestone uske safar ka ek kadam hai. 🛤️", "Gaon ka haat! 🛍️ Har stall uski banayi website hai.", "Dak ghar, aakhri stop! 📮 Laal box pe tap karke use chitthi likho."] },
  };
  const tips = () => TIPS[document.documentElement.dataset.lang] || TIPS.en, page = document.documentElement;
  const pop = document.createElement("div"); pop.className = "pip-pop"; pop.setAttribute("role", "status"); pop.hidden = true;
  pop.innerHTML = '<p></p><button type="button"></button>';
  const shut = document.createElement("button"); shut.type = "button"; shut.className = "card-shut"; shut.hidden = true;
  document.body.append(pop, shut);
  let stillFor = 0, popStop = -1, popTimer = null, popUntil = 0, openCard = null, lastY = -1;
  function showPop(text, stop = -1, secs = 0) {
    const p = pop.querySelector("p"), b = pop.querySelector("button"), chars = Array.from(text); let k = 0;
    clearInterval(popTimer); popStop = stop; popUntil = secs ? clock.elapsedTime + secs : 0; b.hidden = stop < 1; b.textContent = tips().more + " ›"; pop.hidden = false; pop.classList.remove("in"); pip.speaking = true;
    p.textContent = text; pop.style.width = p.style.height = ""; pop.style.width = `${Math.ceil(pop.getBoundingClientRect().width / (parseFloat(getComputedStyle(pop).scale) || 1)) + 1}px`; p.style.height = `${p.offsetHeight}px`; if (!reduced) p.textContent = ""; pop.classList.add("in");      // the bubble keeps its size while he "types"
    if (!reduced) popTimer = setInterval(() => { p.textContent = chars.slice(0, ++k).join(""); if (k >= chars.length) { clearInterval(popTimer); pip.speaking = false; } }, 22); else pip.speaking = false;
  }
  function hidePop() { if (pop.hidden) return; clearInterval(popTimer); pop.hidden = true; popStop = -1; pip.speaking = false; }
  function closeCard(stay = true) {
    if (!openCard) return; const id = openCard.id; openCard.classList.remove("card-open"); openCard = null; shut.hidden = true; stillFor = 0; page.classList.remove("card-on"); measure();
    if (stay) { window.scrollTo({ top: centers[STOPS.indexOf(id)] - window.innerHeight / 2 + 4, behavior: "instant" }); lastY = window.scrollY; }
  }
  pop.querySelector("button").addEventListener("click", (e) => {
    e.stopPropagation(); const el = document.getElementById(STOPS[popStop]); hidePop(); if (!el) return;
    closeCard(false); openCard = el; el.classList.add("card-open"); page.classList.add("card-on"); measure(); shut.textContent = "✕ " + tips().close; shut.hidden = false;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 118, behavior: "smooth" }); shut.focus({ preventScroll: true });
  });
  shut.addEventListener("click", (e) => { e.stopPropagation(); closeCard(); });
  // the page is shorter without the cards: keep standing at the same stop when they come and go
  function setCards(cycle) {
    const at = Math.round(cur); closeCard(false); hidePop(); page.classList.toggle("cycle-on", cycle); measure();
    if (at > 0) window.scrollTo({ top: centers[at] - window.innerHeight / 2 + 4, behavior: "instant" });
  }
  const popAt = new THREE.Vector3(), navA = STOPS.map((id) => document.querySelector(`.nav nav a[data-stop="${id}"]`));
  function guidePops(t, dt) {
    bubble?.classList.toggle("at-gate", cur < 0.6);
    if (mode !== "cycle" || enterAt !== null) { hidePop(); return; }
    const y = window.scrollY, moved = Math.abs(y - lastY) > 2; lastY = y;
    const near = Math.round(cur), parked = near > 0 && Math.abs(cur - near) < 0.03 && povMix > 0.6 && !page.classList.contains("intro-on");
    if (parked && navA[near] && !navA[near].classList.contains("on")) navA.forEach((a) => a?.classList.toggle("on", a === navA[near]));
    stillFor = moved || !parked || openCard ? 0 : stillFor + dt;
    if (openCard && near !== STOPS.indexOf(openCard.id) && Math.abs(cur - near) < 0.3) closeCard(false);      // rode on: the card folds away
    if (popUntil ? t > popUntil || (moved && stillFor === 0 && t > popUntil - 1.5) : popStop >= 0 && (moved || !parked)) hidePop();
    if (stillFor > 1.5 && pop.hidden && !openCard && chooser.hidden && popStop !== near) showPop(tips().s[near], near);
    if (pop.hidden) return;
    // beside his head, inside the screen
    popAt.copy(pip.head.position).project(camera); const w = window.innerWidth, h = window.innerHeight, bw = pop.offsetWidth, bh = pop.offsetHeight, on = popAt.z < 1 && Math.abs(popAt.x) < 1.05 && Math.abs(popAt.y) < 1.05;
    const hx = on ? ((popAt.x + 1) / 2) * w : w / 2, hy = on ? ((1 - popAt.y) / 2) * h : h * 0.8;
    const x = THREE.MathUtils.clamp(hx - bw * (w > 700 ? 0.86 : 0.6), 10, w - bw - 10), under = h > w * 1.1;      // on a phone he speaks from below, over the grass, so the place stays in view
    const top = THREE.MathUtils.clamp(under ? Math.max(hy + h * 0.1, h * 0.68) : hy - bh - Math.max(46, h * 0.07), 70, h - bh - 16);
    pop.style.transform = `translate(${x.toFixed(1)}px,${top.toFixed(1)}px)`; pop.style.setProperty("--tail", `${THREE.MathUtils.clamp(hx - x, 22, bw - 22).toFixed(0)}px`); pop.classList.toggle("under", under); pop.classList.toggle("no-tail", !on || (!under && hy < top + bh));
  }
  let mode = "drone", viewChosen = false;
  try { const v = localStorage.getItem("village-view"); if (v === "cycle" || v === "drone") { mode = v; viewChosen = true; } } catch (e) { /* private mode */ }
  if (mode === "cycle") { page.classList.add("cycle-on"); measure(); }
  const chooser = document.createElement("div"); chooser.className = "view-pick"; chooser.hidden = true; chooser.setAttribute("role", "group");
  const viewBtn = document.createElement("button"); viewBtn.type = "button"; viewBtn.className = "view-toggle"; viewBtn.hidden = true;
  document.body.append(chooser, viewBtn);
  let vLang = "";
  function drawViewUI() {
    const x = vt(); vLang = document.documentElement.dataset.lang || "en";
    chooser.setAttribute("aria-label", x.q);
    chooser.innerHTML = `<b>${x.q}</b><div>` +
      `<button type="button" data-v="drone"${mode === "drone" ? ' class="on"' : ""}><span aria-hidden="true">🚁</span><strong>${x.drone}</strong><small>${x.droneS}</small></button>` +
      `<button type="button" data-v="cycle"${mode === "cycle" ? ' class="on"' : ""}><span aria-hidden="true">🚲</span><strong>${x.cycle}</strong><small>${x.cycleS}</small></button></div>`;
    viewBtn.textContent = mode === "cycle" ? `🚁 ${x.drone}` : `🚲 ${x.cycle}`;
  }
  drawViewUI();
  function bell() {                                            // tring tring, unless the music is switched off
    try { if (localStorage.getItem("village-music") === "off") return; } catch (e) { /* private mode */ }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = (bell.ctx ||= new AC()); if (ctx.state === "suspended") ctx.resume();
    for (const d of [0, 0.17]) {
      const t0 = ctx.currentTime + d, g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
      g.connect(ctx.destination);
      for (const f of [2300, 2300 * 1.51, 2300 * 2.2]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(g); o.start(t0); o.stop(t0 + 0.62); }
    }
  }
  // picking the drone view: a cheeky flash, Pip promises he doesn't bite, then the tour goes on
  const joke = document.createElement("div"); joke.className = "snake-joke"; joke.setAttribute("role", "status"); joke.hidden = true; document.body.appendChild(joke);
  let jokeTimers = [];
  function snakeJoke() {
    jokeTimers.forEach(clearTimeout); jokeTimers = [];
    joke.textContent = vt().scared; joke.hidden = false; joke.classList.remove("go"); void joke.offsetWidth; joke.classList.add("go");
    jokeTimers.push(setTimeout(() => { sayText(vt().bite); hopAt = clock.elapsedTime; }, 1700));
    jokeTimers.push(setTimeout(() => { joke.hidden = true; }, 3000));
    jokeTimers.push(setTimeout(() => say(Math.max(0, lastStop)), 5200));
  }
  function setMode(m) {
    viewChosen = true; chooser.hidden = true;
    try { localStorage.setItem("village-view", m); } catch (e) { /* private mode */ }
    const changed = m !== mode;
    mode = m; drawViewUI(); if (changed) setCards(m === "cycle");
    if (m === "drone") { snakeJoke(); return; }
    jokeTimers.forEach(clearTimeout); joke.hidden = true;
    if (changed) { bell(); showPop(vt().hop, -1, 5); }
  }
  chooser.addEventListener("click", (e) => { const b = e.target.closest("button[data-v]"); if (b) setMode(b.dataset.v); });
  viewBtn.addEventListener("click", () => setMode(mode === "cycle" ? "drone" : "cycle"));
  let cardMix = 0, povMix = 0, pickAt = -1, povInit = false;
  const povPos = new THREE.Vector3(), povLook = new THREE.Vector3(), povAim = new THREE.Vector3(), eye = new THREE.Vector3();
  // where the rider looks when arriving at each stop
  // at the ghar the visitor stands on the road at eye height, looking at the gate, before getting on the cycle
  const STAND_W = obj(1).add(new THREE.Vector3(-7, 1.75, 13)), STAND_T = obj(1).add(new THREE.Vector3(-11, 1.75, 21));
  const FOCUS = [obj(0), obj(1).add(new THREE.Vector3(0, 1.9, 3.5)), obj(2), obj(3), obj(4).add(new THREE.Vector3(-1.5, 4.2, 5)), obj(5), obj(6), obj(7).add(new THREE.Vector3(0, 2.4, 2))].map((v) => (v.y < 1 ? v.setY(2.2) : v)); if (window.innerWidth < window.innerHeight) FOCUS[3].x -= 3;      // phones: look at the near half of the field, Pip stands beside it
  /* your guide has to be where you can see him: at each stop, find the spot on the road a little to the left of what you look at */
  const guideAt = STOPS.map((_, i) => (i > 1 ? 8 : 0)), gSpot = new THREE.Vector3(); let guideTurn = 0;
  function guideSpot(ns, dt) {
    const tall = view() !== VIEW.wide, hf = Math.atan(Math.tan(THREE.MathUtils.degToRad(tall ? 82 : 64) / 2) * camera.aspect), lx = FOCUS[ns].x - povPos.x, lz = FOCUS[ns].z - povPos.z;
    let best = 8, err = Infinity, ang = 0;
    for (let off = -22; off <= 32; off += 1) {
      curve.getPointAt(THREE.MathUtils.clamp(stopS[ns] + 0.012 + off / roadLen, 0.0005, 0.9995), gSpot);
      const px = gSpot.x - povPos.x, pz = gSpot.z - povPos.z, d = Math.hypot(px, pz), a = Math.atan2(px * lz - pz * lx, px * lx + pz * lz);      // + = to the left
      const e = Math.abs(a - hf * 0.55) + Math.max(0, 8.5 - d) * 0.16 + Math.max(0, hf * 0.4 - a) * 1.5 + Math.max(0, d - 15) * 0.05 + Math.max(0, Math.abs(a) - hf * 0.7 - 0.3) * 6;      // never where you cannot see him
      if (e < err) { err = e; best = off; ang = a; }
    }
    guideAt[ns] += (best - guideAt[ns]) * (1 - Math.exp(-dt * 2.5));
    const over = THREE.MathUtils.clamp(ang - hf * 0.8, 0, 0.38) + Math.min(0, THREE.MathUtils.clamp(ang + hf * 0.7, -0.3, 0)); guideTurn += (over - guideTurn) * (1 - Math.exp(-dt * 2.5));      // still at the edge? turn your eyes a little towards him
  }
  function cycleView(s, t, dt) {
    const L = document.documentElement.dataset.lang || "en"; if (L !== vLang) drawViewUI();
    // offer the choice once you have reached the ghar (and Pip has said his line)
    const atGhar = Math.abs(cur - 1) < 0.3;
    if (atGhar && pickAt < 0) pickAt = t;
    if (!atGhar && cur < 0.7) pickAt = -1;
    if (!viewChosen && atGhar && pickAt >= 0 && t - pickAt > 2.4 && chooser.hidden && !chooser.dataset.done) { drawViewUI(); chooser.hidden = false; chooser.dataset.done = "1"; }
    if (!chooser.hidden && cur > 1.7) chooser.hidden = true;   // rode on without choosing: stay in the drone
    viewBtn.hidden = cur < 0.85 || !chooser.hidden || enterAt !== null;
    const want = mode === "cycle" ? THREE.MathUtils.smoothstep(cur, 0.55, 0.95) : 0;
    povMix += (want - povMix) * (reduced ? 1 : 1 - Math.exp(-dt * 2.2));
    if (povMix < 0.002) { povMix = want ? povMix : 0; if (offX) { camera.clearViewOffset(); offX = 0; } return; }
    const m = povMix * povMix * (3 - 2 * povMix), riding = THREE.MathUtils.smoothstep(cur, 1.05, 1.6);
    ride.updateMatrixWorld(true);
    povPos.copy(eye.set(-0.25, 2.3 + Math.sin(rideDist * 4.4) * 0.035 * riding, 0)); ride.localToWorld(povPos);
    const tall = view() !== VIEW.wide;
    povPos.lerpVectors(tall ? STAND_T : STAND_W, povPos, riding);                 // at the ghar you stand by the gate, then get on the cycle
    // look down the road while riding, and turn towards each stop as you arrive
    curve.getPointAt(Math.min(0.9995, s + 0.035), povAim); povAim.y = 1.5;
    const near = Math.min(FOCUS.length - 1, Math.round(cur)), w = 1 - THREE.MathUtils.smoothstep(Math.abs(cur - near), 0.12, 0.42);
    povAim.lerp(FOCUS[near], w * 0.9);
    if (near > 1 && Math.abs(cur - near) < 0.08) guideSpot(near, dt); else guideTurn *= Math.exp(-dt * 3);
    if (Math.abs(guideTurn) > 0.002) { const x = povAim.x - povPos.x, z = povAim.z - povPos.z, cs = Math.cos(guideTurn), sn = Math.sin(guideTurn); povAim.x = povPos.x + x * cs + z * sn; povAim.z = povPos.z - x * sn + z * cs; }
    if (!povInit) { povLook.copy(povAim); povInit = true; } else povLook.lerp(povAim, reduced ? 1 : 1 - Math.exp(-dt * 3));
    camPos.lerp(povPos, m); camTgt.lerp(povLook, m);           // always the visitor's own eyes: only the head turns
    // human eyes see wide: a phone's narrow screen gets a wider lens in this view
    const fov = THREE.MathUtils.lerp(view().fov, tall ? 82 : 64, m);
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.copy(camPos); camera.lookAt(camTgt);
    rider.visible = rider.visible && m < 0.5;                   // you are the rider now
    // the cards sit on the left on wide screens: nudge the picture right so the stop is not hidden behind them
    // cards cover the left on wide screens and the bottom on phones: nudge the picture right / up so the stop stays in view
    cardMix += ((openCard ? 1 : 0) - cardMix) * (1 - Math.exp(-dt * 4));      // only while a card is open
    const ox = tall ? 0 : -Math.round(window.innerWidth * 0.17 * m * cardMix), oy = tall ? Math.round(window.innerHeight * 0.2 * m * cardMix) : 0, key = ox * 10000 + oy;
    if (key !== offX) { offX = key; if (key) camera.setViewOffset(window.innerWidth, window.innerHeight, ox, oy, window.innerWidth, window.innerHeight); else camera.clearViewOffset(); }
  }

  let running = true;
  // while my photo fills the screen the village is hidden: rest, so Pip on the neck stays smooth
  const rv = document.getElementById("reveal"); let coveredAt = 0;
  const covered = () => {
    const on = rv?.isConnected && rv.classList.contains("s2") && !rv.classList.contains("pip-down") && !rv.classList.contains("travel") && !rv.classList.contains("leave");
    if (!on) { coveredAt = 0; return false; }
    coveredAt ||= performance.now(); return performance.now() - coveredAt > 300;
  };
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    if (covered()) return;
    const dt = Math.min(0.1, clock.getDelta()), t = clock.elapsedTime;
    target = progress();
    cur += (target - cur) * (reduced ? 1 : 1 - Math.exp(-dt * 4));     // same feel at 30 or 144 fps
    const i = Math.min(STOPS.length - 2, Math.floor(cur)), f = cur - i, e = f * f * (3 - 2 * f);
    const v = view();
    // camera: blend between stop viewpoints, rising a little in between for a drone-like glide
    camPos.lerpVectors(ROAD[i], ROAD[i + 1], e).add(v.cam).add(tmpA.set(0, Math.sin(e * Math.PI) * 6, 0));
    camTgt.lerpVectors(ROAD[i], ROAD[i + 1], e).add(v.look);
    tmpA.lerpVectors(PAN[i], PAN[i + 1], e); camPos.add(tmpA); camTgt.add(tmpA);
    if (v === VIEW.wide && i === 0) camTgt.x -= 5 * (1 - e);
    if (enterAt !== null) {                                   // the swoop after the flame tap
      const k = THREE.MathUtils.clamp((t - enterAt) / 2.8, 0, 1), ek = 1 - Math.pow(1 - k, 3);
      camPos.add(new THREE.Vector3(0, 45 * (1 - ek), 60 * (1 - ek)));
      if (k >= 1) enterAt = null;
    }
    pip.shoot(dt, camPos, camTgt);                            // while Pip travels from my neck to the gate, the camera goes with him
    camera.position.copy(camPos); camera.lookAt(camTgt);
    sunBall.position.set(camPos.x + 70, 70, camPos.z - 160);
    // Pip slithers on the road between stops
    const s = THREE.MathUtils.lerp(stopS[i], stopS[i + 1], e) + 0.012;   // Pip leads, a few steps ahead
    rideCycle(s, t, cur);
    cycleView(s, t, dt);
    const hop = THREE.MathUtils.clamp((t - hopAt) / 0.6, 0, 1);                // tap → Pip jumps
    pip.hop = hop < 1 ? Math.sin(hop * Math.PI) * 1.1 : 0;
    pip.update(povMix > 0 ? s + (THREE.MathUtils.lerp(guideAt[i], guideAt[i + 1], e) * povMix) / roadLen : s, t, dt, camera);
    guidePops(t, dt);
    sunBall.position.set(camPos.x + 70, 70, camPos.z - 160);
    const walking = Math.abs(target - cur) > 0.03 && enterAt === null;
    if (walking && t > nextCodeAt) { showCode(randomCode(), t); nextCodeAt = t + 3.2; }
    codeBubble.position.copy(pip.head.position).add(tmpB.set(0, 1.35, 0));
    const show = t < codeUntil, op = codeBubble.material.opacity;
    codeBubble.material.opacity = THREE.MathUtils.clamp(op + (show ? dt * 5 : -dt * 3), 0, 1);
    codeBubble.visible = codeBubble.material.opacity > 0.01;
    // stop change → Pip speaks, bricks build
    const stop = Math.round(cur);
    if (stop !== lastStop && Math.abs(cur - stop) < 0.25) { lastStop = stop; say(stop); showFlash(stop); }
    if (cur > 0.55 && brickStart === null) brickStart = t;     // also when jumping there from the nav
    if (cur > 2.4 && growStart === null) growStart = t;
    if (brickStart !== null) {
      bricks.forEach((b, k) => { b.visible = true; const p = THREE.MathUtils.clamp((t - brickStart - k * 0.22) / 0.6, 0, 1); b.position.y = THREE.MathUtils.lerp(14 + k * 2, b.userData.home.y, 1 - Math.pow(1 - p, 3)); });
      const pr = THREE.MathUtils.clamp((t - brickStart - 2.0) / 0.7, 0, 1); bricks.roof.position.y = THREE.MathUtils.lerp(30, bricks.roof.userData.home, 1 - Math.pow(1 - pr, 3));
    }
    // khet: wind clock, outward growth, springy saplings, butterflies, pollen, scarecrow
    field.time.value = t;
    if (growStart !== null) {
      const gt = t - growStart; field.grow.value = Math.min(1, gt / 2.6);
      fruits.forEach((fr) => {
        const u = fr.userData, k = THREE.MathUtils.clamp((gt - 0.9 - u.k * 0.09) / 0.9, 0, 1);
        const sp = k === 0 ? 0.001 : 1 - Math.cos(k * Math.PI * 3.2) * Math.exp(-k * 5.5);   // spring overshoot
        const h = t - u.hl, hb = h < 5 ? Math.abs(Math.sin(h * 6)) * Math.exp(-h * 0.5) : 0;   // "this one!" bounce
        u.plant.scale.setScalar(Math.max(0.001, sp * (1 + hb * 0.25)));
        fr.position.y = u.base + Math.sin(t * 1.6 + u.k) * 0.12 + hb * 0.6;
        u.plant.rotation.z = Math.sin(t * 1.3 + u.k * 0.7) * 0.04;
      });
    }
    if (picked && pickRing) {
      const h = t - picked.userData.hl;
      pickRing.visible = h < 6;
      pickRing.position.set(picked.userData.plant.position.x, 0.35, picked.userData.plant.position.z);
      pickRing.scale.setScalar(1 + Math.sin(t * 5) * 0.12); pickRing.material.opacity = 0.95 * Math.min(1, (6 - h) / 1.5);
    }
    butterflies.forEach((b) => {
      const k = b.userData.k, a = t * 0.45 + k * 1.3;
      b.position.set(Math.sin(a) * 7.5, 1.7 + Math.sin(t * 1.7 + k) * 0.5, Math.sin(a * 1.7 + k) * 5.5);
      b.rotation.y = Math.atan2(Math.cos(a) * 7.5, Math.cos(a * 1.7 + k) * 9.35);
      const f = Math.sin(t * 22 + k) * 1.1; b.userData.L.rotation.y = f; b.userData.R.rotation.y = -f;
    });
    if (pollen.visible) {
      const pa = pollen.geometry.attributes.position, base = pollen.userData.base;
      for (let n = 0; n < pa.count; n++) pa.setXYZ(n, base[n * 3] + Math.sin(t * 0.4 + n) * 0.6, base[n * 3 + 1] + Math.sin(t * 0.7 + n * 1.3) * 0.35, base[n * 3 + 2] + Math.cos(t * 0.3 + n) * 0.6);
      pa.needsUpdate = true;
    }
    scarecrow.rotation.z = Math.sin(t * 1.1) * 0.035;
    if (flock.visible) {
      const fx = ((t * 7) % 260) - 130;
      flock.position.set(camPos.x + fx, 24 + Math.sin(t * 0.5) * 2, camPos.z - 70);
      flock.children.forEach((b) => { const f = Math.sin(t * 9 + b.userData.k) * 0.6; b.userData.L.rotation.z = f; b.userData.R.rotation.z = -f; });
    }
    letter.position.y = 6.5 + Math.sin(t * 2) * 0.25;
    clouds.children.forEach((c, k) => { c.position.x += 0.01 + k * 0.001; if (c.position.x > 90) c.position.x = -90; });
    if (fireflies.visible) fireflies.material.opacity = 0.6 + Math.sin(t * 3) * 0.35;
    for (const f of tick) f(t, dt, cur);
    sky.position.copy(camPos); stars.position.copy(camPos);
    sun.target.position.copy(camTgt); sun.position.copy(camTgt).add(tmpB.set(40, 70, 30));
    renderer.render(scene, camera);
  }
  // the graphics card gets everything ready in the background first, so the page never freezes; then the village starts moving
  let started = false, isReady;
  const whenReady = new Promise((ok) => { isReady = ok; });
  { const cam0 = view(); camera.position.copy(ROAD[0]).add(cam0.cam); camera.lookAt(tmpA.copy(ROAD[0]).add(cam0.look)); pip.update(stopS[0], 0, 0, camera); }
  // came by a link straight to a stop? the page has changed its length since then: stand at that stop again (unless the visitor already moved)
  let touched = false; for (const n of ["wheel", "touchmove", "keydown", "pointerdown"]) window.addEventListener(n, () => { touched = true; }, { once: true, passive: true });
  const backToStop = () => {
    const i = STOPS.indexOf(location.hash.slice(1)); if (i < 1 || touched) return; measure();
    if (mode === "cycle") window.scrollTo({ top: centers[i] - window.innerHeight / 2 + 4, behavior: "instant" }); else document.getElementById(STOPS[i]).scrollIntoView({ behavior: "instant" });
  };
  const begin = () => { if (started) return; started = true; backToStop(); clock.getDelta(); frame(); setTimeout(isReady, 60); };
  // pictures and shapes go to the graphics card a handful at a time, with a breath in between
  const warm = async () => {
    const rest = () => new Promise((ok) => setTimeout(ok, 0)), pics = new Set();
    canvas.style.visibility = "hidden";
    await renderer.compileAsync(scene, camera);
    scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of ["map", "bumpMap"]) if (m[k]?.image) pics.add(m[k]); });
    let at = performance.now(); for (const p of pics) { renderer.initTexture(p); if (performance.now() - at > 24) { await rest(); at = performance.now(); } }
    const all = scene.children.filter((o) => !o.isLight && o.visible); all.forEach((o) => (o.visible = false));
    try { for (let i = 0; i < all.length; i += 6) { const some = all.slice(i, i + 6); some.forEach((o) => (o.visible = true)); renderer.render(scene, camera); some.forEach((o) => (o.visible = false)); await rest(); } }
    finally { all.forEach((o) => (o.visible = true)); }
  };
  warm().catch(() => {}).then(() => { canvas.style.visibility = ""; begin(); });
  document.addEventListener("visibilitychange", () => {
    const was = running; running = !document.hidden;
    if (running && !was && started) { clock.getDelta(); frame(); }
  });
  say(0);

  return {
    setNight,
    /* Pip leaves my neck and travels to the gate. st: his pose there; ready: the village is on screen; done: he has arrived */
    travel(st, ready, done) {
      if (pip.noMe || !pip.me.children.length || cur > 0.3) return false;
      const v = view(); clearInterval(typing);
      pip.travel(st, v === VIEW.tall, v.fov, clock.elapsedTime, done); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(ready)));
      return true;
    },
    skip() { pip.skip(); },
    whenReady, get ready() { return started; },
    enter(swoop = true) { if (swoop) enterAt = clock.elapsedTime; say(Math.max(0, lastStop)); },   // scrolled ahead already? greet with that stop's line
    resay() { hidePop(); stillFor = 0; say(Math.max(0, lastStop)); },
    setCrops(projects) {                       // keep the 3D field in step with data/projects.json
      const rows = ["1", "4", "2", "3"].map((r) => projects.filter((p) => String(p.row) === r).map((p) => [p.id, p.emoji]));
      plantCrops(rows.filter((r) => r.length));
    },
    highlight(id) {
      const f = fruits.find((x) => x.userData.id === id); if (!f) return;
      if (growStart === null) growStart = clock.elapsedTime - 3;
      f.userData.hl = clock.elapsedTime; picked = f;
    },
    pickAt(x, y) {                             // which crop (if any) is under this screen point
      ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(fruits.map((f) => f.userData.plant), true)[0];
      if (!hit) return null;
      let o = hit.object; while (o && !o.userData.fruit) o = o.parent;
      return o ? o.userData.fruit.userData.id : null;
    },
    pickMail(x, y) {                           // the post box or the open letter under this screen point?
      ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.intersectObjects(mailables, true).length > 0;
    },
    pickPip(x, y) {                            // is Pip under this screen point?
      return pip.hit(x, y, camera) > 0;
    },
    poke() {                                   // tap on Pip: he hops and says a line of code
      const t = clock.elapsedTime, line = randomCode();
      hopAt = t; showCode(line, t, 3.6); nextCodeAt = t + 4;
      return line;
    },
    measure,
  };
}
