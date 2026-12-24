/* Pip round my neck, in real 3D, the way Vasuki sits on Mahadev.
   One long body: the tail hangs on the left of the chest, goes over the shoulder and behind the neck,
   comes round the front twice (the upper coil tucked under the beard, the lower one resting on the collar),
   passes behind once more, then rises beside the face and opens its hood.
   What hides what is decided by depth: my own outline (the photo's alpha) stands at z = 0, so every part of
   the body that is behind me is really behind me. The beard and hand lie on top as a cut-out.
   Units are the photo's pixels (760 x 856), y up inside the scene (y = -photo y).
   Needs WebGL; without it site.js keeps the flat Pip in pipcoil.js. */
import * as THREE from "three";

const W = 760, H = 856, PAD = 60;                 // the canvas is a little bigger than the photo
const V = (x, y, z) => new THREE.Vector3(x, -y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, k) => a + (b - a) * k;

/* ---- my body, as far as Pip can feel it ---- */
const CREST = [[150, 500], [190, 491], [235, 488], [265, 479], [285, 474], [320, 470], [570, 494], [605, 514], [635, 522], [665, 537], [710, 561], [760, 594]];
const crest = (x) => {
  if (x <= CREST[0][0]) return CREST[0][1];
  for (let i = 1; i < CREST.length; i++) if (x <= CREST[i][0]) { const [a, b] = CREST[i - 1], [c, d] = CREST[i]; return mix(b, d, (x - a) / (c - a)); }
  return CREST[CREST.length - 1][1];
};
const chestZ = (x, y) => 92 * Math.sqrt(clamp((y - crest(x)) / 170)) - 6;      // shoulders roll back, the chest comes forward

/* ---- the path his body follows ---- */
function buildPath(tuck) {                       // tuck: on a narrow phone he holds his head closer to my face
  const P = [], hint = [];                         // points, and which way his back faces there
  const add = (x, y, z, h) => { P.push(V(x, y, z)); hint.push(new THREE.Vector3(...h).normalize()); };
  // he comes up from below the picture
  add(330, 1010, 112, [0, 0, 1]); add(300, 930, 112, [0, 0, 1]);
  add(272, 850, 112, [0, 0, 1]); add(262, 780, 112, [0, 0, 1]); add(276, 712, 110, [0, 0, 1]); add(272, 645, 106, [-.1, 0, 1]);
  add(240, 580, 88, [-.3, .1, 1]); add(219, 524, 52, [-.6, .6, .6]); add(222, 482, 4, [-.6, .8, 0]);
  add(262, 470, -50, [-.4, .6, -.8]);
  // a coil: from behind, over the right shoulder, round the front, over the left shoulder, behind again
  const coil = (xl, xr, yl, yr, sag, zf, skew) => {
    const cx = (xl + xr) / 2, rx = (xr - xl) / 2;
    for (let d = 160; d >= -160; d -= 20) {        // angle round the neck: 180 = behind, 90 = right, 0 = front, -90 = left
      const a = (d * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
      const side = mix(yl, yr, (s + 1) / 2);
      const y = c > 0 ? side + sag * Math.pow(c, 0.92) : side + c * 12;
      add(cx + rx * s + skew * Math.max(0, c), y, c > 0 ? zf * c : 70 * c, [s, 0.12, c]);
    }
  };
  coil(258, 616, 487, 512, 172, 118, -8);          // lower, wider, resting on the collar
  coil(303, 574, 474, 500, 128, 112, -10);         // upper, snug under the beard
  // out from behind my jaw, over the shoulder and up
  add(470, 486, -72, [0, 0, -1]); add(560, 492, -58, [.2, -.3, -1]); add(628, 476, -34, [.4, -.4, -.9]);
  add(686 - tuck * .7, 440, -6, [.4, -.1, -.9]); add(712 - tuck, 390, 10, [.1, 0, -1]); add(711 - tuck, 344, 18, [0, .1, -1]); add(709 - tuck, 306, 28, [0, .3, -1]);
  const curve = new THREE.CatmullRomCurve3(P, false, "centripetal"), N = 1500;
  const len = [0], pts = [curve.getPoint(0)], hs = [hint[0].clone()];
  for (let i = 1; i <= N; i++) {
    const p = curve.getPoint(i / N), f = (i / N) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(f));
    len.push(len[i - 1] + p.distanceTo(pts[i - 1])); pts.push(p); hs.push(hint[k].clone().lerp(hint[k + 1], f - k).normalize());
  }
  const L = len[N];
  // evenly spaced table, one entry every 2 px
  const n = Math.floor(L / 2), pos = new Float32Array(n * 3), up = new Float32Array(n * 3);
  for (let i = 0, j = 0; i < n; i++) {
    const s = i * 2; while (j < N - 1 && len[j + 1] < s) j++;
    const k = (s - len[j]) / (len[j + 1] - len[j] || 1);
    const p = pts[j].clone().lerp(pts[j + 1], k), h = hs[j].clone().lerp(hs[j + 1], k);
    p.toArray(pos, i * 3); h.toArray(up, i * 3);
  }
  // soften the direction his back faces, so the pattern never twists suddenly
  for (let r = 0; r < 30; r++) for (let i = 1; i < n - 1; i++) for (let c = 0; c < 3; c++) up[i * 3 + c] = (up[(i - 1) * 3 + c] + up[i * 3 + c] * 2 + up[(i + 1) * 3 + c]) / 4;
  return { pos, up, n, L: (n - 1) * 2 };
}

/* ---- his skin: a painted strip as long as his body; U = along, V = around (0.5 = back, 0 and 1 = belly) ---- */
function skin(bodyLen, big) {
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
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapT = THREE.RepeatWrapping; return t; };
  return { map: tex(col, true), bump: tex(bmp) };
}

/* ---- his head: a sculpted python skull, snout towards +z ---- */
function makeHead() {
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

/* how far along he is: a steady slither with small pushes (snakes move in surges), slowing down at the end */
const travel = (k) => { const e = k < 0.12 ? (k * k) / 0.24 : k < 0.62 ? k - 0.06 : 0.56 + 0.38 * (1 - (1 - (k - 0.62) / 0.38) ** 2) / 2; return e / 0.75 + 0.006 * Math.sin(k * 34) * Math.sin(k * Math.PI); };

/* organic wobble: a few out-of-step sines, so it never looks like a loop */
const wob = (t, f, p = 0) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.13 + p * 1.7 + 1.3) * 0.28 + Math.sin(t * f * 3.71 + p * 0.6 + 4.1) * 0.12;

/* builds everything quietly; he starts climbing when `go` resolves */
export async function startPipNeck(fig, reduced, go = null) {
  const rv = fig.closest("#reveal"), phone = Math.min(innerWidth, innerHeight) < 700;
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const base = fig.querySelector("img").getAttribute("src");
  const [photo, front] = await Promise.all([load(base), load(base.replace(/me-creator\.webp.*/, "me-front.webp"))]);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const wrap = document.createElement("div"); wrap.className = "pip3d pip-fall"; wrap.setAttribute("aria-hidden", "true"); wrap.appendChild(renderer.domElement);
  front.className = "pip3d-front"; front.alt = "";
  fig.append(wrap, front); fig.classList.add("has-pip3d");
  let sharp = Math.min(devicePixelRatio || 1, phone ? 2 : 1.5);
  const size = () => { const w = (fig.clientWidth || 600) * ((W + 2 * PAD) / W); renderer.setPixelRatio(sharp); renderer.setSize(w, (w * H) / (W + 2 * PAD), false); };
  size(); addEventListener("resize", size);

  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-PAD, W + PAD, 0, -H, 1, 1200); cam.position.z = 600;
  // light like the photo: soft from the front, a key from the upper left, a warm rim from the room behind
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x6a4a3a, 1.35));
  const key = new THREE.DirectionalLight(0xfff3e2, 2.7); key.position.set(400 - 210, -580 + 400, 640); key.target.position.set(400, -580, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xffa866, 1.5); rim.position.set(1100, -250, -160); rim.target.position.set(420, -560, 0); scene.add(rim, rim.target);
  key.castShadow = true; { const c = key.shadow.camera; c.left = -430; c.right = 430; c.top = 400; c.bottom = -400; c.near = 100; c.far = 1500; }
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 4.5; key.shadow.normalBias = 1.4; key.shadow.bias = -0.0008;

  // my outline at z = 0: draws nothing, but hides whatever is behind it
  const pt = new THREE.Texture(photo); pt.needsUpdate = true;
  const cut = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: pt, alphaTest: 0.5, colorWrite: false }));
  cut.position.set(W / 2, -H / 2, 0); cut.renderOrder = -2; scene.add(cut);
  // my shirt: invisible too, it only catches his shadow
  { const nx = 70, ny = 50, pos = [], idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = 150 + (i / nx) * 610, y0 = crest(x) + 3, y = y0 + (j / ny) * (900 - y0); pos.push(x, -y, chestZ(x, y)); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.ShadowMaterial({ color: 0x1c0d06, opacity: 0.42, depthWrite: false })); m.receiveShadow = true; m.renderOrder = -1; scene.add(m); }

  // the body
  const path = buildPath(innerWidth / innerHeight < 0.62 ? 20 : 0), BL = path.L - 150, RINGS = phone ? 360 : 460, SEG = phone ? 18 : 24;   // the first 150 px of the path are below the picture
  const { map, bump } = skin(BL, renderer.capabilities.maxTextureSize >= 4096);
  const geo = new THREE.BufferGeometry(), nv = (RINGS + 1) * (SEG + 1), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), index = [];
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEG; j++) { const k = i * (SEG + 1) + j; uv[k * 2] = i / RINGS; uv[k * 2 + 1] = j / SEG; }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j; index.push(a, a + SEG + 1, a + 1, a + 1, a + SEG + 1, a + SEG + 2); }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(index);
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.5, roughness: 0.36 }));
  body.castShadow = body.receiveShadow = true; body.frustumCulled = false; scene.add(body);
  const head = makeHead(); head.g.scale.setScalar(1.3); scene.add(head.g);

  /* his thickness, s = distance from the tail tip */
  const radius = (s) => { const q = BL - s; return mix(3, 24.5, Math.pow(clamp(s / 620), 0.72)) * (1 - 0.30 * smooth((330 - q) / 260)); };
  const LOOKS = [[0, 0, 0], [-0.55, 0.05, 0.10], [0.42, 0.06, -0.08], [-0.25, 0.20, 0.05], [0.22, -0.16, -0.05], [0.06, 0.1, 0.03], [-0.62, -0.10, 0.12]];   // turn, tip, tilt
  const look = { x: 0, y: 0, r: 0 }, vel = { x: 0, y: 0, r: 0 }, target = { x: 0, y: 0, r: 0 }, hist = [];
  const cx = new Float32Array((RINGS + 1) * 3), rr = new Float32Array(RINGS + 1);
  const T = new THREE.Vector3(), U = new THREE.Vector3(), S = new THREE.Vector3(), A = new THREE.Vector3(), M = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), E = new THREE.Euler();
  const table = (arr, s, out) => { const f = clamp(s / 2, 0, path.n - 1.001), i = Math.floor(f), k = f - i; for (let c = 0; c < 3; c++) out[c] = arr[i * 3 + c] + (arr[i * 3 + 3 + c] - arr[i * 3 + c]) * k; return out; };
  const tp = [0, 0, 0], tu = [0, 0, 0], ups = new Float32Array((RINGS + 1) * 3);
  const TRAVEL = 5.2;
  const live0 = !reduced;
  let raf = 0, t = 0, last = 0, nextLook = 6.4, lastPick = 0, speaking = false, nextFlick = 5.9, flickAt = -9, nextBlink = 7, blinkAt = -9, leaveAt = 0, open = 0;

  let busy = 0, seen = 0, tier = 0, odd = 0;
  // on a slow machine: a little less sharp, then his shadow is redrawn every other frame
  const ease = (ms) => {
    if (ms > 200) return; busy += ms; if (++seen < 20) return;
    const avg = busy / seen; busy = seen = 0;
    if (avg > 26 && tier < 2) { tier++; if (tier === 1) { sharp = Math.min(sharp, 1); size(); } else renderer.shadowMap.autoUpdate = false; }
  };
  const draw = (now) => {
    if (!last) last = now;
    if (tier === 2 && (odd ^= 1)) renderer.shadowMap.needsUpdate = true;
    const gap = now - last, dt = clamp(gap / 1000, 0, 0.05); last = now; t += dt; if (live0) ease(gap);      // if the browser stalls he waits, he never jumps
    const k = reduced ? 1 : clamp((t - 0.15) / TRAVEL), go = clamp(travel(k));      // steady all the way round, easing in and out
    const settled = reduced ? 1 : smooth((t - TRAVEL + 0.35) / 1.0), live = reduced ? 0 : 1;
    if (!leaveAt && rv?.classList.contains("pip-down")) leaveAt = t;
    // he really travels along his own path: the whole body slides, the head leads
    const glide = live * settled * 5 * wob(t, 0.32, 1);
    const off = path.L - BL - (1 - go) * BL - (3 - 0) + glide * 0.5 - 2.5 * settled * live - (leaveAt ? 900 * (t - leaveAt) ** 2 * 3 : 0);

    if (live && t > nextLook) {
      let n; do { n = (Math.random() * LOOKS.length) | 0; } while (n === lastPick);
      if (speaking && Math.random() < 0.6) n = 0;
      lastPick = n; [target.x, target.y, target.r] = LOOKS[n];
      nextLook = t + 1.6 + Math.random() * 3; if (Math.random() < 0.5) nextFlick = Math.min(nextFlick, t + 0.4);
    }
    if (live && t > nextFlick) { flickAt = t; nextFlick = t + (speaking ? 1.1 : 2) + Math.random() * (speaking ? 1.4 : 3); }
    if (live && t > nextBlink) { blinkAt = t; nextBlink = t + 2.6 + Math.random() * 3.6; }
    for (const c of ["x", "y", "r"]) { vel[c] += ((target[c] - look[c]) * 15 - vel[c] * 6.6) * dt; look[c] += vel[c] * dt; }
    hist.push([t, look.x, look.y]); while (hist.length > 2 && hist[0][0] < t - 1.4) hist.shift();
    const past = (tt) => { for (let i = hist.length - 1; i >= 0; i--) if (hist[i][0] <= tt) return hist[i]; return hist[0]; };
    open += ((settled * (speaking ? 1 : 0.9 + 0.1 * wob(t, 0.5, 2))) - open) * (reduced ? 1 : clamp(dt * 3.2));

    // centre line
    for (let i = 0; i <= RINGS; i++) {
      const s = (i / RINGS) * BL, ps = s + off, q = BL - s;
      table(path.pos, Math.max(0, ps), tp); table(path.up, Math.max(0, ps), tu);
      if (ps < 0) tp[1] += ps;                                       // still below the picture
      let x = tp[0], y = tp[1], z = tp[2];
      const r = radius(s) * (1 + live * (0.018 * wob(t - s / 300, 1.05) + 0.022 * settled * Math.sin(s / 46 - t * 1.5)));   // breath, and a slow squeeze that runs along him
      // tail: hangs, sways slowly, the tip curls
      const kt = smooth((330 - s) / 330) * live;
      x += kt * (7 * wob(t - (330 - s) / 210, 0.85, 2) + 5 * kt * Math.sin(t * 0.9 - s / 40));
      // resting on the shirt: never inside it
      if (z > 6) z = Math.max(z, chestZ(x, -y) + r * 0.92);
      // coils: settle and shift a hair, each part a beat after the next
      const kc = smooth((s - 260) / 150) * smooth((q - 300) / 120) * live;
      y += kc * 1.7 * wob(t - s / 420, 0.8, 4); x += kc * 1.0 * wob(t - s / 380, 0.6, 1);
      // neck: sways like a cobra, following the head late
      const kh = smooth((270 - q) / 250) * settled;
      if (kh > 0 && live) {
        const [, lx, ly] = past(t - q / 330);
        x += kh * (lx * 18 + 9 * wob(t - q / 260, 0.75, 1)); y += kh * (ly * -16 + 3.5 * wob(t - q / 300, 0.95, 3)); z += kh * 6 * wob(t, 0.6, 5);
        x += Math.sin(clamp(q / 270) * Math.PI) * -7 * lx * settled;            // the S bends the other way lower down
      }
      cx[i * 3] = x; cx[i * 3 + 1] = y; cx[i * 3 + 2] = z; rr[i] = r; ups[i * 3] = tu[0]; ups[i * 3 + 1] = tu[1]; ups[i * 3 + 2] = tu[2];
    }
    // skin
    const ringLen = BL / RINGS;
    for (let i = 0; i <= RINGS; i++) {
      const a = Math.max(0, i - 1), b = Math.min(RINGS, i + 1), q = BL - i * ringLen;
      T.set(cx[b * 3] - cx[a * 3], cx[b * 3 + 1] - cx[a * 3 + 1], cx[b * 3 + 2] - cx[a * 3 + 2]).normalize();
      U.set(ups[i * 3], ups[i * 3 + 1], ups[i * 3 + 2]); U.addScaledVector(T, -U.dot(T)).normalize(); S.crossVectors(T, U);
      // hood: ribs spread sideways, thin and slightly cupped
      const hood = open * smooth((q - 12) / 46) * smooth((172 - q) / 104);
      const wide = rr[i] * (1 + 2.35 * hood), thick = rr[i] * (0.94 - 0.42 * hood);
      const slope = (rr[b] - rr[a]) / ((b - a) * ringLen || 1);
      for (let j = 0; j <= SEG; j++) {
        const th = (j / SEG) * Math.PI * 2, c = -Math.cos(th), sn = Math.sin(th), v = (i * (SEG + 1) + j) * 3;    // j = 0 is the belly, half way round is the back
        const cup = -hood * 11 * sn * sn;
        const du = c * thick + cup, ds = sn * wide;
        pos[v] = cx[i * 3] + U.x * du + S.x * ds; pos[v + 1] = cx[i * 3 + 1] + U.y * du + S.y * ds; pos[v + 2] = cx[i * 3 + 2] + U.z * du + S.z * ds;
        let nu = c / thick, ns = sn / wide; const l = Math.hypot(nu, ns) || 1; nu /= l; ns /= l;
        ns += hood * 0.35 * sn * Math.sign(-c) * -0.6;
        nor[v] = U.x * nu + S.x * ns - T.x * slope; nor[v + 1] = U.y * nu + S.y * ns - T.y * slope; nor[v + 2] = U.z * nu + S.z * ns - T.z * slope;
      }
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;

    // head: while travelling the snout leads; once settled he lifts it, faces you and looks around
    const e = RINGS * 3;
    M.makeBasis(S.crossVectors(U, T).normalize(), A.copy(U), T); q1.setFromRotationMatrix(M);
    E.set(0.20 - look.y * 0.8 + live * 0.03 * wob(t, 0.9, 5), look.x + live * 0.06 * wob(t, 0.45, 7), look.r + live * 0.03 * wob(t, 0.7, 2), "YXZ"); q2.setFromEuler(E);
    head.g.quaternion.copy(q1).slerp(q2, settled);
    A.set(0, mix(0, 4, settled), mix(26, 21, settled)).applyQuaternion(head.g.quaternion);
    head.g.position.set(cx[e] + A.x, cx[e + 1] + A.y, cx[e + 2] + A.z);
    const bl = t - blinkAt < 0.24 ? Math.sin(((t - blinkAt) / 0.24) * Math.PI) : 0;
    head.lids.forEach((l) => { l.rotation.x = -0.62 + 1.9 * bl; });
    head.eyes.forEach((y) => { y.rotation.y = (target.x - look.x) * 0.7; y.rotation.x = -(target.y - look.y) * 0.6; });         // eyes move first, the head follows
    const ft = (t - flickAt) / 0.62, fl = ft > 0 && ft < 1 ? Math.min(1, Math.sin(ft * Math.PI) * 1.6) : 0;
    head.tongue.visible = fl > 0.03; head.tongue.scale.set(1, 1, Math.max(0.05, fl)); head.tongue.rotation.x = fl ? 0.28 * Math.sin(ft * 26) : 0;
    renderer.render(scene, cam);
    if (live && !stopped) raf = requestAnimationFrame(draw);
  };
  let stopped = false;
  // make the graphics card ready before he moves, so nothing freezes when he appears
  await renderer.compileAsync(scene, cam);
  for (const x of [map, bump, pt]) { renderer.initTexture(x); await new Promise((ok) => setTimeout(ok, 0)); }
  draw(performance.now()); cancelAnimationFrame(raf); t = last = 0;
  Promise.resolve(go).then(() => { if (!stopped) raf = requestAnimationFrame(draw); });
  return {
    stop() {
      stopped = true; cancelAnimationFrame(raf); removeEventListener("resize", size);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); map.dispose(); bump.dispose(); pt.dispose(); renderer.dispose(); renderer.forceContextLoss(); wrap.remove();
    },
    speak(on) { speaking = on; if (on) { nextLook = Math.min(nextLook, t + 0.1); nextFlick = Math.min(nextFlick, t + 0.2); } },
  };
}
