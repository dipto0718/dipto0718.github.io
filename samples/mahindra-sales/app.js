// Sample site: SUV sales consultant (English + বাংলা), scroll-as-a-film. Original procedural 3D (no video, no brand assets).
import * as THREE from "three";
import { STR, CHAPTERS, MODEL_TEXT, DELIVERY_TEXT, num } from "./i18n.js";
import { buildAnirban, buildPerson, buildProps } from "./avatar.js";
import { buildVehicle, MAT } from "./cars.js";
import { loadReal } from "./real.js";
import { studioScene } from "./studio.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { makeScatter } from "./scatter.js";
import { createInside, buildCountry } from "./inside.js";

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
const MORE = [ // also delivered by Anirban: can be booked and sat in, but not part of the seven-key board
  { id: "classic", name: "Scorpio Classic", seats: 7, ev: false, color: "#101114" },
  { id: "thar", name: "Thar", seats: 4, ev: false, color: "#a3161c" },
];
const ALL = [...MODELS, ...MORE];
let chosen = MODELS[1];
let car = null, insideApi = null; // the garage and the driver's seat, once 3D has started

/* real deliveries from Anirban's public Facebook posts; customers are drawn as generic cartoon people */
const DELIVERIES = [
  { id: "classic", name: "Scorpio Classic", paint: "#101114", prop: "fob", jacket: true, balloons: ["#24b45a", "#f0a02c", "#e2464f"], who: { shirt: 0xf1eee6, trousers: 0x1f3350, seed: 5 }, post: "4816500621958640" },
  { id: "xuv3xo", name: "XUV 3XO", paint: "#eceae4", prop: "bag", jacket: true, balloons: ["#f2d23a", "#2f7fe0", "#1f9f5c", "#f6f4ef"], who: { shirt: 0x5f6f4c, trousers: 0x17181b, seed: 9 }, post: "4816486785293357" },
  { id: "thar", name: "Thar", paint: "#15171a", prop: "key", jacket: false, balloons: [], who: { shirt: 0x8fc4ea, trousers: 0x4f83ad, seed: 13 }, post: "122136262502757889" },
  { id: "scorpio", car: "scorpio-n", name: "Scorpio-N", paint: "#eceae4", prop: "bag", jacket: false, balloons: ["#ef3f86", "#f29ac6", "#2f86d8"], who: { shirt: 0xf6f5f1, trousers: 0x1d2536, seed: 17 }, post: "122118676604757889" },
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
  $("#model-chips").innerHTML = ALL.map((m) => `<button data-v="${m.id}">${esc(m.name)}</button>`).join("");
  pressable($("#model-chips"));
  markChosen();
}
function markChosen() {
  $$(".card").forEach((c) => c.classList.toggle("on", c.dataset.id === chosen.id));
  $$("#model-chips button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === chosen.id));
  $("#sit-btn").textContent = t("sitIn")(chosen.name);
}
function choose(id) {
  chosen = ALL.find((m) => m.id === id) || chosen;
  markChosen();
  return car?.show(chosen.id, chosen.color);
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
    <div class="row"><a class="btn gold" href="#drive" data-pick="${best.id}">${esc(t("tryBtn")(best.name))}</a><button type="button" class="btn ghost" data-sit="${best.id}">${esc(t("sitIn")(best.name))}</button></div>`;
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
  renderModels(); renderSlots(); renderDiary(); answer(false); insideUi();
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

start3D();
insideWire();

function start3D() {
  const canvas = $("#road");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: "high-performance" });
  } catch { document.documentElement.style.background = "linear-gradient(#1d2b52,#f2884a)"; return wire(null); }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.debug.checkShaderErrors = false; // no waiting on the graphics driver
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600); camera.layers.enable(1);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studioScene(), 0.02).texture;

  // sky dome
  const skyReal = { value: 0 }, skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...skyU, real: skyReal },
    vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "uniform vec3 top; uniform vec3 bot; uniform float real; varying float h; void main(){ vec3 c = mix(bot, top, smoothstep(-0.02, 0.45, h)); gl_FragColor = vec4(mix(c, pow(c, vec3(1. / 2.2)), real), 1.); }",
  })); dome.renderOrder = 1; scene.add(dome); // drawn last, only where nothing covers it
  scene.fog = new THREE.Fog(0x000000, 40, 260);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222018, 0.7); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-30, 18, -60); scene.add(sun);

  // ground + road; the road can bend (x grows with z squared) while someone is driving
  const world = new THREE.Group(), bend = { value: 0 }; scene.add(world);
  const bendy = (m) => { m.onBeforeCompile = (sh) => { sh.uniforms.uBend = bend; sh.vertexShader = "uniform float uBend;\n" + sh.vertexShader.replace("#include <project_vertex>", "vec4 mvPosition = modelMatrix * vec4(transformed, 1.0); mvPosition.x += uBend * mvPosition.z * mvPosition.z; mvPosition = viewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;"); }; return m; };
  const flat = (w, l, color, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l, 1, 180), bendy(new THREE.MeshLambertMaterial({ color }))); m.rotation.x = -Math.PI / 2; m.position.y = y; m.frustumCulled = false; world.add(m); return m; };
  const ground = flat(900, 900, 0x34373e, -0.02).material, tar = flat(11, 900, 0x62646b, 0).material;
  tar.map = tarTexture(); tar.map.repeat.set(2, 164);
  const kerb = flat(3, 900, 0x8a867f, 0.05); kerb.position.x = -7; const kerb2 = flat(3, 900, 0x8a867f, 0.05); kerb2.position.x = 7;
  flat(0.14, 900, 0xd9d4c8, 0.01).position.x = -5.1; flat(0.14, 900, 0xd9d4c8, 0.01).position.x = 5.1;

  // scenery is GPU-instanced: each shape goes to the graphics chip once and is drawn many times in one call
  const LEN = 320, FAR = 260, small = innerWidth < 700, scatter = makeScatter({ bend, FAR }), city = new THREE.Group(), land = new THREE.Group(); world.add(city, land); land.visible = false;
  const rnd = (a, b) => a + Math.random() * (b - a), list = [];
  for (let z = 0; z < LEN; z += 9) list.push([0, z]);
  scatter.field(world, new THREE.BoxGeometry(0.16, 0.02, 3), new THREE.MeshBasicMaterial({ color: 0xf3e9c8 }), list);

  const blocks = [], tones = ["#23262d", "#2b2a30", "#1e2229", "#302c2a"]; // the front row, then two taller rows behind it
  for (const side of [-1, 1]) for (const [x0, x1, h0, h1, gap] of [[17, 23, 10, 36, 6], [38, 48, 18, 60, 5], [62, 84, 26, 92, 6]]) for (let z = 0; z < LEN - 6;) {
    const w = rnd(8, 18), d = Math.min(rnd(8, 16), LEN - z), h = rnd(h0, h1) * (Math.random() < 0.15 ? 1.5 : 1); blocks.push([side * (rnd(x0, x1) + w / 2), z + d / 2, { sx: w, sy: h, sz: d, color: tones[Math.floor(rnd(0, 4))] }]); z += d + rnd(2, 2 + gap);
  }
  const cityMat = scatter.field(city, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, emissive: 0xffd9a0, emissiveMap: windowTexture(), emissiveIntensity: 1 }), blocks, { windows: true }).material;
  const post = mergeGeometries([new THREE.CylinderGeometry(0.08, 0.12, 7, 8).translate(0, 3.5, 0), new THREE.BoxGeometry(1.6, 0.08, 0.08).translate(-0.8, 7, 0)]), posts = [], glows = [];
  for (const side of [-1, 1]) for (let z = side > 0 ? 12 : 0; z < LEN; z += 24) { posts.push([side * 6.6, z, { ry: side > 0 ? 0 : Math.PI }]); glows.push([side * 5.1, z, { y: 6.92 }]); }
  scatter.field(city, post, new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.6, roughness: 0.4 }), posts, { clear: 6.5 });
  scatter.field(city, new THREE.BoxGeometry(0.5, 0.1, 0.25).translate(-1.5, 6.92, 0), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), posts, { clear: 6.5 });
  const glowMat = scatter.field(city, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radial("rgba(255,214,150,1)", "rgba(255,214,150,0)"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }), glows, { glow: 4 }).material;

  car = buildGarage(scene, (o) => renderer.compileAsync(o, camera, scene).catch(() => {}));
  const cast = buildCast(scene), country = buildCountry(scatter, land, LEN, small), inside = createInside({ scene, renderer, world, bend, country, reduced });
  const GROUND = { out: [new THREE.Color(0x34373e), new THREE.Color(0x8a867f)], in: [new THREE.Color(0x7f9f4c), new THREE.Color(0xa8936f)] };
  let wasIn = false;
  function setting(inn) { // city street outside, village highway inside
    wasIn = inn; skyReal.value = inn ? 1 : 0; ground.color.copy(GROUND[inn ? "in" : "out"][0]); kerb.material.color.copy(GROUND[inn ? "in" : "out"][1]); kerb2.material.color.copy(kerb.material.color); kerb.position.y = kerb2.position.y = inn ? 0.015 : 0.05;
    city.visible = !inn; land.visible = inn;
    if (!inn) sun.position.set(-30, 18, -60); else { cast.hide(); travel = 0; } if (!inn) renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); camera.near = inn ? 0.03 : 0.1; camera.clearViewOffset(); resize(); first = true;
  }
  insideApi = { state: inside, car, async open(id) { const v = await (choose(id) || car.ready); if (!v?.cabin) return false; inside.on ? inside.swapCar(v) : inside.enter(v); return true; }, close() { inside.exit(); } };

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
    camera.aspect = w / h; camera.fov = inside.on ? inside.fov(w / h) : w / h < 0.8 ? 55 : 42;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", () => { resize(); measure(); });
  resize();

  function frame(now) {
    const dt0 = (now - last) / 1000, dt = Math.min(0.05, dt0); last = now;
    const inn = inside.on; if (inn !== wasIn) setting(inn);
    p = scrollProgress();
    const i = Math.min(STAGES.length - 2, Math.floor(p)), f = THREE.MathUtils.smootherstep(p - i, 0, 1);
    const a = inn ? inside.look() : STAGES[i], b = inn ? a : STAGES[i + 1];
    if (!inn) setChapter(Math.min(sections.length - 1, Math.floor(p + 0.02)));
    T.top.set(a.top).lerp(tmp.set(b.top), f); T.bot.set(a.bot).lerp(tmp.set(b.bot), f); T.sun.set(a.sun).lerp(tmp.set(b.sun), f);
    const sa = sph[i], sb = sph[i + 1];
    const tAz = angLerp(sa.az, sb.az, f), tR = L0(sa.r, sb.r, f) + Math.sin(f * Math.PI) * 2.5, tY = L0(sa.y, sb.y, f);
    if (!inn) T.look.fromArray(a.look).lerp(v.fromArray(b.look), f);
    const L = THREE.MathUtils.lerp, k = first ? 1 : 1 - Math.exp(-dt * 3), first0 = first;
    first = false;
    S.top.lerp(T.top, k); S.bot.lerp(T.bot, k); S.sun.lerp(T.sun, k);
    S.sunI = L(S.sunI, L(a.sunI, b.sunI, f), k); S.hemi = L(S.hemi, L(a.hemi, b.hemi, f), k);
    S.night = L(S.night, L(a.night, b.night, f), k); S.speed = inn ? inside.drive(dt) : L(S.speed, L(a.speed, b.speed, f) * (reduced ? 0.3 : 1), k * 0.6);
    S.az = angLerp(S.az, tAz, first0 ? 1 : k); S.r = L(S.r, tR, first0 ? 1 : k); S.cy = L(S.cy, tY, first0 ? 1 : k); S.look.lerp(T.look, k);

    skyU.top.value.copy(S.top); skyU.bot.value.copy(S.bot); scene.fog.color.copy(S.bot);
    sun.color.copy(S.sun); sun.intensity = S.sunI; hemi.intensity = S.hemi; hemi.color.copy(S.top).lerp(tmp.set(0xffffff), 0.6);
    cityMat.emissiveIntensity = 0.15 + S.night * 1.1;
    glowMat.opacity = 0.15 + S.night * 0.85;
    renderer.toneMappingExposure = 0.9 + (1 - S.night) * 0.2;

    travel += S.speed * dt; tar.map.offset.y = (travel * 164 / 900) % 1;
    scatter.move(travel % 960, reduced ? 0 : now / 1000);
    car.update(now / 1000, dt, S.speed, S.night, p, inn);
    if (inn) {
      inside.frame(dt, now / 1000, camera, S, sun); inside.mirrors(car.root); inside.pace(dt0); renderer.render(scene, camera); onInside(inside); requestAnimationFrame(frame); return;
    }
    cast.update(now / 1000, dt, p, camera); if (p > 2.6 && p < 4.4) car.warm(DELIVERIES[day].car || DELIVERIES[day].id);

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
  wire(async () => { await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 6000))]).catch(() => {}); last = performance.now(); requestAnimationFrame((n) => { frame(n); canvas.classList.add("lit"); }); });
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
    hide() { grow = 0; me.group.visible = gift.visible = props.balloons.visible = bits.visible = props.small.visible = false; scenes.forEach((c) => (c.group.visible = false)); },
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
      if (gifting && shown !== day) { shown = day; props.tint(x.balloons); props.key.visible = x.prop === "key"; props.fob.visible = x.prop === "fob"; props.bag.visible = x.prop === "bag"; car.show(x.car || x.id, x.paint); }
      if (!gifting && shown >= 0) { shown = -1; car.show(chosen.id, chosen.color); }
      scenes.forEach((c, i) => (c.group.visible = gifting && i === day && grow > 0.02));
      gift.visible = gifting && grow > 0.3; props.balloons.visible = gifting; props.balloons.position.z = (car.now?.front ?? -2.32) - 0.24; props.balloons.scale.setScalar(Math.max(0.001, grow)); props.balloons.rotation.z = Math.sin(t * 1.3) * 0.05;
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

/* ---------- the garage: every model is sculpted when first asked for, then kept ---------- */
function buildGarage(scene, ready) {
  const root = new THREE.Group(), made = new Map(), MAX_KEPT = innerWidth < 700 ? 3 : 6; scene.add(root);
  const beamMat = new THREE.MeshBasicMaterial({ map: radial("rgba(255,240,210,.55)", "rgba(255,240,210,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(6, 16), beamMat); beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.03, -9.5); root.add(beam);
  const red = new THREE.MeshStandardMaterial({ color: 0xd7263d, roughness: 0.5, side: THREE.DoubleSide }), bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.2, 0.065, 64, 10, 2, 3), red);
  const target = new THREE.Color(chosen.color); let now = null, wantId = "", pop = 1; const waiting = new Map();
  const later = (f) => requestAnimationFrame(() => setTimeout(f, 0));

  function ribbon(v) { // a red ribbon laid along the real roof and bonnet of this model
    const g = new THREE.Group(), lay = (n, f) => { const p = [], x = []; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const q = f(i / n, s); p.push(q.x, q.y, q.z); } for (let i = 0; i < n; i++) x.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); o.setIndex(x); o.computeVertexNormals(); g.add(new THREE.Mesh(o, red)); };
    lay(24, (u, s) => v.K.roofAt(s * 0.13, 0.02 + u * 0.96, 0.014)); lay(24, (u, s) => v.K.roofAt((u * 2 - 1) * 0.96, 0.3 + s * 0.045, 0.012)); lay(20, (u, s) => { const p = v.K.hood(s * 0.1, 0.05 + u * 0.92); p.y += 0.012; return p; });
    v.ribbon = g; v.bodyG.add(g);
  }
  function make(id) { // body first, inside one step later, so nothing freezes
    if (made.has(id)) return Promise.resolve(made.get(id)); if (waiting.has(id)) return waiting.get(id);
    const job = loadReal(id).then((real) => new Promise((ok) => later(() => { const v = buildVehicle(id, target.getStyle(), real); ribbon(v); ready(v.group).then(() => { made.set(id, v); waiting.delete(id); ok(v); }); }))); waiting.set(id, job); return job;
  }
  function trim() { for (const [id, v] of made) { if (made.size <= MAX_KEPT) return; if (v === now || id === wantId) continue; v.group.removeFromParent(); v.group.traverse((o) => { o.geometry?.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); made.delete(id); } }
  const G = {
    root, get now() { return now; },
    async show(id, hex) {
      target.set(hex); if (id === wantId) return G.ready; wantId = id;
      return (G.ready = make(id).then((v) => { if (wantId !== id) return v; if (now) now.group.removeFromParent(); else pop = 0.999; if (now) pop = 0; v.paint.color.copy(target); now = v; made.delete(id); made.set(id, v); root.add(v.group); trim(); return new Promise((ok) => later(() => { if (v.cabin) return ok(v); v.furnish(); v.cabin.group.visible = false; ready(v.cabin.group).then(() => { ok(v); }); })); }));
    },
    warm(id) { if (!made.has(id) && !waiting.has(id) && made.size < MAX_KEPT) make(id); },
    update(t, dt, speed, night, p, inside) {
      beamMat.opacity = inside ? 0 : night * 0.9; MAT.head.emissiveIntensity = 0.5 + night * 2.4; MAT.drl.emissiveIntensity = 1.2 + night * 1.6; MAT.tail.emissiveIntensity = 0.45 + night * 0.9;
      if (!now) return; const paint = now.paint, k = 1 - Math.exp(-dt * 5); paint.color.lerp(target, k); const dark = target.r + target.g + target.b < 0.08; paint.metalness = dark ? 0.1 : 0.35;
      beam.position.z = now.front - 7.2; pop = Math.min(1, pop + dt * 2.6); const e = 1 - (1 - pop) ** 3; now.group.scale.setScalar(inside ? 1 : 0.94 + 0.06 * e);
      const r = inside ? 0 : THREE.MathUtils.clamp(1 - Math.abs(p - 4) * 1.6, 0, 1); now.ribbon.visible = r > 0.02; bow.visible = r > 0.02; if (bow.parent !== now.ribbon) now.ribbon.add(bow); if (r > 0.02) { bow.position.copy(now.K.roofAt(0, 0.3, 0.2)); bow.scale.setScalar(r * 0.75); bow.rotation.y = t * 0.6; }
      if (inside) return;
      for (const w of now.wheels) { w.w.rotation.x -= w.sx * speed * dt / now.spec.tyre; if (w.front) w.st.rotation.y = w.base; }
      now.bodyG.position.y = speed > 0.5 && !reduced ? Math.sin(t * 13) * 0.007 : 0; now.bodyG.rotation.z = Math.sin(t * 0.9) * 0.003 * Math.min(1, speed / 5);
    },
  };
  return G;
}

/* ---------- canvas textures ---------- */
function radial(inner, outer) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function tarTexture() { // fine grey speckle, so the road reads as moving
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#c9c9c9"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { const v = 130 + Math.random() * 125; g.fillStyle = `rgba(${v},${v},${v},.55)`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 1.6, 1 + Math.random() * 2.4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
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

/* ---------- sit inside: the buttons around the windscreen ---------- */
function insideUi() { // words that change with the language or the state
  const I = insideApi?.state, el = $("#inside"); $("#ins-model").innerHTML = ALL.map((m) => `<option value="${m.id}"${m.id === chosen.id ? " selected" : ""}>${esc(m.name)}</option>`).join("");
  if (!I) return; const run = I.engine, sky = { day: "insDay", evening: "insEve", night: "insNight" }[I.sky];
  $("#ins-start").textContent = t(run ? "insStop" : chosen.ev ? "insPower" : "insStart"); $("#ins-start").setAttribute("aria-pressed", run);
  $("#ins-sky").textContent = t(sky); $("#ins-rain").setAttribute("aria-pressed", I.wet); $("#ins-sound").setAttribute("aria-pressed", I.sound); $("#ins-sound").textContent = t(I.sound ? "insSoundOn" : "insSoundOff");
  $$("#ins-seats button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === I.seat)); el.classList.toggle("running", run);
}
let shownKmh = -1;
function onInside(I) { const k = Math.round(I.st.kmh); if (k !== shownKmh) { shownKmh = k; $("#ins-kmh").textContent = num(lang, k); } }

function insideWire() {
  const el = $("#inside"), I = insideApi?.state; let from = null, opening = false;
  if (!I) { $$("[data-sit], #sit-btn").forEach((b) => (b.hidden = true)); return; }
  const rest = [$("main"), $(".chrome"), $(".wa-float")];
  async function open(id, opener) {
    if (opening) return; opening = true; if (el.hidden) { from = opener; el.hidden = false; document.documentElement.classList.add("in-car"); rest.forEach((x) => (x.inert = true)); setMenu(false); history.pushState({ inside: 1 }, ""); $("#ins-exit").focus(); }
    el.classList.add("loading"); await new Promise((r) => setTimeout(r, 260)); const ok = await insideApi.open(id); opening = false;
    if (el.hidden) return ok && insideApi.close(); if (!ok) return close(); insideUi(); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("loading")));
  }
  function close(back = true) {
    if (el.hidden) return; el.hidden = true; insideApi.close(); document.documentElement.classList.remove("in-car"); rest.forEach((x) => (x.inert = false)); if (back && history.state?.inside) history.back(); from?.focus?.({ preventScroll: true }); measure();
  }
  addEventListener("popstate", () => close(false));
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-sit]"); if (b) open(b.dataset.sit || chosen.id, b); });
  $("#ins-model").addEventListener("change", (e) => open(e.target.value));
  $("#ins-exit").addEventListener("click", () => close());
  $("#ins-book").addEventListener("click", () => { close(false); if (history.state?.inside) history.replaceState(null, ""); $("#drive").scrollIntoView(); });
  $("#ins-start").addEventListener("click", () => { I.engine ? I.stop() : I.start(); insideUi(); });
  $("#ins-sky").addEventListener("click", () => { I.sky = { day: "evening", evening: "night", night: "day" }[I.sky]; insideUi(); });
  $("#ins-rain").addEventListener("click", () => { I.setWet(!I.wet); insideUi(); });
  $("#ins-sound").addEventListener("click", () => { I.setSound(!I.sound); insideUi(); });
  $("#ins-seats").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { I.setSeat(b.dataset.v); insideUi(); } });
  const hold = (b, set) => { const off = () => { b.classList.remove("down"); set(false); }; b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add("down"); set(true); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) b.addEventListener(n, off); b.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); b.classList.add("down"); set(true); } }); b.addEventListener("keyup", off); b.addEventListener("contextmenu", (e) => e.preventDefault()); };
  const gas = (v) => { if (v && !I.engine) { I.start(); insideUi(); } I.gas = v; }, brake = (v) => { I.brake = v; };
  hold($("#ins-gas"), gas); hold($("#ins-brake"), brake); hold($("#ins-horn"), (v) => I.setHorn(v));
  const pad = $("#ins-look"); let drag = null;
  pad.addEventListener("pointerdown", (e) => { drag = [e.clientX, e.clientY]; pad.setPointerCapture(e.pointerId); $("#ins-hint").classList.add("gone"); });
  pad.addEventListener("pointermove", (e) => { if (!drag) return; const k = 2.4 / Math.max(520, innerHeight); I.turn((e.clientX - drag[0]) * k, (e.clientY - drag[1]) * k); drag = [e.clientX, e.clientY]; });
  for (const n of ["pointerup", "pointercancel"]) pad.addEventListener(n, () => (drag = null)); pad.addEventListener("dblclick", () => I.setSeat(I.seat));
  const keyOf = (e) => ({ ArrowUp: gas, w: gas, W: gas, ArrowDown: brake, s: brake, S: brake, h: (v) => I.setHorn(v), H: (v) => I.setHorn(v) }[e.key]);
  addEventListener("keydown", (e) => {
    if (el.hidden) return; if (e.key === "Escape") return close(); if (e.target.closest?.("select")) return;
    if (e.key === "Tab") { const f = $$("button, select", el), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    if (e.key === "ArrowLeft") return I.turn(0.12, 0); if (e.key === "ArrowRight") return I.turn(-0.12, 0); const f = keyOf(e); if (f) { e.preventDefault(); if (!e.repeat) f(true); }
  });
  addEventListener("keyup", (e) => { if (!el.hidden) keyOf(e)?.(false); });
  addEventListener("blur", () => { I.gas = false; I.brake = false; if (I.horn) I.setHorn(false); });
  document.addEventListener("visibilitychange", () => { if (el.hidden) return; if (document.hidden) { I.stop(); I.setHorn(false); insideUi(); } });
  insideUi();
}
