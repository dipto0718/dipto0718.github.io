/* Pip in the village: the very same snake who sat on my neck. He takes over from pipneck.js pose for pose,
   slides off over my shoulder, comes down on the road, winds up the right pillar of the gate and raises his hood.
   As each part of him enters the village it turns from the real python into the cute cartoon Pip: the head first,
   then the colours run down him to the tail. After that he leads the tour along the road; whenever he stops he rises like a cobra and watches you.
   His whole way is one long path. Distances on it (p) are in "photo pixels", like his body; k says how big one is there. */
import * as THREE from "three";
import { clamp, smooth, mix, wob, girth, Serpent, Gaze, SLIM } from "./serpent.js";
import { W, H, buildPath, bodyPoint, neckSway, headTurn, tuckFor } from "./pipneck.js";

const K1 = 0.0092, STEP = 3, RISE = 290;            // his size in the village; table step; how much of him stands up
const PILLAR = new THREE.Vector3(4.2, 0, -10), COIL = 0.94;
const CUTE0 = 560, CUTE1 = 420;                     // he turns cute this far after leaving my shoulder, over this length
const SHOT = {                                      // the camera while he travels: from, a few steps on, then close to the gate
  wide: { a: [[-9, 5.5, 13], [-9.2, 2.4, -4]], b: [[-6.6, 5.2, 9.4], [-6, 2.6, -8]], c: [[0.4, 4.4, 3.6], [1.6, 4, -10]] },
  tall: { a: [[2, 8, 22], [2, -2.4, -10]], b: [[2.2, 7.2, 18], [2.1, -1.8, -12]], c: [[2.2, 5.2, 4.6], [2.9, 3.1, -10]] },
};
const v3 = (a) => new THREE.Vector3(...a);

/* the cartoon head: round, big shiny eyes, pink cheeks, a wide smile */
function cuteHead() {
  const g = new THREE.Group(), M = (color, r = 0.55) => new THREE.MeshStandardMaterial({ color, roughness: r }), ball = (r, m, x, y, z, w = 24, h = 18) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, w, h), m); o.position.set(x, y, z); g.add(o); return o; };
  const blue = M(0x3f86e0, 0.42), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), ink = new THREE.MeshBasicMaterial({ color: 0x101522 });
  ball(40, blue, 0, 0, 0, 36, 26).scale.set(1.1, 0.88, 1.08);
  const chin = ball(33, M(0xffe08a, 0.6), 0, -9, 7, 30, 20); chin.scale.set(1.05, 0.72, 1.12);
  const spot = M(0xffd84d, 0.5); for (const [x, y, z, r] of [[0, 33, -4, 8], [-17, 30, -12, 5], [17, 30, -12, 5]]) ball(r, spot, x, y, z, 14, 10).scale.y = 0.45;
  const eyes = [-1, 1].map((sx) => {
    const e = new THREE.Group(); e.position.set(sx * 17, 14, 27); g.add(e);
    const w = new THREE.Mesh(new THREE.SphereGeometry(15, 24, 18), white); w.scale.set(0.95, 1.08, 0.8); e.add(w);
    const p = new THREE.Group(); e.add(p);
    const b = new THREE.Mesh(new THREE.SphereGeometry(8.4, 20, 16), ink); b.scale.z = 0.45; b.position.z = 9.6; p.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(2.9, 10, 8), white); h.position.set(-2.6, 3.4, 13); p.add(h);
    const h2 = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), white); h2.position.set(2.8, -2.8, 13); p.add(h2);
    return { e, p };
  });
  const pink = new THREE.MeshBasicMaterial({ color: 0xff8fa8, transparent: true, opacity: 0.75 }); for (const sx of [-1, 1]) { const k = ball(7.5, pink, sx * 31, -4, 24, 14, 10); k.scale.set(0.9, 0.65, 0.5); k.rotation.y = sx * 0.7; }
  const smile = new THREE.CatmullRomCurve3([-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => new THREE.Vector3(k * 15, -14 + 5.5 * k * k, 42.5 - 5 * k * k)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(smile, 24, 1.5, 6), ink));
  const tongue = new THREE.Group(); tongue.position.set(0, -15, 41); g.add(tongue);
  const red = M(0xf0525c), t1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 20), red); t1.position.z = 9; tongue.add(t1);
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 9), red); f.position.set(sx * 2.4, 0, 21); f.rotation.y = sx * 0.5; tongue.add(f); }
  g.traverse((o) => { o.frustumCulled = false; });
  return { g, eyes, tongue };
}

export class VillagePip {
  constructor(scene, curve, s0, big, phone) {
    Object.assign(this, { curve, s0, t: 0, shift: 0, off: null, settled: 1, open: 0, hop: 0, trip: null, after: 1, gaze: new Gaze(), tall: false });
    this.path = buildPath(tuckFor()); this.BL = this.path.L - 150;
    this.serp = new Serpent({ BL: this.BL, rings: phone ? 260 : 340, seg: phone ? 12 : 16, unit: K1, big });
    this.group = this.serp.group; this.head = this.serp.head.g; scene.add(this.group);
    this.cute = cuteHead(); this.group.add(this.cute.g);
    // the cartoon colours take over ring by ring, with a golden shimmer where the change is happening
    this.uni = { uOff: { value: 1e6 }, uEdge: { value: 0 }, uBL: { value: this.BL } };
    this.serp.mesh.material.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uni);
      sh.fragmentShader = "uniform float uOff, uEdge, uBL;\n" + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
        { float ps = vMapUv.x * uBL + uOff, cu = smoothstep(uEdge, uEdge + ${CUTE1.toFixed(1)}, ps), bl = 1.0 - abs(vMapUv.y * 2.0 - 1.0);
          float st = fract(vMapUv.x * uBL / 118.0), band = smoothstep(0.60, 0.64, st) * (1.0 - smoothstep(0.90, 0.94, st));
          vec3 toy = mix(vec3(0.050, 0.235, 0.745), vec3(1.0, 0.68, 0.075), band); toy = mix(vec3(1.0, 0.77, 0.33), toy, smoothstep(0.20, 0.25, bl));
          diffuseColor.rgb = mix(diffuseColor.rgb, toy, cu) + vec3(1.0, 0.62, 0.12) * cu * (1.0 - cu) * 2.6; }`);
    };
    const star = document.createElement("canvas"); star.width = star.height = 64; { const x = star.getContext("2d"), q = x.createRadialGradient(32, 32, 0, 32, 32, 30); q.addColorStop(0, "#fff"); q.addColorStop(0.3, "rgba(255,226,120,.9)"); q.addColorStop(1, "rgba(255,190,60,0)"); x.fillStyle = q; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 9 : 31; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(28 * 3), 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(star), size: 0.75, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.stars.frustumCulled = false; this.stars.userData.noShadow = true; scene.add(this.stars);
    this.me = new THREE.Group(); this.me.matrixAutoUpdate = false; this.me.visible = false; scene.add(this.me);
    this.o = { p: [0, 0, 0], u: [0, 0, 0], r: 0 }; this.sw = [0, 0, 0]; this.e = { x: 0, y: 0, z: 0, ux: 0, uy: 1, uz: 0, k: K1 }; this.b = { ...this.e }; this.b2 = { ...this.e };
    this.v = Array.from({ length: 8 }, () => new THREE.Vector3()); this.q = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()]; this.E = new THREE.Euler();
    // the shape of a raised neck, by length from where it leaves the ground: how far forward, how high
    this.cob = [[0, 0]]; for (let u = 1; u <= RISE; u++) { const a = 1.42 * smooth(u / 105) + 0.16 * smooth((u - 150) / 80); const [f, h] = this.cob[u - 1]; this.cob.push([f + Math.cos(a), h + Math.sin(a)]); }
  }

  /* my cut-out, standing in front of the gate while he leaves; loaded early so nothing waits for it */
  async loadMe(base, renderer) {
    const L = new THREE.TextureLoader(), get = async (u) => { const x = await L.loadAsync(u); x.colorSpace = THREE.SRGBColorSpace; renderer.initTexture(x); return x; };
    const [photo, front] = await Promise.all([get(base), get(base.replace(/me-creator\.webp.*/, "me-front.webp"))]);
    const add = (map, x, y, w, h, extra) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, ...extra }));
      m.position.set(x + w / 2 - W / 2, H / 2 - y - h / 2, 0); m.frustumCulled = false; m.userData.noShadow = true; this.me.add(m); return m; };
    add(photo, 0, 0, W, H).renderOrder = 20; add(front, 290, 250, 330, 340, { depthTest: false }).renderOrder = 21;
  }

  /* the photo's place on the screen → a frame in front of the camera */
  frame(rect, fov) {
    const h = innerHeight, tan = Math.tan(THREE.MathUtils.degToRad(fov) / 2), fs = rect.width / W, d0 = this.tall ? 7.6 : 7;
    this.f = { d0, k0: (2 * tan * d0 * fs) / h, m: (2 * tan) / h, fs, x: rect.left - innerWidth / 2, y: innerHeight / 2 - rect.top };
  }
  local(x, y, z, out) {                              // photo pixels (y up, negative) → camera space
    const f = this.f, D = f.d0 - z * f.k0; return out.set((f.x + x * f.fs) * f.m * D, (f.y + y * f.fs) * f.m * D, -D);
  }

  /* the whole way: off my shoulder → down → up the pillar → over to the road → along it */
  build(tall, fov, rect = null) {
    this.tall = tall; const shot = (this.shot = tall ? SHOT.tall : SHOT.wide), L = this.path.L, x = tuckFor();
    if (!rect) { const h = innerHeight * 0.72, w = (h * W) / H; rect = { left: innerWidth / 2 - w / 2, top: innerHeight - h, width: w }; }
    this.frame(rect, fov);
    const cam = new THREE.PerspectiveCamera(); cam.position.copy(v3(shot.a[0])); cam.lookAt(v3(shot.a[1])); cam.updateMatrixWorld();
    const P = [], U = [], add = (p, u) => { P.push(p); U.push(u.clone().normalize()); }, Y = new THREE.Vector3(0, 1, 0), back = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const px = (a, b, c) => this.local(a, -b, c, new THREE.Vector3()).applyMatrix4(cam.matrixWorld), r = 24.5 * SLIM * 1.24 * K1;
    const n = this.path.n, tip = [0, 1, 2].map((c) => this.path.pos[(n - 1) * 3 + c]), pre = [0, 1, 2].map((c) => this.path.pos[(n - 24) * 3 + c]);
    add(px(pre[0], -pre[1], pre[2]), back); add(px(tip[0], -tip[1], tip[2]), back);
    this.tip0 = P[1].clone(); this.tip = tip;
    const inn = tall ? 1 : 0;      // on a phone he goes up and inwards, so his head never leaves the screen
    add(px(714 - x - 14 * inn, 258, 16), back); add(px(724 - x - 48 * inn, 226, -34), back.clone().add(Y)); add(px(738 - x - 96 * inn, 222, -110), Y);
    const A = px(752 - x - 150 * inn, 246, -230); add(A, Y);
    const B = PILLAR.clone().add(new THREE.Vector3(-COIL, r, 0)), on = (k, side, y) => new THREE.Vector3(mix(A.x, B.x, k) + side, y, mix(A.z, B.z, k));
    add(on(0.2, 0.15, mix(A.y, r, 0.45)), Y); add(on(0.4, 0.25, r + 0.45), Y); add(on(0.54, -0.35, r), Y); add(on(0.68, 0.5, r), Y); add(on(0.82, -0.3, r), Y); add(new THREE.Vector3(B.x + 0.02, r, B.z + 1.1), Y);
    // round the pillar, as many turns as his body needs
    let turns = 5; const ground = A.distanceTo(B) * 0.62; turns = Math.max(3, Math.ceil((this.BL * K1 * 1.06 - ground) / (2 * Math.PI * COIL)));
    const top = Math.min(0.86 * (turns - 0.25), 4.3), N = Math.round((turns - 0.25) * 8);
    for (let i = 0; i <= N; i++) { const a = Math.PI + (i / N) * (turns - 0.25) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
      add(new THREE.Vector3(PILLAR.x + c * COIL, r + top * (i / N), PILLAR.z + s * COIL), new THREE.Vector3(c, 0.25, s)); }
    const g = (dx, y, dz, ...u) => add(new THREE.Vector3(PILLAR.x + dx, y, PILLAR.z + dz), new THREE.Vector3(...u));
    g(-0.85, r + top + 0.22, 1.12, 0, 0.3, -0.2); g(-1.45, r + top + 0.72, 1.4, 0, 0.3, -1); g(-1.62, r + top + 1.5, 1.5, 0, 0, -1); const perch = P.length; g(-1.62, r + top + 2.15, 1.55, 0, 0.1, -1);
    g(-1.9, r + top + 2.3, 1.1, 0, 1, -0.4); g(-2.5, r + top + 1.6, 0.2, 0, 1, 0); g(-2.9, r + top * 0.55, -1.2, 0, 1, 0); g(-3, r + 0.35, -3, 0, 1, 0);
    // then the road, in the S-bends a snake leaves on the ground
    const len = this.curve.getLength(), uj = this.s0 + 11 / len, tg = new THREE.Vector3();
    const road = (u, out) => { u = Math.min(0.9995, u); this.curve.getPointAt(u, out); this.curve.getTangentAt(u, tg); const d = (u - uj) * len, a = 0.62 * smooth(d / 8) * Math.sin(d * 0.92) + 0.2 * smooth(d / 8) * Math.sin(d * 0.37 + 1); out.x += -tg.z * a; out.z += tg.x * a; out.y = r; return out; };
    const join = P.length; for (const d of [0, 1.2, 2.4]) add(road(uj + d / len, new THREE.Vector3()), Y);
    const c = new THREE.CatmullRomCurve3(P, false, "centripetal"), pts = [], seg = 40, last = join * seg;
    for (let i = seg; i <= last; i++) { const u = i / seg, j = Math.min(P.length - 2, Math.floor(u)); pts.push([c.getPoint(u / (P.length - 1)), U[j].clone().lerp(U[j + 1], u - j).normalize(), u === perch, 0]); }
    for (let u = uj + 0.15 / len; u < 0.9994; u += 0.15 / len) pts.push([road(u, new THREE.Vector3()), Y, false, u]);
    // measured out evenly
    const far = A.distanceTo(B), pos = [], up = [], ks = []; this.roadU = []; this.roadP = [];
    let w = 0, want = 0, p = L; const kAt = (d) => mix(this.f.k0, K1, smooth(d / far));
    for (let i = 1; i < pts.length; i++) {
      const [a, ua] = pts[i - 1], [b, ub, isPerch, u] = pts[i], l = a.distanceTo(b);
      while (want <= w + l) { const q = l ? (want - w) / l : 0, k = kAt(want); pos.push(mix(a.x, b.x, q), mix(a.y, b.y, q), mix(a.z, b.z, q)); up.push(mix(ua.x, ub.x, q), mix(ua.y, ub.y, q), mix(ua.z, ub.z, q)); ks.push(k); want += STEP * k; p += STEP; }
      w += l; if (isPerch) this.pPerch = p; if (i === last - seg) this.pJoin = p; if (u) { this.roadU.push(u); this.roadP.push(p); }
    }
    for (let q = 0; q < 14; q++) for (let i = 3; i < Math.min(up.length, ((this.pJoin - L) / STEP) * 3); i++) up[i] = (up[i - 3] + up[i] * 2 + up[i + 3]) / 4;
    this.xp = new Float32Array(pos); this.xu = new Float32Array(up); this.xk = new Float32Array(ks); this.xn = ks.length; this.edge0 = L + CUTE0; this.later = tall ? 1150 : 350; this.edge = this.edge0;
  }
  ext(p, e) {
    const f = clamp((p - this.path.L) / STEP, 0, this.xn - 1.001), i = f | 0, k = f - i, a = i * 3, { xp, xu, xk } = this;
    e.x = xp[a] + (xp[a + 3] - xp[a]) * k; e.y = xp[a + 1] + (xp[a + 4] - xp[a + 1]) * k; e.z = xp[a + 2] + (xp[a + 5] - xp[a + 2]) * k;
    e.ux = xu[a] + (xu[a + 3] - xu[a]) * k; e.uy = xu[a + 1] + (xu[a + 4] - xu[a + 1]) * k; e.uz = xu[a + 2] + (xu[a + 5] - xu[a + 2]) * k; e.k = xk[i]; return e;
  }
  headAt(s) {                                        // the tour's place on the road → his place on the path
    const { roadU: U, roadP: P } = this, u1 = U[0] + 0.012;
    const on = (u) => { const f = clamp((u - U[0]) / (U[1] - U[0]), 0, U.length - 1.001), i = f | 0; return P[i] + (P[i + 1] - P[i]) * (f - i); };
    return s <= this.s0 ? this.pPerch : s < u1 ? mix(this.pPerch, on(u1), (s - this.s0) / (u1 - this.s0)) : on(s);
  }

  /* he leaves my neck. st: his pose there (pipneck.js handoff) */
  travel(st, tall, fov, t, done) {
    this.build(tall, fov, st.rect); Object.assign(this, { gaze: st.gaze, shift: st.t - t, off: st.off, settled: st.settled, open: st.open, after: 0 });
    this.trip = { e: 0, rate: 1, off0: st.off, D: this.pPerch - this.BL - st.off, T: 6, out: 0, done }; this.me.visible = true;
    this.me.children.forEach((m) => { m.material.opacity = 1; });
  }
  skip() { if (this.trip) this.trip.rate = 6; }
  get speaking() { return this.gaze.speaking; } set speaking(on) { this.gaze.speaking = on; }

  /* moves the camera during the journey, then hands it back gently */
  shoot(dt, pos, tgt) {
    const j = this.trip, { a, b, c } = this.shot, [p, q] = this.v;
    if (!j) { if (this.after >= 1) return; this.after = Math.min(1, this.after + dt / 2.2); const k = 1 - smooth(this.after); pos.lerp(p.set(...c[0]), k); tgt.lerp(q.set(...c[1]), k); return; }
    const k1 = smooth((j.e - 0.45) / 4.2), k2 = smooth((j.out - 0.15) / 2.1);
    pos.set(...a[0]).lerp(p.set(...b[0]), k1).lerp(p.set(...c[0]), k2); tgt.set(...a[1]).lerp(q.set(...b[1]), k1).lerp(q.set(...c[1]), k2);
  }

  update(s, t0, dt, camera) {
    const t = (this.t = t0 + this.shift), { path, BL, serp, gaze, o, sw, e, b, b2 } = this, { cx, ups, rr, rings: R } = serp, L = path.L, was = this.off, j = this.trip;
    camera.updateMatrixWorld();
    if (j) {
      j.e += dt * j.rate; const x = clamp(j.e - 0.45, 0, j.T), v = j.D / (j.T - 1.05), up = 0.9, dn = 1.2;      // wait for the photo to melt into the village, then go
      this.off = j.off0 + (x < up ? (v * x * x) / (2 * up) : x < j.T - dn ? v * (x - up / 2) : j.D - (v * (j.T - x) ** 2) / (2 * dn));
      if (this.off > L + 30) j.out += dt * j.rate;
      const fade = smooth((j.e - 0.12) / 0.6);      // I step out of the picture the moment he sets off, so all of him can be seen
       this.me.children.forEach((m) => { m.material.opacity = 1 - fade; }); if (fade >= 1) this.me.visible = false;
      if (x >= j.T && j.out > 2.4 && j.e > j.T + 1.9) { this.trip = null; j.done?.(); }
    } else this.off = this.headAt(s) - BL;
    const speed = was === null ? 0 : Math.abs(this.off - was) / Math.max(dt, 0.004), still = j ? (j.e < 0.45 || j.e > j.T + 0.1 ? 1 : 0) : speed < 110 ? 1 : 0;
    this.settled += (still - this.settled) * (1 - Math.exp(-dt * (still ? 2.6 : 5))); if (j && j.e < 0.45) this.settled = Math.max(this.settled, 0);
    this.uni.uOff.value = this.off;
    // it starts where you can see it well (on a phone, once I have stepped aside), then runs back along him to the tail
    this.edge = this.edge0 + this.later * (1 - smooth((BL + this.off - this.edge0 - this.later) / 1100)); this.uni.uEdge.value = this.edge;
    const set = this.settled, pH = BL + this.off, [A, F, X, YY, Z, T, Q] = this.v, [cq, lq] = this.q;
    const cute = smooth((pH - this.edge) / CUTE1);
    this.open += (set * mix(1, 0.3, cute) * (gaze.speaking || gaze.following ? 1 : 0.88 + 0.12 * wob(t, 0.5, 2)) - this.open) * clamp(dt * 3.4);

    // which way "towards you" is
    A.subVectors(camera.position, this.head.position); const flat = Math.hypot(A.x, A.z) || 1;
    this.E.set(-Math.atan2(A.y, flat) * 0.8, Math.atan2(A.x, A.z), 0, "YXZ"); lq.setFromEuler(this.E); cq.copy(camera.quaternion).slerp(lq, smooth((pH - L) / 300));
    X.set(1, 0, 0).applyQuaternion(cq); YY.set(0, 1, 0).applyQuaternion(cq); Z.set(0, 0, 1).applyQuaternion(cq); F.set(A.x / flat, 0, A.z / flat);
    Q.copy(this.head.position).project(camera); if (dt) gaze.update(t, dt, set > 0.5 && Q.z < 1, ((Q.x + 1) / 2) * innerWidth, ((1 - Q.y) / 2) * innerHeight);

    // my neck moves with the camera; the piece of him between me and the road stretches with it
    let nx = 0, ny = 0, nz = 0;
    if (this.off < L) { this.local(this.tip[0], this.tip[1], this.tip[2], T).applyMatrix4(camera.matrixWorld); nx = T.x - this.tip0.x; ny = T.y - this.tip0.y; nz = T.z - this.tip0.z; }
    const pb = pH - RISE, cob = set * smooth((pb - this.pJoin) / 260); this.ext(pb, b); this.ext(pb + 14, b2);
    const fl = Math.hypot(b2.x - b.x, b2.z - b.z) || 1, fx = (b2.x - b.x) / fl, fz = (b2.z - b.z) / fl;
    for (let i = 0; i <= R; i++) {
      const sb = (i / R) * BL, q = BL - sb, p = sb + this.off, a = i * 3; let k;
      if (p < L) {
        bodyPoint(path, BL, sb, p, t, 1, set, o); this.local(o.p[0], o.p[1], o.p[2], T).applyMatrix4(camera.matrixWorld); k = this.f.k0 * (1 - (o.p[2] * this.f.k0) / this.f.d0);
        cx[a] = T.x; cx[a + 1] = T.y; cx[a + 2] = T.z; T.set(o.u[0], o.u[1], o.u[2]).applyQuaternion(camera.quaternion); ups[a] = T.x; ups[a + 1] = T.y; ups[a + 2] = T.z; rr[i] = o.r * k;
      } else {
        this.ext(p, e); k = e.k; const h = this.off < L ? 1 - smooth((p - L) / 800) : 0; const chub = smooth((p - this.edge) / CUTE1); let ux = e.ux, uy = e.uy, uz = e.uz, x = e.x + nx * h, y = e.y + ny * h, z = e.z + nz * h;
        rr[i] = girth(sb, BL) * k * mix(1, 1.24, chub) * (1 + 0.018 * wob(t - sb / 300, 1.05) + 0.022 * set * Math.sin(sb / 46 - t * 1.5));
        if (cob > 0.001 && q < RISE) {               // stopped: the front of him rises
          const u = RISE - q, [cf, ch] = this.cob[Math.min(RISE, Math.round(u))], w = cob;
          x = mix(x, b.x + fx * cf * k, w); y = mix(y, b.y + ch * k, w); z = mix(z, b.z + fz * cf * k, w);
          const g = w * smooth(u / 110); ux = mix(ux, -F.x, g); uy = mix(uy, 0.05, g); uz = mix(uz, -F.z, g);
        }
        if (p > this.pJoin) { const d = Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z), slim = mix(0.4, 1, smooth((d - 3) / 11)); if (q > RISE) y -= rr[i] * (1 - slim); rr[i] *= slim; }      // right beside your cycle he makes himself slim
        cx[a] = x; cx[a + 1] = y; cx[a + 2] = z; ups[a] = ux; ups[a + 1] = uy; ups[a + 2] = uz;
      }
      if (q < 270) { neckSway(q, t, gaze, set, sw); const m = k * (p < L ? 1 : 1.25); for (let c = 0; c < 3; c++) cx[a + c] += (X.getComponent(c) * sw[0] + YY.getComponent(c) * sw[1] + Z.getComponent(c) * sw[2]) * m; cx[a + 1] += this.hop * smooth((260 - q) / 200); }
      if (i === R) serp.unit = k;
    }
    serp.shape(this.open); serp.placeHead(set, headTurn(this.E, t, 1, gaze.look), cq); gaze.face(t, serp.head);
    // the real head tucks in as the cartoon one pops out, with a little bounce
    const pop = clamp((pH - this.edge) / CUTE1), boing = pop <= 0 ? 0 : pop >= 1 ? 1 : 1 + 2.4 * (pop - 1) ** 3 + 1.4 * (pop - 1) ** 2, c = this.cute, hs = serp.unit;
    this.head.scale.setScalar(hs * 1.35 * SLIM * Math.max(0.001, 1 - smooth(pop / 0.45))); this.head.visible = pop < 0.45; c.g.visible = pop > 0.02;
    c.g.position.copy(this.head.position); c.g.quaternion.copy(this.head.quaternion); c.g.scale.setScalar(hs * 1.12 * SLIM * Math.max(0.001, boing));
    c.eyes.forEach(({ e: y, p }) => { p.rotation.y = clamp((gaze.target.x - gaze.look.x) * 0.55 + gaze.look.x * 0.3, -0.5, 0.5); p.rotation.x = -clamp((gaze.target.y - gaze.look.y) * 0.5 + gaze.look.y * 0.3, -0.4, 0.4); y.scale.y = Math.max(0.08, 1 - (serp.head.lids[0].rotation.x + 0.62) / 1.9); });
    c.tongue.visible = serp.head.tongue.visible; c.tongue.scale.copy(serp.head.tongue.scale); c.tongue.rotation.copy(serp.head.tongue.rotation);
    // sparkles where he crosses into the village
    const mid = this.edge + CUTE1 / 2; this.stars.visible = !!j && pH > this.edge && this.off < mid;
    if (this.stars.visible) { this.ext(mid, e); const a = this.stars.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const l = (t * 1.1 + i * 0.37) % 1, an = i * 2.4, d = 0.35 + l * 1.5; a.setXYZ(i, e.x + nx * 0.3 + Math.cos(an) * d, e.y + 0.2 + Math.sin(an * 1.7) * d * 0.7 + l * 0.5, e.z + Math.sin(an) * d * 0.7); } a.needsUpdate = true; this.stars.material.opacity = 0.9; }
    if (this.me.visible) { const f = this.f; this.me.matrix.makeScale(f.k0, f.k0, 1).setPosition((f.x + (W / 2) * f.fs) * f.m * f.d0, (f.y - (H / 2) * f.fs) * f.m * f.d0, -f.d0).premultiply(camera.matrixWorld); this.me.matrixWorldNeedsUpdate = true; }
  }

  /* is he under this point of the screen? */
  hit(x, y, camera) {
    const { cx, rr, rings: R } = this.serp, T = this.v[5], f = innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    for (let i = R; i >= 0; i -= 3) {
      T.set(cx[i * 3], cx[i * 3 + 1], cx[i * 3 + 2]); const d = T.distanceTo(camera.position), size = (rr[i] * f) / d; T.project(camera); if (T.z > 1) continue;
      if (Math.hypot(((T.x + 1) / 2) * innerWidth - x, ((1 - T.y) / 2) * innerHeight - y) < Math.max(i > R - 60 ? 22 : 9, size * (i > R - 40 ? 2 : 1.2))) return d;
    }
    return 0;
  }
}
