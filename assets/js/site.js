/*!
 * Village of Code · © 2026 Diptanil Chakraborty · Aflame-d-Blue · MIT
 * No frameworks: plain modules, original artwork, data from /data/*.json
 */
import { VillageMusic } from "./music.js";
import { startFireflies } from "./fireflies.js";
import { PIP, PICK, getLang, applyLang } from "./i18n.js";
import { renderTable } from "./ptable.js";
import { startPipCoil } from "./pipcoil.js";

let PROJECTS = [];

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;


const QUIPS = [
  "I don't bite. I <code>import</code>.",
  "Indentation is my backbone 🐍",
  "<code>while alive: learn()</code>",
  "Missed call? Not on my watch.",
  "I store phone numbers as hashes. Privacy first.",
  "Tap a crop in the khet, there's a live bot inside!",
  "Pip is short for Python. Also, I pip install happiness.",
  "<code>from village import dreams</code>",
  "<code>while alive: live()</code>",
  "<code>pip install happiness</code>",
  "<code>if bug: squash(bug)</code>",
  "<code>for khet in gaon: grow(khet)</code>",
];

let SITE = {};

async function loadJSON(path) {
  if (window.__VILLAGE_DATA__?.[path]) return window.__VILLAGE_DATA__[path]; // inlined build (Claude Artifact demo)
  const r = await fetch(path, { cache: "no-cache" });
  if (!r.ok) throw new Error(path);
  return r.json();
}

/* a live app link (e.g. a Cloudflare Tunnel) that only works while its machine is on */
async function liveLink(from) {
  try {
    const { url } = await loadJSON(from);
    if (!url) return "";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    await fetch(url, { mode: "no-cors", cache: "no-store", signal: ctrl.signal });
    clearTimeout(timer);
    return url;
  } catch (e) { return ""; }
}

function codeUrl(path) {
  if (path && /^https?:\/\//.test(path)) return path;
  if (!path || !SITE.github_user || !SITE.repo) return "";
  const kind = /\.[a-z]+$/i.test(path) ? "blob" : "tree";
  return `https://github.com/${SITE.github_user}/${SITE.repo}/${kind}/main/${path}`;
}

/* ---------------- capabilities: a periodic table of skills ---------------- */
function renderCapabilities() {
  renderTable($("#skills"), { projects: PROJECTS || [], lang, onOpen: (id) => { const p = (PROJECTS || []).find((x) => x.id === id); if (p) openProject(p); } });
}

/* ---------------- fields ---------------- */
const STEM = `<svg class="stem" viewBox="0 0 84 84" aria-hidden="true"><g class="sw">
  <path class="stalk" d="M42 84C42 66 40 56 42 40"/>
  <path class="blade" d="M42 70C30 64 22 56 18 46C30 48 38 56 42 66Z"/>
  <path class="blade" d="M42 62C54 56 62 48 66 38C54 40 46 48 42 58Z"/>
  <path class="blade" d="M41 50C33 46 29 40 27 33C35 35 39 40 41 46Z"/></g></svg>`;

function renderField(projects) {
  const rows = [["1", "Aflame-d-Blue bots · for local businesses"], ["4", "Client harvests · built for real businesses"],
    ["2", "Tools & engines"], ["3", "Earlier harvests"]];
  const flies = Array.from({ length: 14 }, (_, i) =>
    `<i style="left:${(i * 37) % 96}%;top:${(i * 53) % 90}%;animation-delay:${-i * 0.7}s"></i>`).join("");
  $("#field").innerHTML = `<div class="fireflies">${flies}</div>` + rows.map(([row, label]) => `
    <div class="row"><h3>${label}</h3>${projects.filter((p) => String(p.row) === row).map((p, i) => `
      <button class="plant reveal" style="--d:${i * 0.07}s" type="button" data-id="${esc(p.id)}" aria-label="${esc(p.title)}">
        ${STEM}<span class="fruit" aria-hidden="true">${p.emoji}</span>
        ${p.flow ? '<span class="live">LIVE BOT</span>' : ""}
        <span class="name">${esc(p.title)}</span><span class="crop">${esc(p.crop)}</span>
      </button>`).join("")}</div>`).join("");
  $("#field").addEventListener("click", (e) => {
    const b = e.target.closest(".plant");
    if (b) openProject(projects.find((p) => p.id === b.dataset.id));
  });
}

/* ---------------- project sheet ---------------- */
const sheet = $("#sheet");
async function openProject(p) {
  const code = codeUrl(p.code);
  const body = $(".sheet-body", sheet);
  body.innerHTML = `
    <div class="media">
      ${p.reel ? `<video controls playsinline preload="none" poster="assets/reels/${p.reel}.jpg" src="assets/reels/${p.reel}.mp4"></video>` : ""}
      ${p.flow ? `<div><button class="btn primary try" type="button">💬 Talk to the live bot</button>
        <p class="note-box">Runs in your browser. Tap options, switch to the <b>Owner</b> tab, and press <b>⏩</b> to jump ahead in time and see the reminders.</p></div>` : ""}
      ${p.shot ? `<img class="shot-img" src="${esc(p.shot)}" alt="${esc(p.title)} screenshot" loading="lazy">` : ""}
      ${!p.reel && !p.flow && !p.shot ? `<div class="fruit-big" aria-hidden="true" style="font-size:5rem;text-align:center">${p.emoji}</div>` : ""}
    </div>
    <div>
      <p class="tag">${esc(p.crop)}${p.year ? " · " + esc(p.year) : ""}</p>
      <h2 id="sheet-title">${p.emoji} ${esc(p.title)}</h2>
      <p><b>${esc(p.short)}</b></p>
      <p class="problem"><b>Problem:</b> ${esc(p.problem)}</p>
      <p><b>What I built</b></p>
      <ol>${p.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
      <div class="chips">${p.tech.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
      <div class="cta" style="margin-top:18px">
        ${p.live_from ? '<a class="btn primary live-btn" hidden target="_blank" rel="noopener">Open live app ↗</a>' : ""}
        ${code ? `<a class="btn ghost" href="${esc(code)}" target="_blank" rel="noopener">View code on GitHub ↗</a>` : ""}
        <a class="btn ghost" href="#dak" data-close>Want one like this? →</a>
      </div>
    </div>`;
  const media = $(".media", body);
  $(".try", body)?.addEventListener("click", async (ev) => {
    ev.currentTarget.parentElement.remove();
    $("video", media)?.remove();
    const host = document.createElement("div");
    host.className = "demo-host";
    media.prepend(host);
    const flowPath = `automations/flows/${p.flow}.json`;
    const inlined = window.__VILLAGE_DATA__?.[flowPath];
    const mount = window.__mountChat || (await import("../../automations/web/widget.js")).mountChat;
    await mount(host, inlined ? { flow: inlined, brandUrl: location.origin + location.pathname }
      : { flowUrl: flowPath, brandUrl: location.origin + location.pathname });
  });
  $("[data-close]", body)?.addEventListener("click", () => sheet.close());
  if (p.live_from) liveLink(p.live_from).then((url) => { const b = $(".live-btn", body); if (url && b) { b.href = url; b.hidden = false; } });
  sheet.showModal();
  history.replaceState(null, "", `#crop-${p.id}`);
}
$(".close", sheet).addEventListener("click", () => sheet.close());
sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });
sheet.addEventListener("close", () => {
  $$("video", sheet).forEach((v) => v.pause());
  if (location.hash.startsWith("#crop-")) history.replaceState(null, "", "#khet");
});

/* ---------------- haat ---------------- */
function renderStalls(sites) {
  const stalls = sites.map((s, i) => `
    <article class="stall reveal" style="--d:${i * 0.08}s"><div class="awning"></div>
      ${s.shot ? (s.url
        ? `<a class="shot" href="${esc(s.url)}" target="_blank" rel="noopener" style="background-image:url('${esc(s.shot)}')" aria-label="Open ${esc(s.title)}"></a>`
        : `<div class="shot" style="background-image:url('${esc(s.shot)}')" role="img" aria-label="${esc(s.title)} screenshot"></div>`) : ""}
      <div class="in">${s.shot ? "" : `<span class="em" aria-hidden="true">${s.emoji}</span>`}
        <h3>${esc(s.title)}</h3>${s.live_from
          ? `<span class="live-dot checking" data-live-from="${esc(s.live_from)}">CHECKING…</span>`
          : s.url ? '<span class="live-dot">LIVE</span>' : `<span class="live-dot soon">${esc(s.badge || "LIVE LINK SOON")}</span>`}${s.domain ? `<p class="domain">${esc(s.domain)}</p>` : ""}<p>${esc(s.note)}</p>
        <div class="chips">${(s.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
        <div class="cta visit">${s.live_from
          ? `<a class="btn primary live-btn" hidden target="_blank" rel="noopener">Open live app ↗</a>
             <a class="btn ghost" href="${esc(s.code)}" target="_blank" rel="noopener">Code on GitHub ↗</a>`
          : s.url ? `<a class="btn ghost" href="${esc(s.url)}" ${s.url.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>Visit ${s.url.startsWith("http") ? "↗" : "🏡"}</a>` : ""}</div>
      </div></article>`).join("");
  $("#stalls").innerHTML = stalls + `
    <article class="stall empty reveal"><div class="awning"></div><div class="in"><span class="em" aria-hidden="true">🔨</span>
      <h3>New stalls opening soon</h3><p>More client websites are on their way to this haat.</p></div></article>`;
  $$("[data-live-from]").forEach(async (dot) => {
    const url = await liveLink(dot.dataset.liveFrom);
    const stall = dot.closest(".stall"), btn = $(".live-btn", stall), shot = $(".shot", stall);
    dot.classList.remove("checking");
    if (url) {
      dot.textContent = "LIVE";
      btn.href = url; btn.hidden = false;
      if (shot) shot.href = url;
    } else {
      dot.textContent = "OFFLINE RIGHT NOW · code on GitHub";
      dot.classList.add("off");
    }
  });
}

/* ---------------- pathsala ---------------- */
function renderPathsala(s) {
  $("#pathsala-about").textContent = s.about;
  $("#staff").innerHTML = (s.staff || []).map((p) => `
    <div class="principal"><span class="desk" aria-hidden="true">${p.emoji}</span>
      <div>${p.badge ? `<span class="badge-pill">🎖️ ${esc(p.badge)}</span>` : ""}<b>${esc(p.name)}</b>
        <small>${esc(p.role)}</small>${p.note ? `<em>${esc(p.note)}</em>` : ""}</div></div>`).join("");
  $("#rooms").innerHTML = s.rooms.map((r, i) => {
    const inner = `<span class="door" aria-hidden="true">${r.emoji}</span><b>${esc(r.subject)} room</b><small lang="bn">${esc(r.bn)}</small>`;
    return r.playlist
      ? `<a class="room reveal" style="--d:${i * 0.1}s" href="${esc(r.playlist)}" target="_blank" rel="noopener">${inner}<span class="soon">▶ playlist</span></a>`
      : `<div class="room reveal" style="--d:${i * 0.1}s">${inner}<span class="soon">opening soon</span></div>`;
  }).join("");
  const links = [];
  if (s.site) links.push(`<a class="btn primary" href="${esc(s.site)}" target="_blank" rel="noopener">🏫 Visit Mastermosai er Pathshala</a>`);
  if (s.channel) links.push(`<a class="btn ghost" href="${esc(s.channel)}" target="_blank" rel="noopener">▶ YouTube channel</a>`);
  if (s.code) links.push(`<a class="btn ghost" href="${esc(s.code)}" target="_blank" rel="noopener">🧑‍🏫 Mastermosai AI · code ↗</a>`);
  $("#school-links").innerHTML = links.join("");
}

/* ---------------- contact ---------------- */
const gmailLink = () => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SITE.email)}&su=${encodeURIComponent("Hello Diptanil (from your village)")}`;

function renderContact() {
  const links = [];
  if (SITE.email) {
    const gmail = gmailLink();
    const box = $(".box-art a.post-link"); if (box) box.href = gmail;
    links.push(`<a class="btn primary" href="${gmail}" target="_blank" rel="noopener">✉️ Gmail me</a>`,
      `<a class="btn ghost" href="mailto:${esc(SITE.email)}">📮 ${esc(SITE.email)}</a>`);
  }
  if (SITE.whatsapp) links.push(`<a class="btn primary" href="https://wa.me/${esc(SITE.whatsapp)}" target="_blank" rel="noopener">💬 WhatsApp</a>`);
  if (SITE.linkedin) links.push(`<a class="btn ghost" href="${esc(SITE.linkedin)}" target="_blank" rel="noopener">in · LinkedIn</a>`);
  if (SITE.github_user) links.push(`<a class="btn ghost" href="https://github.com/${esc(SITE.github_user)}" target="_blank" rel="noopener">⌥ GitHub</a>`);
  if (SITE.instagram) links.push(`<a class="btn ghost" href="https://instagram.com/${esc(SITE.instagram)}" target="_blank" rel="noopener">📸 Instagram</a>`);
  links.push('<a class="btn ghost" href="cv.html">📄 My CV</a>', '<a class="btn ghost" href="assets/cv/Diptanil-Chakraborty-CV.pdf" download>⬇ CV (PDF)</a>');
  $("#contact").innerHTML = links.join("");
}

/* ---------------- theme ---------------- */
$(".theme").addEventListener("click", () => {
  const root = document.documentElement;
  const night = root.dataset.theme === "night" || (!root.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
  root.dataset.theme = night ? "day" : "night";
  try { localStorage.setItem("village-theme", root.dataset.theme); } catch (e) { /* private mode */ }
});

/* ---------------- Pip ---------------- */
let q = 0;
$$(".snake").forEach((s) => s.addEventListener("click", () => {
  q = (q + 1) % QUIPS.length;
  $$(".snake .bubble").forEach((b) => { b.innerHTML = QUIPS[q]; });
  s.animate([{ transform: s.classList.contains("big") ? "translateX(-50%) rotate(-3deg)" : "rotate(-4deg)" },
    { transform: s.classList.contains("big") ? "translateX(-50%) rotate(3deg)" : "rotate(4deg)" },
    { transform: s.classList.contains("big") ? "translateX(-50%)" : "none" }], { duration: 400 });
}));

/* ---------------- scroll: reveal, nav, tour guide, parallax ---------------- */
function watch() {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  $$("h2, .sub, .stop .copy, .stone, .plant, .mile, .stall, .house, .pond-wrap, .school, .room").forEach((el) => {
    if (!el.classList.contains("house")) el.classList.add("reveal");
    io.observe(el);
  });
  const stops = ["ghar", "pond", "khet", "pathsala", "rasta", "haat", "dak"];
  const navIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    $$(".nav nav a").forEach((a) => a.classList.toggle("on", a.dataset.stop === e.target.id));
    const idx = stops.indexOf(e.target.id) + 1;
    $$(".tour-stop").forEach((t, i) => t.classList.toggle("on", i <= idx));
  }), { rootMargin: "-45% 0px -50% 0px" });
  stops.forEach((id) => navIO.observe(document.getElementById(id)));
}

const guide = $(".tour-guide"), tour = $(".tour");
const layers = [[".hill-far", 0.08], [".hill-mid", 0.16], [".palm", 0.22], [".tree", 0.2], [".hill-near", 0.3], [".cloud", -0.05]]
  .map(([s, k]) => [$$(s), k]);
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    guide.style.left = `calc(16px + (100% - 32px) * ${p.toFixed(4)})`;
    tour.classList.toggle("hide", scrollY < innerHeight * 0.35);
    if (!reduced && scrollY < innerHeight * 1.2) {
      for (const [els, k] of layers) for (const el of els) el.style.translate = `0 ${(scrollY * k).toFixed(1)}px`;
    }
    ticking = false;
  });
}
addEventListener("scroll", onScroll, { passive: true });

/* ---------------- background music ---------------- */
const music = new VillageMusic();
window.__villageMusic = music; // handy for debugging in the console
const musicBtn = $(".music");
const isNight = () => {
  const t = document.documentElement.dataset.theme;
  return t === "night" || t === "dark" || (!t && matchMedia("(prefers-color-scheme: dark)").matches);
};
function musicPref() { try { return localStorage.getItem("village-music"); } catch (e) { return null; } }
function saveMusicPref(v) { try { localStorage.setItem("village-music", v); } catch (e) { /* private mode */ } }
function showMusic() {
  musicBtn.setAttribute("aria-pressed", String(music.on));
  musicBtn.title = music.on ? "Mute village music" : "Play village music";
}
function startMusic() { music.setNight(isNight()); if (music.start()) showMusic(); }
musicBtn.addEventListener("click", () => {
  if (music.on) { music.stop(); saveMusicPref("off"); } else { startMusic(); saveMusicPref("on"); }
  showMusic();
});
const jonaki = reduced ? null : startFireflies({ isNight });
new MutationObserver(() => jonaki?.setNight(isNight())).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
new MutationObserver(() => music.setNight(isNight())).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
document.addEventListener("visibilitychange", () => (document.hidden ? music.pause() : music.resume()));

/* ---------------- language: English · বাংলা · Benglish · Hinglish ---------------- */
let lang = applyLang(getLang());
const langSel = $("#lang");
if (langSel) {
  const full = { en: "English", bng: "বাংলা", bn: "Benglish", hi: "Hinglish" }, short = { en: "EN", bng: "বাং", bn: "BN", hi: "HI" };
  const fitLang = () => [...langSel.options].forEach((o) => { o.textContent = (innerWidth < 640 ? short : full)[o.value]; });
  fitLang(); addEventListener("resize", fitLang);
  langSel.value = lang;
  // a hint at the picker until the visitor has changed the language once
  const hintBox = langSel.closest(".lang"), hint = $(".lang-hint");
  let seen = false; try { seen = localStorage.getItem("village-lang-seen") === "1"; } catch (e) { /* private mode */ }
  const hideHint = (remember) => {
    hintBox?.classList.remove("hinting"); hint?.classList.add("out"); setTimeout(() => { if (hint) hint.hidden = true; }, 400);
    if (remember) try { localStorage.setItem("village-lang-seen", "1"); } catch (e) { /* private mode */ }
  };
  const showHint = () => {
    if (seen || !hint) return;
    hint.hidden = false; hintBox.classList.add("hinting");
    setTimeout(() => hideHint(false), 9000);
  };
  hint?.addEventListener("click", () => { hideHint(true); langSel.focus(); try { langSel.showPicker(); } catch (e) { /* not supported */ } });
  if (document.documentElement.classList.contains("intro-on")) addEventListener("village:enter", () => setTimeout(showHint, 2600), { once: true });
  else setTimeout(showHint, 1500);
  langSel.addEventListener("change", () => { hideHint(true); lang = applyLang(langSel.value); village?.resay(); renderCapabilities(); });
}

/* ---------------- 3D village (Three.js) · falls back to the 2D village ---------------- */
let village = null;
function want3D() {
  if (reduced || /[?&]2d(&|$)/.test(location.search)) return false;
  if ((navigator.deviceMemory || 8) < 3 || (navigator.hardwareConcurrency || 8) < 4) return false;
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
}
async function start3D() {
  if (!want3D()) return;
  try {
    const { startVillage } = await import("./village3d.js");
    if (document.fonts?.ready) await document.fonts.ready;     // canvas labels need the web fonts
    const bubble = $("#pip");
    document.documentElement.classList.add("three-on");
    village = startVillage({ canvas: $("#world"), bubble, night: isNight(), reduced, lines: () => PIP[lang] || null });
    bubble.hidden = false;
    const min = $(".pip-min", bubble);
    min.addEventListener("click", (e) => {
      e.stopPropagation();
      if (bubble.classList.contains("auto-min")) { bubble.classList.remove("auto-min"); return; }
      const m = bubble.classList.toggle("min");
      min.textContent = m ? "+" : "–"; min.setAttribute("aria-label", m ? "Show Pip's messages" : "Hide Pip's messages");
    });
    const pokePip = () => {                     // tap Pip (bubble face or the 3D snake): he hops and speaks code
      bubble.classList.remove("auto-min");
      const line = village.poke();
      $(".pip-text", bubble).innerHTML = `<code>${esc(line)}</code>`;
    };
    $(".pip-face", bubble).addEventListener("click", pokePip);
    new MutationObserver(() => village.setNight(isNight())).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    addEventListener("village:enter", (e) => village.enter(e.detail?.swoop !== false));
    if (PROJECTS.length) village.setCrops(PROJECTS);
    // tap a sapling in the 3D field to open that project
    const crop3D = (e) => {
      if (e.target.closest(".stop, .hero, header, .pip-guide, dialog, footer, a, button, input, select, .tour")) return null;
      return village.pickAt(e.clientX, e.clientY);
    };
    const onPip = (e) => !e.target.closest(".stop, .hero, header, .pip-guide, dialog, footer, a, button, input, select, .tour") && village.pickPip(e.clientX, e.clientY);
    const onMail = (e) => SITE.email && !e.target.closest(".stop, .hero, header, .pip-guide, dialog, footer, a, button, input, select, .tour") && village.pickMail(e.clientX, e.clientY);
    addEventListener("click", (e) => {
      if (onPip(e)) { pokePip(); return; }
      if (onMail(e)) { window.open(gmailLink(), "_blank", "noopener"); return; }   // post box: write to me in Gmail
      const id = crop3D(e); const p = id && PROJECTS.find((x) => x.id === id); if (p) openProject(p);
    });
    let hoverT = 0;
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || performance.now() - hoverT < 80) return; hoverT = performance.now();
      document.body.style.cursor = crop3D(e) || onPip(e) || onMail(e) ? "pointer" : "";
    }, { passive: true });
  } catch (err) {
    document.documentElement.classList.remove("three-on");
    console.warn("3D village unavailable, showing the 2D village", err);
  }
}

/* ---------------- khet chooser: Pip helps a visitor find their crop ---------------- */
function chooser() {
  const box = $("#chooser"), say = $("#chooser-say");
  if (!box || box.dataset.ready) return; box.dataset.ready = "1";
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]"); if (!b) return;
    const p = PROJECTS.find((x) => x.id === b.dataset.pick); if (!p) return;
    $$("[data-pick]", box).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    say.hidden = false; say.textContent = (PICK[lang] || PICK.en)(p);
    $$(".plant.picked").forEach((x) => x.classList.toggle("picked", false));
    const plant = $(`.plant[data-id="${CSS.escape(p.id)}"]`);
    if (plant) {
      plant.classList.add("picked");
      if (!village) plant.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    }
    village?.highlight(p.id);
  });
}

/* ---------------- intro: tap the flame ---------------- */
function intro() {
  const root = document.documentElement, box = $("#intro");
  if (!root.classList.contains("intro-on") || !box) { box?.remove(); $("#reveal")?.remove(); return; }
  const btn = $(".flame-btn", box);
  btn.focus({ preventScroll: true });
  let done = false;
  const enter = () => {
    if (done) return; done = true;
    if (musicPref() !== "off") startMusic();   // the tap is the user gesture browsers need for sound
    const sparks = $(".sparks", box);
    sparks.innerHTML = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2 + Math.random() * 0.3, d = 90 + Math.random() * 170;
      return `<i class="${i % 3 ? "" : "o"}" style="--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d - 40).toFixed(0)}px;animation-delay:${(Math.random() * 0.12).toFixed(2)}s"></i>`;
    }).join("");
    box.classList.add("lit");
    reveal(root);                                // photo: DEVELOPER → CREATOR → the village
    setTimeout(() => box.remove(), reduced ? 450 : 1650);
  };
  btn.addEventListener("click", enter);
  box.addEventListener("pointerup", enter);   // tapping anywhere on the intro also lights the flame
  box.addEventListener("keydown", (e) => { if (["Enter", " ", "Escape"].includes(e.key)) { e.preventDefault(); enter(); } });
}

const PIP_INTRO = "Namaste! 🙏 I'm Pip, Diptanil's Python. Like Vasuki round Mahadev's neck, I live round his. Today I'm your guide to his village. Tap, and follow me!";

/* Pip speaks from the CREATOR frame, typing like his village bubble */
function pipIntro(rv, coil) {
  const box = $(".rv-say", rv), p = box && $("p", box);
  if (!p) return () => {};
  const text = (PIP[lang] && PIP[lang].intro) || PIP_INTRO;
  let k = 0, timer = 0;
  box.classList.add("on"); coil?.speak(true);
  if (reduced) { p.textContent = text; coil?.speak(false); return () => {}; }
  const chars = Array.from(text);                    // whole characters, so emoji never show half-typed
  timer = setInterval(() => {
    p.textContent = chars.slice(0, ++k).join("");
    if (k >= chars.length) { clearInterval(timer); setTimeout(() => coil?.speak(false), 600); }
  }, 24);
  return () => clearInterval(timer);
}

/* a soft "sssss": filtered noise with a little flutter */
function hiss() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = music.ctx || (hiss.ctx ||= new AC()); if (ctx.state === "suspended") ctx.resume();
    const t = ctx.currentTime, len = Math.floor(ctx.sampleRate * 1.3), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3200;
    const bp = ctx.createBiquadFilter(); bp.type = "peaking"; bp.frequency.value = 6500; bp.gain.value = 6;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.12); g.gain.setValueAtTime(0.16, t + 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 9; lg.gain.value = 0.04; lfo.connect(lg).connect(g.gain);
    src.connect(hp).connect(bp).connect(g).connect(ctx.destination);
    src.start(t); lfo.start(t); src.stop(t + 1.3); lfo.stop(t + 1.3);
  } catch (e) { /* no sound, no problem */ }
}

/* Pip on my neck: the 3D one (pipneck.js), built quietly while my first photo shows; without WebGL, the flat one (pipcoil.js) */
function pipOnNeck() {
  let live = null, talking = false, gone = false, begin;
  const go = new Promise((ok) => { begin = ok; });
  (async () => {
    try { live = await (await import("./pipneck.js")).startPipNeck($(".rv-fig.f2"), reduced, go); }
    catch (e) {
      $(".rv-fig.f2")?.classList.remove("has-pip3d"); document.querySelectorAll(".pip3d,.pip3d-front").forEach((n) => n.remove());
      await go; if (!gone) live = startPipCoil($(".rv-pip"), reduced);
    }
    if (gone) live?.stop(); else if (talking) live?.speak(true);
  })();
  return { begin, stop() { gone = true; begin(); live?.stop(); }, speak(on) { talking = on; live?.speak(on); }, handoff() { return live?.handoff?.() || null; } };
}

/* ---------------- reveal: my photo, two words, then the village ---------------- */
function reveal(root) {
  const rv = $("#reveal");
  let stage = 0, lastAt = 0, coil = null, stopIntro = () => {};
  const leave = () => {
    if (stage === 3) return;
    const fromPip = stage === 2; stage = 3; stopIntro();
    if (rv && fromPip && !reduced && travel()) return;
    if (rv && fromPip && !reduced) {                 // Pip slides down off my neck, then a flash
      rv.classList.add("pip-down");
      setTimeout(() => rv.classList.add("flash"), 520);
      setTimeout(open, 760);
    } else open();
  };
  // the whole way in one go: the room fades into the village, and Pip goes from my neck to the gate before your eyes
  const travel = () => {
    if (!village?.travel) return false;
    if (!village.ready) { rv.classList.add("wait"); village.whenReady.then(() => { rv.classList.remove("wait"); if (rv.isConnected && !travel()) { stage = 2; coil?.handoff(); open(); } }); return true; }      // a slow phone: he stays on my neck until the village is there
    const st = coil?.handoff(); if (!st) return false;
    root.classList.add("traveling"); rv.classList.add("travel");
    const skip = (e) => { if (e.type !== "keydown" || ["Enter", " ", "Escape", "ArrowDown"].includes(e.key)) { e.preventDefault?.(); village.skip(); } };
    const listen = (f) => ["pointerup", "keydown"].forEach((n) => f(n, skip));
    const ok = village.travel(st, () => { rv.classList.add("melt"); setTimeout(() => { coil.stop(); rv.remove(); listen(addEventListener); }, 520); }, () => {
      listen(removeEventListener); root.classList.remove("traveling"); root.classList.add("arrived"); setTimeout(() => root.classList.remove("arrived"), 1200); open(false);
    });
    if (!ok) { root.classList.remove("traveling"); rv.classList.remove("travel"); }
    return ok;
  };
  const open = (swoop = true) => {
    dispatchEvent(new CustomEvent("village:enter", { detail: { swoop } }));   // the 3D camera swoops in; Pip is waiting at the gate
    root.classList.remove("intro-on"); onScroll();
    if (rv?.isConnected) { rv.classList.add("leave"); setTimeout(() => { coil?.stop(); rv.remove(); }, 650); }   // the photo fades, the gate says স্বাগতম
    const guide = $("#scroll-guide");               // then a 1.5 s "scroll this way" hint
    if (!guide) return;
    setTimeout(() => {
      guide.hidden = false; requestAnimationFrame(() => guide.classList.add("show"));
      setTimeout(() => { guide.classList.remove("show"); setTimeout(() => guide.remove(), 400); }, 1500);
    }, 450);
  };
  if (!rv) return leave();
  const go = (n) => {
    stage = n; lastAt = performance.now(); rv.classList.toggle("s1", n === 1); rv.classList.toggle("s2", n === 2);
    if (n === 2 && musicPref() !== "off") setTimeout(hiss, 750);   // Pip arrives with a hiss
    if (n === 1) coil = pipOnNeck();
    if (n === 2) {
      coil.begin();   // Pip slithers round my neck, and keeps moving
      setTimeout(() => { if (stage === 2) stopIntro = pipIntro(rv, coil); }, reduced ? 200 : 700);   // talks while he wraps round
    }
  };
  const next = () => {
    if (performance.now() - lastAt < 650) return;  // one tap, one step
    if (stage === 1) go(2); else if (stage === 2) leave();
  };
  rv.hidden = false;
  setTimeout(() => { rv.classList.add("on"); go(1); rv.focus({ preventScroll: true }); }, reduced ? 100 : 550);
  rv.addEventListener("pointerup", next);
  rv.addEventListener("keydown", (e) => {
    if (["Enter", " ", "ArrowRight", "ArrowDown"].includes(e.key)) { e.preventDefault(); next(); }
    if (e.key === "Escape") { e.preventDefault(); leave(); }
  });
}

/* ---------------- boot ---------------- */
(async () => {
  $("#yr").textContent = new Date().getFullYear();
  intro();
  start3D();
  renderCapabilities();
  try {
    const [site, projects, sites, school] = await Promise.all([loadJSON("data/site.json"), loadJSON("data/projects.json"),
      loadJSON("data/websites.json"), loadJSON("data/pathsala.json")]);
    SITE = site;
    PROJECTS = projects;
    renderCapabilities();                                 // now each element can count the projects it went into
    renderField(projects);
    village?.setCrops(projects);
    chooser();
    renderStalls(sites);
    renderPathsala(school);
    renderContact();
    document.addEventListener("click", (e) => {            // in-page links like #crop-interior open that crop
      const a = e.target.closest('a[href^="#crop-"]'); if (!a) return;
      const p = projects.find((x) => `#crop-${x.id}` === a.getAttribute("href"));
      if (p) { e.preventDefault(); openProject(p); }
    });
    const m = location.hash.match(/^#crop-(.+)$/);
    if (m) { const p = projects.find((x) => x.id === m[1]); if (p) openProject(p); }
  } catch (err) {
    console.error(err);
    $("#field").innerHTML = '<p style="color:#fff;padding:20px">Open this site through a web server (or GitHub Pages) to load the fields.</p>';
  }
  watch();
  onScroll();
})();
