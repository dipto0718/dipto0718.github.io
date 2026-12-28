// Sample site: SUV sales consultant (English + বাংলা), scroll-as-a-film. Original procedural 3D (no video, no brand assets).
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { STR, CHAPTERS, MODEL_TEXT, DELIVERY_TEXT, num } from "./i18n.js";
import { buildAnirban, buildPerson, buildProps } from "./avatar.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- data (names for reference; no prices/specs claimed) ---------- */
const MODELS = [
  { id: "thar-roxx", name: "Thar ROXX", seats: 5, ev: false, color: "#4b5a34", use: { offroad: 3, city: 2, highway: 2 } },
  { id: "scorpio-n", name: "Scorpio-N", seats: 7, ev: false, color: "#8e1119", use: { highway: 3, offroad: 2, city: 1 } },
  { id: "xuv700", name: "XUV700", seats: 7, ev: false, color: "#1f3f73", use: { highway: 3, city: 2, offroad: 1 } },
  { id: "xuv3xo", name: "XUV 3XO", seats: 5, ev: false, color: "#d9d6cf", use: { city: 3, highway: 2, offroad: 0 } },
  { id: "bolero-neo", name: "Bolero Neo", seats: 7, ev: false, color: "#3b3d40", use: { offroad: 3, city: 1, highway: 1 } },
  { id: "be6", name: "BE 6", seats: 5, ev: true, color: "#d4682c", use: { city: 3, highway: 2, offroad: 0 } },
  { id: "xev9e", name: "XEV 9e", seats: 5, ev: true, color: "#e4e2dc", use: { highway: 3, city: 2, offroad: 0 } },
];
let chosen = MODELS[1];

/* real deliveries from Anirban's public Facebook posts; customers are drawn as generic cartoon people */
const DELIVERIES = [
  { id: "classic", name: "Scorpio Classic", paint: "#101114", prop: "fob", jacket: true, balloons: ["#24b45a", "#f0a02c", "#e2464f"], who: { shirt: 0xf1eee6, trousers: 0x1f3350, seed: 5 }, post: "4816500621958640" },
  { id: "xuv3xo", name: "XUV 3XO", paint: "#eceae4", prop: "bag", jacket: true, balloons: ["#f2d23a", "#2f7fe0", "#1f9f5c", "#f6f4ef"], who: { shirt: 0x5f6f4c, trousers: 0x17181b, seed: 9 }, post: "4816486785293357" },
  { id: "thar", name: "Thar", paint: "#15171a", prop: "key", jacket: false, balloons: [], who: { shirt: 0x8fc4ea, trousers: 0x4f83ad, seed: 13 }, post: "122136262502757889" },
  { id: "scorpio", name: "Scorpio-N", paint: "#eceae4", prop: "bag", jacket: false, balloons: ["#ef3f86", "#f29ac6", "#2f86d8"], who: { shirt: 0xf6f5f1, trousers: 0x1d2536, seed: 17 }, post: "122118676604757889" },
];
let day = 0, stagePlay = null;

/* ---------- language ---------- */
const qsLang = new URLSearchParams(location.search).get("lang");
let lang = qsLang === "bn" || qsLang === "en" ? qsLang : (localStorage.getItem("sales-lang") || "en");
const t = (k) => STR[lang][k];
const tag = (m) => MODEL_TEXT[lang][m.id][0], why = (m) => MODEL_TEXT[lang][m.id][1];

/* ---------- film chrome: chapters, captions, ticks ---------- */
const sections = $$(".ch");
const menuBtn = $("#menu-btn"), menu = $("#chapters");
const setMenu = (open) => { menu.hidden = !open; menuBtn.setAttribute("aria-expanded", open); $("#menu-word").textContent = t(open ? "close" : "menu"); };
menuBtn.addEventListener("click", () => setMenu(menu.hidden));
$("#chap-list").addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

let chapter = -1;
function setChapter(i, force) {
  if (i === chapter && !force) return;
  chapter = i;
  const [title, place, cap] = CHAPTERS[lang][i];
  $("#chap-label").textContent = `${num(lang, i + 1, 2)} — ${lang === "en" ? title.toUpperCase() : title}`;
  $("#place").textContent = "— " + place;
  $$("#chap-list a").forEach((a, k) => a.classList.toggle("on", k === i));
  const el = $("#caption");
  el.classList.add("swap");
  setTimeout(() => { el.textContent = cap; el.classList.remove("swap"); }, force ? 0 : 260);
}

let tops = [];
const measure = () => { tops = sections.map((s) => s.offsetTop); };
function scrollProgress() {
  const y = scrollY + innerHeight * 0.45;
  for (let i = 0; i < tops.length - 1; i++) {
    if (y < tops[i + 1]) return i + Math.max(0, Math.min(1, ((y - tops[i]) / (tops[i + 1] - tops[i]) - 0.45) / 0.55)); // hold each scene, then move
  }
  return tops.length - 1;
}

/* ---------- chips helper ---------- */
function chipGroup(el, onPick) {
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    e.preventDefault();
    $$("button", el).forEach((x) => x.setAttribute("aria-pressed", x === b));
    onPick?.(b.dataset.v, b);
  });
}
const pressable = (el) => $$("button", el).forEach((b) => { b.type = "button"; if (!b.hasAttribute("aria-pressed")) b.setAttribute("aria-pressed", "false"); });

/* ---------- lineup cards + model chips ---------- */
function renderModels() {
  $("#cards").innerHTML = MODELS.map((m, i) => `
  <article class="card" data-id="${m.id}" tabindex="0" role="button" aria-label="${esc(m.name)}" style="--r:${(i % 2 ? 1.4 : -1.4)}deg;--c:${m.color}">
    <span class="n">${num(lang, i + 1, 2)} / ${num(lang, MODELS.length, 2)} · ${m.ev ? t("electric") : t("suv")}</span>
    <h3>${esc(m.name)}</h3><p>${esc(tag(m))} · ${t("seats")(m.seats)}</p><span class="sw"></span>
  </article>`).join("");
  $("#model-chips").innerHTML = MODELS.map((m) => `<button data-v="${m.id}">${esc(m.name)}</button>`).join("");
  pressable($("#model-chips"));
  markChosen();
}
function markChosen() {
  $$(".card").forEach((c) => c.classList.toggle("on", c.dataset.id === chosen.id));
  $$("#model-chips button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === chosen.id));
}
function choose(id) {
  chosen = MODELS.find((m) => m.id === id) || chosen;
  markChosen();
  car?.paint(chosen.color);
}
$("#cards").addEventListener("click", (e) => { const c = e.target.closest(".card"); if (c) choose(c.dataset.id); });
$("#cards").addEventListener("keydown", (e) => { const c = e.target.closest(".card"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choose(c.dataset.id); } });
chipGroup($("#model-chips"), (v) => choose(v));

/* ---------- SUV finder ---------- */
const want = {};
$$("#finder .chips").forEach((g) => { pressable(g); chipGroup(g, (v) => { want[g.dataset.q] = v; answer(true); }); });
function answer(pick) {
  if (!want.seats || !want.use || !want.fuel) return;
  let pool = MODELS.filter((m) => (want.fuel === "ev") === m.ev);
  let note = "";
  const bySeats = pool.filter((m) => want.seats !== "7" || m.seats >= 7);
  if (bySeats.length) pool = bySeats; else note = t("noEv7");
  const score = (m) => m.use[want.use] * 2 + (want.seats === "7" && m.seats >= 7 ? 2 : 0) + (want.seats === "2" && m.seats === 5 ? 1 : 0);
  pool.sort((a, b) => score(b) - score(a));
  const [best, alt] = pool;
  const box = $("#answer");
  box.hidden = false;
  box.innerHTML = `<p class="eyebrow">${t("match")}</p><h3>${esc(best.name)}</h3><p>${esc(why(best))}</p>
    ${note ? `<p class="fine">${esc(note)}</p>` : ""}
    ${alt ? `<p class="fine">${t("alsoLook")(esc(alt.name), esc(tag(alt)))}</p>` : ""}
    <div class="row"><a class="btn gold" href="#drive" data-pick="${best.id}">${esc(t("tryBtn")(best.name))}</a></div>`;
  if (pick) choose(best.id);
}
$("#answer").addEventListener("click", (e) => { const a = e.target.closest("[data-pick]"); if (a) choose(a.dataset.pick); });

/* ---------- booking: days + times ---------- */
let pickDay = -1, pickTime = -1;
const dayDate = (i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d; };
function renderSlots() {
  const D = t("days"), M = t("months");
  $("#days").innerHTML = Array.from({ length: 6 }, (_, i) => {
    const d = dayDate(i);
    return `<button data-v="${i}" aria-pressed="${i === pickDay}"><small>${D[d.getDay()]}</small><b>${num(lang, d.getDate())}</b><small>${M[d.getMonth()]}</small></button>`;
  }).join("");
  $("#times").innerHTML = t("times").map((x, i) => `<button data-v="${i}" aria-pressed="${i === pickTime}">${x}</button>`).join("");
  pressable($("#days")); pressable($("#times"));
}
chipGroup($("#days"), (v) => (pickDay = +v));
chipGroup($("#times"), (v) => (pickTime = +v));

$("#book").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target, name = f.name.value.trim(), area = f.area.value.trim();
  if (!name) { f.name.focus(); f.name.placeholder = t("nameNeeded"); return; }
  const day = pickDay < 0 ? "" : dayDate(pickDay).toLocaleDateString(t("locale"), { weekday: "short", day: "numeric", month: "short" });
  const msg = t("wa")({ name, area, model: chosen.name, day, time: pickTime < 0 ? "" : t("times")[pickTime] });
  // Real site: open(`https://wa.me/91XXXXXXXXXX?text=${encodeURIComponent(msg)}`, "_blank");
  $("#wa-text").textContent = msg;
  $("#wa-preview").showModal();
});
$("#wa-close").addEventListener("click", () => $("#wa-preview").close());

/* ---------- delivery diary: polaroids that replay each handover ---------- */
function renderDiary() {
  $("#diary").innerHTML = DELIVERIES.map((x, i) => {
    const [when, spec] = DELIVERY_TEXT[lang][x.id];
    return `<button type="button" class="snap" data-day="${i}" aria-pressed="${i === day}" style="--r:${[-3, 2, -1.6, 3][i]}deg">
    <img src="img/delivery-${x.id}.jpg" width="360" height="360" loading="lazy" alt="" /><span class="stamp">${t("stamp")}</span>
    <b>${esc(x.name)}</b><small>${esc(when)} · ${esc(spec)}</small></button>`;
  }).join("");
  renderNote();
}
function renderNote() {
  const x = DELIVERIES[day], [when, , line] = DELIVERY_TEXT[lang][x.id];
  $("#diary-note").innerHTML = `<p><b>${esc(x.name)}</b> · ${esc(when)}<br />${esc(line)}</p><div class="row">
    <button type="button" class="btn gold" id="replay">${t("replay")}</button>
    <a class="btn ghost" href="https://www.facebook.com/photo/?fbid=${x.post}" target="_blank" rel="noopener">${t("seePost")}</a></div>`;
}
$("#diary").addEventListener("click", (e) => {
  const b = e.target.closest("[data-day]"); if (!b) return;
  day = +b.dataset.day; $$("#diary .snap").forEach((s, i) => s.setAttribute("aria-pressed", i === day));
  renderNote(); stagePlay?.(); showStage();
});
$("#diary-note").addEventListener("click", (e) => { if (e.target.closest("#replay")) { stagePlay?.(); showStage(); } });
function showStage() { // on phones, keep the 3D scene in view above the photo strip
  if (innerWidth > 700) return;
  const strip = $("#diary"), card = strip.children[day]; strip.scrollTo({ left: card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2, behavior: reduced ? "auto" : "smooth" });
  scrollTo({ top: $("#diary").getBoundingClientRect().top + scrollY - innerHeight * 0.52, behavior: reduced ? "auto" : "smooth" });
}

/* ---------- apply a language to everything ---------- */
function applyLang(next) {
  lang = next;
  localStorage.setItem("sales-lang", lang);
  document.documentElement.lang = lang;
  document.title = t("title");
  $$("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $$("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
  const lb = $("#lang-btn");
  lb.textContent = t("langBtn"); lb.lang = lang === "en" ? "bn" : "en"; lb.setAttribute("aria-label", t("langLabel"));
  $("#chap-list").innerHTML = CHAPTERS[lang].map((c, i) => `<li><a href="#${sections[i].id}"><small>${num(lang, i + 1, 2)}</small>${esc(c[0])}</a></li>`).join("");
  $("#chapters").setAttribute("aria-label", t("chapters"));
  setMenu(!menu.hidden);
  renderModels(); renderSlots(); renderDiary(); answer(false);
  if (chapter >= 0) setChapter(chapter, true);
  requestAnimationFrame(measure); // Bengali text wraps differently, so section heights change
}
$("#lang-btn").addEventListener("click", () => applyLang(lang === "en" ? "bn" : "en"));
applyLang(lang);

/* ---------- 3D: the road film ---------- */
const STAGES = [ // one per chapter
  { top: "#1d2b52", bot: "#f2884a", sun: "#ffb27a", sunI: 1.6, hemi: 0.7, night: 0.45, speed: 0,  cam: [5.0, 1.6, -8.0], look: [0.1, 1.0, -0.6] },
  { top: "#04060e", bot: "#1b2247", sun: "#8fa6ff", sunI: 0.5, hemi: 0.35, night: 1,  speed: 0,  cam: [-8.8, 2.9, 4.6], look: [0, 0.9, 0] },
  { top: "#06081a", bot: "#2c2050", sun: "#b49cff", sunI: 0.5, hemi: 0.35, night: 1,  speed: 12, cam: [1.0, 11.5, 10.5],  look: [0, 0.6, -1] },
  { top: "#4677b8", bot: "#ffc98c", sun: "#ffd2a0", sunI: 2.4, hemi: 1.0, night: 0.12, speed: 18, cam: [9.6, 1.3, 2.2],  look: [0, 1.0, 0] },
  { top: "#6aa6de", bot: "#eef4f8", sun: "#ffffff", sunI: 2.8, hemi: 1.2, night: 0,   speed: 0,  cam: [1.7, 1.75, -8.3], look: [0, 1.0, -1.2] },
  { top: "#2b1c42", bot: "#ff9a58", sun: "#ffa86b", sunI: 1.4, hemi: 0.6, night: 0.5, speed: 0,  cam: [-5.2, 1.7, -7.0], look: [0, 1.0, 0] },
  { top: "#03040b", bot: "#141a34", sun: "#8fa6ff", sunI: 0.4, hemi: 0.3, night: 1,  speed: 24, cam: [0, 3.4, 14.5],  look: [0, 1.2, -6] },
];

let car = null;
start3D();

function start3D() {
  const canvas = $("#road");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: "high-performance" });
  } catch { document.documentElement.style.background = "linear-gradient(#1d2b52,#f2884a)"; return wire(null); }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // sky dome
  const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(420, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "uniform vec3 top; uniform vec3 bot; varying float h; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.02, 0.45, h)), 1.); }",
  })));
  scene.fog = new THREE.Fog(0x000000, 40, 260);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222018, 0.7); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-30, 18, -60); scene.add(sun);

  // ground + road
  const flat = (w, l, color, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshStandardMaterial({ color, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.y = y; scene.add(m); return m; };
  flat(900, 900, 0x1a1c20, -0.02);
  flat(11, 900, 0x2b2c31, 0);
  flat(3, 900, 0x4a4845, 0.05).position.x = -7; flat(3, 900, 0x4a4845, 0.05).position.x = 7;
  flat(0.14, 900, 0xd9d4c8, 0.01).position.x = -5.1; flat(0.14, 900, 0xd9d4c8, 0.01).position.x = 5.1;

  // looping scenery: z = ((base + travel) mod LEN) - FAR
  const LEN = 320, FAR = 260, loopers = [];
  const loop = (obj, z) => { obj.userData.z0 = z; loopers.push(obj); scene.add(obj); return obj; };
  const dashGeo = new THREE.BoxGeometry(0.16, 0.02, 3), dashMat = new THREE.MeshBasicMaterial({ color: 0xf3e9c8 });
  for (let z = 0; z < LEN; z += 9) loop(new THREE.Mesh(dashGeo, dashMat), z);

  const winTex = windowTexture();
  const bodyMats = [0x23262d, 0x2b2a30, 0x1e2229, 0x302c2a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: 0xffd9a0, emissiveMap: winTex, emissiveIntensity: 1 }));
  for (let side of [-1, 1]) for (let z = 0; z < LEN; z += 0) {
    const w = 8 + Math.random() * 10, d = 8 + Math.random() * 8, h = 10 + Math.random() * (Math.random() < 0.25 ? 60 : 26);
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv; // scale UVs so windows stay square-ish
    for (let i = 0; i < uv.count; i++) { const face = Math.floor(i / 4); const sx = face < 2 ? d : w, sy = face === 2 || face === 3 ? d : h; uv.setXY(i, uv.getX(i) * sx / 4, uv.getY(i) * sy / 4); }
    const b = new THREE.Mesh(g, bodyMats[Math.floor(Math.random() * bodyMats.length)]);
    b.position.set(side * (17 + w / 2 + Math.random() * 6), h / 2, 0);
    loop(b, z + d / 2); z += d + 2 + Math.random() * 6;
  }
  const postMat = new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.6, roughness: 0.4 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
  const glowTex = radial("rgba(255,214,150,1)", "rgba(255,214,150,0)");
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  for (let side of [-1, 1]) for (let z = side > 0 ? 12 : 0; z < LEN; z += 24) {
    const lamp = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 7, 8), postMat); post.position.y = 3.5;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), postMat); arm.position.set(-side * 0.8, 7, 0);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.25), bulbMat); bulb.position.set(-side * 1.5, 6.92, 0);
    const glow = new THREE.Sprite(glowMat); glow.scale.set(4, 4, 1); glow.position.copy(bulb.position);
    lamp.add(post, arm, bulb, glow); lamp.position.x = side * 6.6;
    lamp.userData.lamp = true; loop(lamp, z);
  }

  car = buildCar(); scene.add(car.group);
  const cast = buildCast(scene);

  // state
  const S = { top: new THREE.Color(), bot: new THREE.Color(), sun: new THREE.Color(), sunI: 1, hemi: 1, night: 0, speed: 0,
    az: 0, r: 10, cy: 2, look: new THREE.Vector3(0, 1, 0) };
  // camera orbits the car (angle/radius/height) so moving between stops never passes through it
  const sph = STAGES.map((st) => ({ az: Math.atan2(st.cam[0], st.cam[2]), r: Math.hypot(st.cam[0], st.cam[2]), y: st.cam[1] }));
  const angLerp = (a0, a1, t) => { let d = ((a1 - a0 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a0 + d * t; };
  const T = { top: new THREE.Color(), bot: new THREE.Color(), sun: new THREE.Color(), look: new THREE.Vector3() };
  const tmp = new THREE.Color(), v = new THREE.Vector3(), L0 = THREE.MathUtils.lerp;
  let travel = 0, last = performance.now(), first = true, p = 0;

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 0.8 ? 55 : 42;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", () => { resize(); measure(); });
  resize();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    p = scrollProgress();
    const i = Math.min(STAGES.length - 2, Math.floor(p)), f = THREE.MathUtils.smootherstep(p - i, 0, 1);
    const a = STAGES[i], b = STAGES[i + 1];
    setChapter(Math.min(sections.length - 1, Math.floor(p + 0.02)));
    T.top.set(a.top).lerp(tmp.set(b.top), f); T.bot.set(a.bot).lerp(tmp.set(b.bot), f); T.sun.set(a.sun).lerp(tmp.set(b.sun), f);
    const sa = sph[i], sb = sph[i + 1];
    const tAz = angLerp(sa.az, sb.az, f), tR = L0(sa.r, sb.r, f) + Math.sin(f * Math.PI) * 2.5, tY = L0(sa.y, sb.y, f);
    T.look.fromArray(a.look).lerp(v.fromArray(b.look), f);
    const L = THREE.MathUtils.lerp, k = first ? 1 : 1 - Math.exp(-dt * 3), first0 = first;
    first = false;
    S.top.lerp(T.top, k); S.bot.lerp(T.bot, k); S.sun.lerp(T.sun, k);
    S.sunI = L(S.sunI, L(a.sunI, b.sunI, f), k); S.hemi = L(S.hemi, L(a.hemi, b.hemi, f), k);
    S.night = L(S.night, L(a.night, b.night, f), k); S.speed = L(S.speed, L(a.speed, b.speed, f) * (reduced ? 0.3 : 1), k * 0.6);
    S.az = angLerp(S.az, tAz, first0 ? 1 : k); S.r = L(S.r, tR, first0 ? 1 : k); S.cy = L(S.cy, tY, first0 ? 1 : k); S.look.lerp(T.look, k);

    skyU.top.value.copy(S.top); skyU.bot.value.copy(S.bot); scene.fog.color.copy(S.bot);
    sun.color.copy(S.sun); sun.intensity = S.sunI; hemi.intensity = S.hemi; hemi.color.copy(S.top).lerp(tmp.set(0xffffff), 0.6);
    bodyMats.forEach((m) => (m.emissiveIntensity = 0.15 + S.night * 1.1));
    glowMat.opacity = 0.15 + S.night * 0.85;
    renderer.toneMappingExposure = 0.9 + (1 - S.night) * 0.2;

    travel += S.speed * dt;
    for (const o of loopers) {
      o.position.z = ((((o.userData.z0 + travel) % LEN) + LEN) % LEN) - FAR;
      if (o.userData.lamp) o.visible = Math.hypot(o.position.x - camera.position.x, o.position.z - camera.position.z) > 6.5; // never block the lens
    }
    car.update(now / 1000, dt, S.speed, S.night, p);
    cast.update(now / 1000, dt, p, camera);

    // put the car beside the text on wide screens, above it on phones; centre it for the finale
    const w = innerWidth, h = innerHeight, centre = THREE.MathUtils.clamp(p - 5, 0, 1);
    if (w / h >= 0.9) camera.setViewOffset(w, h, -w * 0.2 * (1 - centre), 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.16 * (1 - centre), w, h);
    const zoom = w / h < 0.8 ? 1.35 : 1;
    camera.position.set(Math.sin(S.az) * S.r * zoom, S.cy * (zoom > 1 ? 1.15 : 1), Math.cos(S.az) * S.r * zoom);
    camera.lookAt(S.look);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  wire(() => requestAnimationFrame(frame));
}

function wire(go) {
  measure();
  addEventListener("load", measure);
  if (!go) { addEventListener("scroll", () => setChapter(Math.floor(scrollProgress() + 0.02)), { passive: true }); setChapter(0); return; }
  setChapter(0);
  choose(chosen.id);
  go();
}

/* ---------- Anirban and his customers ---------- */
function buildCast(scene) {
  const me = buildAnirban(), props = buildProps(); scene.add(me.group);
  const spots = { // chapter: where he stands, what he does
    0: { at: [0.55, 0, -3.75], pose: "wave" }, 1: { at: [-1.7, 0, 2.7], pose: "present" }, 4: { at: [0.66, 0, -3.55], pose: "hold" }, 5: { at: [-1.75, 0, -2.0], pose: "offer" },
  };
  me.arms[0].hand.add(props.small); props.small.position.set(0, -0.06, 0.03);
  const scenes = DELIVERIES.map((x) => { const c = buildPerson({ width: 0.8, skin: 0x8a5a3c, longSleeves: true, ...x.who }); c.group.visible = false; c.group.position.set(-0.66, 0, -3.55); scene.add(c.group); return c; });
  const gift = new THREE.Group(); scene.add(gift); gift.add(props.key, props.fob, props.bag);
  props.balloons.position.set(0, 0.92, -2.62); scene.add(props.balloons);

  // confetti
  const N = 130, bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.03), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), o = new THREE.Object3D();
  const cols = ["#f2b632", "#d7263d", "#2f86d8", "#24b45a", "#f6f4ef", "#ef3f86"].map((c) => new THREE.Color(c));
  const seeds = Array.from({ length: N }, (_, i) => { bits.setColorAt(i, cols[i % 6]); return [(Math.random() - 0.5) * 4.2, 2.6 + Math.random() * 1.6, -3.4 + (Math.random() - 0.5) * 1.8, 0.55 + Math.random() * 0.6, Math.random() * 6.28]; });
  bits.frustumCulled = false; bits.visible = false; scene.add(bits);

  let since = 99, shown = -1, was = false, grow = 0;
  const UP = new THREE.Vector3(0, 1, 0); // full-size local point, so the pop-in scale never throws the hands off
  const local = (g, x, y, z) => new THREE.Vector3(x, y, z).sub(g.position).applyAxisAngle(UP, -g.rotation.y).divideScalar(g === me.group ? 1.03 : 1);
  stagePlay = () => { since = 0; };
  const back = (x) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
  const face = (g, tx, tz) => Math.atan2(tx - g.position.x, tz - g.position.z);

  return {
    update(t, dt, p, camera) {
      const k = Math.round(p), spot = spots[k], near = spot ? THREE.MathUtils.clamp((0.36 - Math.abs(p - k)) * 6, 0, 1) : 0;
      grow += (near - grow) * (1 - Math.exp(-dt * 10));
      me.group.visible = grow > 0.02 && !!spot;
      const gifting = k === 4;
      props.small.visible = k === 5;
      if (gifting && !was) since = 0;
      was = gifting;
      since += dt;
      const x = DELIVERIES[day];
      if (gifting && shown !== day) { shown = day; props.tint(x.balloons); props.key.visible = x.prop === "key"; props.fob.visible = x.prop === "fob"; props.bag.visible = x.prop === "bag"; car.paint(x.paint); }
      if (!gifting && shown >= 0) { shown = -1; car.paint(chosen.color); }
      scenes.forEach((c, i) => (c.group.visible = gifting && i === day && grow > 0.02));
      gift.visible = gifting && grow > 0.3; props.balloons.visible = gifting; props.balloons.scale.setScalar(Math.max(0.001, grow)); props.balloons.rotation.z = Math.sin(t * 1.3) * 0.05;
      if (!spot) { bits.visible = false; return; }

      me.group.scale.setScalar(1.03 * Math.max(0.001, back(grow))); me.group.position.fromArray(spot.at);
      me.jacket(gifting && x.jacket).pose(spot.pose);
      const cx = camera.position.x, cz = camera.position.z;
      if (!gifting) { me.group.rotation.y = face(me.group, cx, cz) + (k === 1 ? 0.35 : 0); me.look(k === 1 ? -0.3 : 0); }
      else {
        const c = scenes[day], pass = reduced ? 1 : THREE.MathUtils.smootherstep(since, 0.25, 1.3); // the gift moves from him to the middle
        c.group.scale.setScalar(Math.max(0.001, back(grow)));
        const apart = x.prop === "bag" ? 0.54 : 0.66; me.group.position.x = apart; c.group.position.x = -apart;
        me.group.rotation.y = face(me.group, -0.5, -5.4); c.group.rotation.y = face(c.group, 0.5, -5.4);
        me.look(face(me.group, cx, cz) - me.group.rotation.y); c.look(face(c.group, cx, cz) - c.group.rotation.y);
        const isBag = x.prop === "bag", gx = 0.42 * (1 - pass), gy = (isBag ? 1.2 : 1.1) + Math.sin(t * 2.2) * 0.008, gz = -3.86;
        gift.position.set(gx, gy, gz); gift.rotation.set(0, Math.PI, isBag ? 0.03 : -0.02);
        const restA = local(c.group, -1.0, 0.92, -3.62), restB = local(c.group, -1.05, 0.88, -3.62);
        if (isBag) { // he holds the handles and the side, the customer takes the other side
          me.hold(local(me.group, gx + 0.17, gy - 0.28, gz + 0.03), local(me.group, gx + 0.02, gy + 0.03, gz + 0.02));
          c.hold(local(c.group, gx - 0.17, gy - 0.14, gz + 0.03).lerp(restA, 1 - pass), local(c.group, gx - 0.17, gy - 0.3, gz + 0.03).lerp(restB, 1 - pass));
        } else {
          const half = x.prop === "fob" ? 0.42 : 0.47, low = x.prop === "fob" ? -0.12 : -0.02;
          me.hold(local(me.group, gx + half, gy + low, gz + 0.05), local(me.group, gx + half * 0.66, gy + low - 0.08, gz + 0.05));
          c.hold(local(c.group, gx - half * 0.66, gy + low - 0.08, gz + 0.05).lerp(restA, 1 - pass), local(c.group, gx - half, gy + low, gz + 0.05).lerp(restB, 1 - pass));
        }
        c.update(t, dt);
      }
      me.update(t, dt);

      const on = gifting && since > 0.9 && since < 5.5 && !reduced; bits.visible = on;
      if (on) {
        const a = since - 0.9;
        seeds.forEach(([sx, sy, sz, v, r], i) => { const y = sy - a * v; o.position.set(sx + Math.sin(a * 2 + r) * 0.12, y, sz); o.rotation.set(a * 4 + r, a * 3, r); o.scale.setScalar(y < 0.03 ? 0.0001 : 1); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); });
        bits.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

/* ---------- the SUV (built from boxes; generic shape, no badges) ---------- */
function buildCar() {
  const group = new THREE.Group();
  const paintMat = new THREE.MeshPhysicalMaterial({ color: chosen.color, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.7 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0d12, metalness: 0.2, roughness: 0.05, clearcoat: 1 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, metalness: 1, roughness: 0.18 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dc, emissiveIntensity: 2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1d2e, emissiveIntensity: 1.5 });
  const box = (w, h, l, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat); m.position.set(x, y, z); group.add(m); return m; };

  const rbox = (w, h, l, r, mat, x, y, z, shape) => {
    const g = new RoundedBoxGeometry(w, h, l, 3, r), pos = g.attributes.position;
    if (shape) { for (let i = 0; i < pos.count; i++) { const o = shape(pos.getX(i), pos.getY(i), pos.getZ(i), h, l); pos.setXYZ(i, o[0], o[1], o[2]); } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); group.add(m); return m;
  };
  // body with a bonnet that dips toward the nose
  rbox(2.0, 0.88, 4.5, 0.16, paintMat, 0, 0.88, 0, (x, y, z) => [x, y > 0 && z < -1.1 ? y - 0.12 * ((-z - 1.1) / 1.15) : y, z]);
  // glasshouse: narrower at the top, raked windscreen, upright tailgate
  rbox(1.84, 0.76, 2.75, 0.12, glass, 0, 1.68, 0.38, (x, y, z, h) => {
    const t = (y + h / 2) / h; return [x * (1 - 0.12 * t), y, z < 0 ? z + 0.62 * t : z - 0.12 * t];
  });
  rbox(1.62, 0.09, 2.02, 0.04, paintMat, 0, 2.08, 0.62);   // floating roof
  for (const s of [-1, 1]) {
    box(0.05, 0.06, 1.7, chrome, s * 0.7, 2.17, 0.62);     // roof rails
    box(0.03, 0.035, 2.6, chrome, s * 0.93, 1.31, 0.38);   // beltline
    box(0.08, 0.26, 4.2, black, s * 1.0, 0.54, 0);         // cladding
    box(0.2, 0.14, 0.28, black, s * 1.06, 1.42, -0.86);    // mirror
    box(0.42, 0.07, 0.05, headMat, s * 0.62, 1.13, -2.25); // LED headlamp strip
    box(0.06, 0.34, 0.05, headMat, s * 0.88, 0.92, -2.25); // C-shaped DRL drop
    box(0.38, 0.1, 0.05, tailMat, s * 0.72, 1.18, 2.25);   // tail lamp
  }
  box(1.18, 0.42, 0.05, black, 0, 0.93, -2.26);            // grille
  for (let i = 0; i < 6; i++) box(0.05, 0.36, 0.03, chrome, -0.4 + i * 0.16, 0.93, -2.29);
  box(1.9, 0.22, 0.12, black, 0, 0.5, -2.24);              // bumpers
  box(1.0, 0.07, 0.24, chrome, 0, 0.41, -2.22);            // skid plate
  box(1.9, 0.22, 0.12, black, 0, 0.5, 2.24);
  box(1.06, 0.04, 0.05, tailMat, 0, 1.18, 2.26);           // light bar

  const wheels = [];
  const tyreGeo = new THREE.CylinderGeometry(0.47, 0.47, 0.34, 28); tyreGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.35, 24); rimGeo.rotateZ(Math.PI / 2);
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x2b2e33, metalness: 0.8, roughness: 0.35 });
  const spokeGeo = new THREE.BoxGeometry(0.04, 0.56, 0.08), archGeo = new THREE.TorusGeometry(0.6, 0.09, 6, 18, Math.PI);
  for (const [x, z] of [[-0.98, -1.45], [0.98, -1.45], [-0.98, 1.45], [0.98, 1.45]]) {
    const w = new THREE.Group(); w.add(new THREE.Mesh(tyreGeo, tyreMat), new THREE.Mesh(rimGeo, rimMat));
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(spokeGeo, chrome); sp.position.x = Math.sign(x) * 0.17; sp.rotation.x = k * Math.PI * 2 / 5; w.add(sp); }
    w.position.set(x, 0.47, z); group.add(w); wheels.push(w);
    const arch = new THREE.Mesh(archGeo, black); arch.rotation.y = Math.PI / 2; arch.position.set(Math.sign(x) * 1.0, 0.47, z); group.add(arch);
  }
  // blob shadow + headlight beams
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.6), new THREE.MeshBasicMaterial({ map: radial("rgba(0,0,0,.75)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; group.add(shadow);
  const beamMat = new THREE.MeshBasicMaterial({ map: radial("rgba(255,240,210,.55)", "rgba(255,240,210,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(6, 16), beamMat);
  beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.03, -9.5); group.add(beam);

  // delivery-day ribbon
  const ribbon = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xd7263d, roughness: 0.5 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 4.62), red); b1.position.y = 2.14;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.02, 0.16), red); b2.position.set(0, 1.36, -1.45);
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.22, 0.07, 48, 8, 2, 3), red); bow.position.set(0, 2.36, 0.4);
  ribbon.add(b1, b2, bow); ribbon.scale.setScalar(0.001); group.add(ribbon);

  const target = new THREE.Color(chosen.color);
  return {
    group,
    paint(hex) { target.set(hex); const dark = target.r + target.g + target.b < 0.08; paintMat.metalness = dark ? 0 : 0.55; paintMat.clearcoat = dark ? 0.22 : 1; paintMat.specularIntensity = dark ? 0.35 : 1; },
    update(t, dt, speed, night, p) {
      paintMat.color.lerp(target, 1 - Math.exp(-dt * 4));
      for (const w of wheels) w.rotation.x -= speed * dt / 0.47;
      group.position.y = speed > 0.5 ? Math.sin(t * 13) * 0.012 : 0;
      group.rotation.z = Math.sin(t * 0.9) * 0.004 * Math.min(1, speed / 5);
      headMat.emissiveIntensity = 0.6 + night * 2.2;
      beamMat.opacity = night * 0.9;
      const r = THREE.MathUtils.clamp(1 - Math.abs(p - 4) * 1.6, 0, 1);
      ribbon.scale.setScalar(Math.max(0.001, r)); bow.rotation.y = t * 0.6;
    },
  };
}

/* ---------- canvas textures ---------- */
function radial(inner, outer) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function windowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    if (Math.random() < 0.45) continue;
    g.fillStyle = `rgba(255,${200 + Math.random() * 40},${130 + Math.random() * 60},${0.5 + Math.random() * 0.5})`;
    g.fillRect(x * 32 + 8, y * 32 + 9, 16, 14);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
