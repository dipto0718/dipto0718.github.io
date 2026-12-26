/* Pip round my neck, in real 3D, the way Vasuki sits on Mahadev.
   One long body: the tail hangs on the left of the chest, goes over the shoulder and behind the neck,
   comes round the front twice (the upper coil tucked under the beard, the lower one resting on the collar),
   passes behind once more, then rises beside the face and opens its hood.
   What hides what is decided by depth: my own outline (the photo's alpha) stands at z = 0, so every part of
   the body that is behind me is really behind me. The beard and hand lie on top as a cut-out.
   Units are the photo's pixels (760 x 856), y up inside the scene (y = -photo y).
   When you enter the village, handoff() passes him on, in this very pose, to pipvillage.js.
   Needs WebGL; without it site.js keeps the flat Pip in pipcoil.js. */
import * as THREE from "three";
import { clamp, smooth, mix, wob, girth, Serpent, Gaze } from "./serpent.js";

export const W = 760, H = 856;
const PAD = 60;                 // the canvas is a little bigger than the photo
const V = (x, y, z) => new THREE.Vector3(x, -y, z);

/* ---- my body, as far as Pip can feel it ---- */
const CREST = [[150, 500], [190, 491], [235, 488], [265, 479], [285, 474], [320, 470], [570, 494], [605, 514], [635, 522], [665, 537], [710, 561], [760, 594]];
const crest = (x) => {
  if (x <= CREST[0][0]) return CREST[0][1];
  for (let i = 1; i < CREST.length; i++) if (x <= CREST[i][0]) { const [a, b] = CREST[i - 1], [c, d] = CREST[i]; return mix(b, d, (x - a) / (c - a)); }
  return CREST[CREST.length - 1][1];
};
const chestZ = (x, y) => 92 * Math.sqrt(clamp((y - crest(x)) / 170)) - 6;      // shoulders roll back, the chest comes forward

/* ---- the path his body follows ---- */
export function buildPath(tuck) {                       // tuck: on a narrow phone he holds his head closer to my face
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

/* how far along he is: a steady slither with small pushes (snakes move in surges), slowing down at the end */
const travel = (k) => { const e = k < 0.12 ? (k * k) / 0.24 : k < 0.62 ? k - 0.06 : 0.56 + 0.38 * (1 - (1 - (k - 0.62) / 0.38) ** 2) / 2; return e / 0.75 + 0.006 * Math.sin(k * 34) * Math.sin(k * Math.PI); };

/* one point of his body in the photo's pixels: s = distance from the tail tip, ps = where on the path that is */
const at = (arr, n, s, out) => { const f = clamp(s / 2, 0, n - 1.001), i = Math.floor(f), k = f - i; for (let c = 0; c < 3; c++) out[c] = arr[i * 3 + c] + (arr[i * 3 + 3 + c] - arr[i * 3 + c]) * k; };
export function bodyPoint(path, BL, s, ps, t, live, settled, o) {
  const q = BL - s, P = o.p; at(path.pos, path.n, Math.max(0, ps), P); at(path.up, path.n, Math.max(0, ps), o.u);
  if (ps < 0) P[1] += ps;                                        // still below the picture
  const r = (o.r = girth(s, BL) * (1 + live * (0.018 * wob(t - s / 300, 1.05) + 0.022 * settled * Math.sin(s / 46 - t * 1.5))));   // breath, and a slow squeeze that runs along him
  // tail: hangs, sways slowly, the tip curls
  const kt = smooth((330 - s) / 330) * live;
  P[0] += kt * (7 * wob(t - (330 - s) / 210, 0.85, 2) + 5 * kt * Math.sin(t * 0.9 - s / 40));
  // resting on the shirt: never inside it
  if (P[2] > 6) P[2] = Math.max(P[2], chestZ(P[0], -P[1]) + r * 0.92);
  // coils: settle and shift a hair, each part a beat after the next
  const kc = smooth((s - 260) / 150) * smooth((q - 300) / 120) * live;
  P[1] += kc * 1.7 * wob(t - s / 420, 0.8, 4); P[0] += kc * 1.0 * wob(t - s / 380, 0.6, 1);
}
/* the raised neck sways like a cobra and leans after his eyes, a beat behind the head: right, up, towards you */
export function neckSway(q, t, gaze, settled, out) {
  const kh = smooth((270 - q) / 250) * settled; out[0] = out[1] = out[2] = 0;
  if (kh <= 0) return;
  const [, lx, ly] = gaze.past(t - q / 330), L = gaze.lean;
  out[0] = kh * (lx * (18 + 24 * L) + 9 * wob(t - q / 260, 0.75, 1)) - Math.sin(clamp(q / 270) * Math.PI) * 7 * lx * settled;      // the S bends the other way lower down
  out[1] = kh * (ly * (-16 + 34 * L) + 3.5 * wob(t - q / 300, 0.95, 3)); out[2] = kh * (6 * wob(t, 0.6, 5) + 12 * L * Math.abs(lx));
}
export const headTurn = (e, t, live, look) => e.set(0.20 - look.y * 0.8 + live * 0.03 * wob(t, 0.9, 5), look.x + live * 0.06 * wob(t, 0.45, 7), look.r + live * 0.03 * wob(t, 0.7, 2), "YXZ");
export const tuckFor = () => (innerWidth / innerHeight < 0.62 ? 20 : 0);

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
  const path = buildPath(tuckFor()), BL = path.L - 150, RINGS = phone ? 360 : 460;   // the first 150 px of the path are below the picture
  const pip = new Serpent({ BL, rings: RINGS, seg: phone ? 18 : 24, big: renderer.capabilities.maxTextureSize >= 4096 }); scene.add(pip.group);
  const { cx, ups, rr } = pip, gaze = new Gaze(); gaze.nextLook = 6.4; gaze.nextFlick = 5.9; gaze.nextBlink = 7;
  const o = { p: [0, 0, 0], u: [0, 0, 0], r: 0 }, sw = [0, 0, 0], E = new THREE.Euler();
  const TRAVEL = 5.2;
  const live0 = !reduced;
  let raf = 0, t = 0, last = 0, leaveAt = 0, open = 0, off = 0, settled = 0, rect = null, rectAt = -9;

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
    settled = reduced ? 1 : smooth((t - TRAVEL + 0.35) / 1.0); const live = reduced ? 0 : 1;
    if (!leaveAt && rv?.classList.contains("pip-down")) leaveAt = t;
    // he really travels along his own path: the whole body slides, the head leads
    const glide = live * settled * 5 * wob(t, 0.32, 1);
    off = path.L - BL - (1 - go) * BL - (3 - 0) + glide * 0.5 - 2.5 * settled * live - (leaveAt ? 900 * (t - leaveAt) ** 2 * 3 : 0);

    if (t - rectAt > 1) { rectAt = t; rect = fig.getBoundingClientRect(); }
    if (live) gaze.update(t, dt, settled > 0.6, rect.left + (cx[RINGS * 3] / W) * rect.width, rect.top - (cx[RINGS * 3 + 1] / H) * rect.height);
    open += ((settled * (gaze.speaking || gaze.following ? 1 : 0.9 + 0.1 * wob(t, 0.5, 2))) - open) * (reduced ? 1 : clamp(dt * 3.2));
    for (let i = 0; i <= RINGS; i++) {
      const s = (i / RINGS) * BL; bodyPoint(path, BL, s, s + off, t, live, settled, o); neckSway(BL - s, t, gaze, live * settled, sw);
      for (let c = 0; c < 3; c++) { cx[i * 3 + c] = o.p[c] + sw[c]; ups[i * 3 + c] = o.u[c]; }
      rr[i] = o.r;
    }
    pip.shape(open); pip.placeHead(settled, headTurn(E, t, live, gaze.look)); gaze.face(t, pip.head);      // while travelling the snout leads; once settled he lifts it, faces you and looks around
    renderer.render(scene, cam);
    if (live && !stopped) raf = requestAnimationFrame(draw);
  };
  let stopped = false, gone = false;
  // make the graphics card ready before he moves, so nothing freezes when he appears
  await renderer.compileAsync(scene, cam);
  for (const x of [pip.tex.map, pip.tex.bump, pt]) { renderer.initTexture(x); await new Promise((ok) => setTimeout(ok, 0)); }
  draw(performance.now()); cancelAnimationFrame(raf); t = last = 0;
  Promise.resolve(go).then(() => { if (!stopped) raf = requestAnimationFrame(draw); });
  return {
    stop() {
      if (gone) return; gone = true; stopped = true; cancelAnimationFrame(raf); removeEventListener("resize", size);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); pip.tex.map.dispose(); pip.tex.bump.dispose(); pt.dispose(); renderer.dispose(); renderer.forceContextLoss(); wrap.remove();
    },
    speak(on) { gaze.speaking = on; if (on) { gaze.nextLook = Math.min(gaze.nextLook, t + 0.1); gaze.nextFlick = Math.min(gaze.nextFlick, t + 0.2); } },
    /* everything the village needs to carry on from here; from now on this one keeps still */
    handoff() { if (stopped || reduced || t < 0.4) return null; stopped = true; cancelAnimationFrame(raf); return { t, off, settled, open, gaze, rect: fig.getBoundingClientRect() }; },
  };
}
