/* Aflame-d-Blue reel engine · (c) 2026 Diptanil Chakraborty.
 * A reel page contains <div id="stage"> with <section class="scene dark|light|blue" data-start="sN" data-tr="TAG">.
 * Animated elements get class "a" and:
 *   data-in="m_marker+0.2" | "@0.3" (seconds after scene start)   data-out="..." (optional)
 *   data-fx="up|fade|left|right|pop|stamp|tap|drop"  data-rot="-6"  data-bob="1"  data-cx="1" (centre via left:50%)
 * Reel-specific per-frame effects: ENGINE.custom(t => ...); one-time setup: ENGINE.onSetup(() => ...).
 */
var M = {}, SENTS = [], CHUNKS = [], SCENES = [], ANIMS = [], CUSTOM = [], SETUPS = [];
var SPEECH_END = 0, TOTAL = 0;
var REEL = Object.assign({ brand: "AFLAME-D-BLUE", cta: "Comment “AUTOMATE”", sub: "AUTOMATION FOR LOCAL BUSINESSES",
  by: "by Diptanil Chakraborty" }, window.REEL || {});

const FLAME_SVG = `<svg viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg"><defs>
<linearGradient id="flo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9cbff"/><stop offset=".45" stop-color="#3b7bff"/><stop offset="1" stop-color="#1236b5"/></linearGradient>
<linearGradient id="fli" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9d3ff"/></linearGradient></defs>
<path fill="url(#flo)" d="M52 2 C56 22 74 34 80 54 C86 74 80 96 66 108 C58 115 46 117 37 113 C22 106 14 90 16 74 C18 60 26 50 32 42 C33 52 37 58 43 61 C40 46 42 26 52 2 Z"/>
<path fill="url(#fli)" d="M52 52 C55 64 66 72 67 86 C68 98 60 108 50 108 C40 108 33 100 34 90 C35 82 40 76 44 72 C45 79 48 82 52 83 C50 74 49 64 52 52 Z"/></svg>`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eOut = x => 1 - Math.pow(1 - x, 3);
const eBack = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a, b, p) => a + (b - a) * p;
const $ = id => document.getElementById(id);

const ENGINE = {
  keys: new Set(["whatsapp", "instagram", "google", "ai", "bot", "automation", "automate", "reminder", "review", "5",
    "star", "growth", "repeat", "upi", "payment", "alert", "turant", "automatic", "hot"]),
  custom(fn) { CUSTOM.push(fn); },
  onSetup(fn) { SETUPS.push(fn); },
  util: {
    // typewriter; optional delete phase
    type(id, text, t0, dur, t, del0 = null, delDur = 0.35, placeholder = "") {
      const pin = clamp((t - t0) / dur), pdel = del0 === null ? 0 : clamp((t - del0) / delDur);
      const n = Math.round(text.length * pin * (1 - pdel));
      $(id).innerHTML = n > 0 ? text.slice(0, n) : (placeholder ? `<span class="ph">${placeholder}</span>` : "");
    },
    on(id, cls, t0, t) { $(id).classList.toggle(cls, t >= t0); },
    pulse(id, t0, t, amp = 0.12, dur = 0.3) {
      const p = clamp((t - t0) / dur);
      $(id).style.transform = t >= t0 && p < 1 ? `scale(${1 + Math.sin(p * Math.PI) * amp})` : "";
    },
    count(id, from, to, t0, dur, t, fmt = v => Math.round(v)) {
      $(id).textContent = fmt(lerp(from, to, eOut(clamp((t - t0) / dur))));
    },
    width(id, t0, dur, t, pct = 100) { $(id).style.width = eOut(clamp((t - t0) / dur)) * pct + "%"; },
    stars(prefix, t0, step, t) {
      for (let i = 0; i < 5; i++) {
        const ti = t0 + i * step, st = $(prefix + i);
        st.classList.toggle("on", t > ti);
        const p = clamp((t - ti) / 0.3);
        st.style.transform = t > ti ? `scale(${1 + Math.sin(p * Math.PI) * 0.3})` : "";
      }
    },
    // stacked bar chart: bottom values n[], top values r[]
    chart(id, n, r, tN, tR) {
      const c = $(id);
      n.forEach((v, i) => c.insertAdjacentHTML("beforeend",
        `<div class="col"><div class="stack"><div class="n" id="${id}n${i}"></div><div class="r" id="${id}r${i}"></div></div><p>M${i + 1}</p></div>`));
      CUSTOM.push(t => n.forEach((v, i) => {
        $(id + "n" + i).style.height = v * eOut(clamp((t - (T(tN) + i * 0.08)) / 0.5)) + "px";
        $(id + "r" + i).style.height = r[i] * eOut(clamp((t - (T(tR) + i * 0.12)) / 0.6)) + "px";
      }));
    },
  },
};

function T(expr, sceneStart = 0) {
  expr = String(expr).trim();
  if (expr[0] === "@") return sceneStart + parseFloat(expr.slice(1));
  const m = expr.match(/^([A-Za-z_]\w*)\s*([+-]\s*[\d.]+)?$/);
  if (!m || !(m[1] in M)) throw new Error("unknown marker: " + expr);
  return M[m[1]] + (m[2] ? parseFloat(m[2].replace(/\s/g, "")) : 0);
}

// Optional shared CTA scene: REEL.ctaScene = { line1, line2?, who, color?, start? }
// needs markers m_comment, m_automate, m_details in the script.
function ctaSceneHTML() {
  const c = REEL.ctaScene;
  if (!c) return "";
  CUSTOM.push(t => ENGINE.util.type("cta-txt", "AUTOMATE", M.m_automate - 0.15, 0.6, t, null, 0, "Add a comment…"));
  return `
<section class="scene light" data-start="${c.start || "s9"}" data-tr="AAPKI BAARI">
  <div class="grid"></div>
  <div class="head a" data-in="@0" data-fx="up"><div class="h1 sm">${c.line1}</div><div class="h2">${c.line2 || "bhi chahiye?"}</div></div>
  <div class="card a" style="top:560px" data-in="@0.15" data-fx="up">
    <div class="row" style="gap:18px"><div class="av" style="width:64px;height:64px;background:${c.color || "var(--blue)"};font-size:30px">Y</div>
      <div><div class="t1" style="font-size:32px">You</div><div class="t2" style="font-size:24px">${c.who}</div></div></div>
    <div class="inp"><div class="txt" id="cta-txt"></div><div class="send">➤</div></div>
  </div>
  <div class="stamp a" style="left:140px;top:860px;background:var(--ink);color:#fff" data-in="m_comment-0.05" data-fx="stamp" data-rot="-6">COMMENT</div>
  <div class="dmnote a" style="top:1010px" data-in="m_details-0.1" data-fx="up">
    <div class="flame-av">${FLAME_SVG}</div>
    <div><div class="t1" style="font-size:31px">Aflame-d-Blue</div><div class="sub">Yeh rahi saari details <span class="emoji">👇</span></div></div>
  </div>
</section>`;
}

function injectChrome() {
  const stage = $("stage");
  stage.insertAdjacentHTML("beforeend", ctaSceneHTML() + `
<section class="scene dark" data-start="END" data-tr="${REEL.tag || ""}">
  <div class="grid"></div>
  <div id="endLogo" class="a" data-in="@0.05" data-fx="pop">${FLAME_SVG}</div>
  <div id="endName" class="a" data-in="@0.3" data-fx="up">AFLAME<i>-d-</i><b>BLUE</b></div>
  <div id="endSub" class="a" data-in="@0.55" data-fx="up">${REEL.sub}</div>
  <div id="endCta" class="pill a" data-in="@0.85" data-fx="pop" data-cx="1">${REEL.cta} <span class="emoji">💬</span></div>
  <div id="endBy" class="a" data-in="@1.1" data-fx="fade">${REEL.by}</div>
</section>
<div id="topbar"><div id="tl">${FLAME_SVG}<span>${REEL.brand}</span></div><div id="tr"></div></div>
<div id="motif"><svg id="motifsvg" width="2520" height="130"><path id="motifpath"/><g id="motifnodes"></g></svg></div>
<div id="cap"></div>`);
  const P = 360, H = 65;
  let d = `M0 ${H}`, nodes = "";
  for (let x = 0; x < 2520; x += P) {
    d += ` L${x + 120} ${H} C${x + 150} ${H - 34} ${x + 170} ${H - 34} ${x + 180} ${H} C${x + 190} ${H + 34} ${x + 210} ${H + 34} ${x + 240} ${H} L${x + P} ${H}`;
    nodes += `<circle cx="${x + 60}" cy="${H}" r="9"/><circle cx="${x + 300}" cy="${H}" r="6"/>`;
  }
  $("motifpath").setAttribute("d", d);
  $("motifnodes").innerHTML = nodes;
}

function buildCaptions() {
  CHUNKS = [];
  SENTS.forEach(s => {
    for (let i = 0; i < s.length; i += 3) {
      const part = s.slice(i, i + 3);
      if (part.length === 1 && i > 0) CHUNKS[CHUNKS.length - 1].words.push(part[0]);
      else CHUNKS.push({ words: part.slice() });
    }
  });
  CHUNKS.forEach(c => { c.t0 = c.words[0].t0; });
}

window.setup = function (data) {
  Object.assign(M, data.markers); SENTS = data.sentences;
  SPEECH_END = SENTS[SENTS.length - 1].slice(-1)[0].t1;
  M.END = SPEECH_END + 0.9;
  TOTAL = M.END + 3.4;
  injectChrome();
  buildCaptions();
  SCENES = [...document.querySelectorAll(".scene")].map((el, i) => ({
    el, type: el.classList[1], tr: el.dataset.tr,
    start: i === 0 ? 0 : (el.dataset.start === "END" ? M.END : M[el.dataset.start] - 0.32) }));
  SCENES.forEach((s, i) => s.end = i + 1 < SCENES.length ? SCENES[i + 1].start : TOTAL + 1);
  ANIMS = [];
  SCENES.forEach(s => s.el.querySelectorAll(".a").forEach(el => ANIMS.push({
    el, scene: s, tin: T(el.dataset.in || "@0", s.start), tout: el.dataset.out ? T(el.dataset.out, s.start) : null,
    fx: el.dataset.fx || "up", rot: parseFloat(el.dataset.rot || 0), bob: !!el.dataset.bob, cx: !!el.dataset.cx })));
  SETUPS.forEach(f => f());
  return TOTAL;
};

function applyFx(a, t) {
  const p = clamp((t - a.tin) / (a.fx === "stamp" ? 0.28 : 0.45));
  let op = 1, tx = 0, ty = 0, sc = 1;
  if (t < a.tin) op = 0;
  else switch (a.fx) {
    case "fade": op = eOut(p); break;
    case "up": op = clamp(p * 1.8); ty = (1 - eOut(p)) * 50; break;
    case "drop": op = clamp(p * 1.8); ty = (1 - eOut(p)) * -60; break;
    case "left": op = clamp(p * 1.8); tx = (1 - eOut(p)) * -70; break;
    case "right": op = clamp(p * 1.8); tx = (1 - eOut(p)) * 70; break;
    case "pop": op = clamp(p * 2.5); sc = 0.55 + 0.45 * eBack(p); break;
    case "stamp": op = clamp(p * 3); sc = 1 + (1 - eOut(p)) * 1.2; break;
    case "tap": {
      op = clamp(p * 2.5); ty = (1 - eOut(clamp((t - a.tin) / 0.3))) * 120;
      const pr = clamp((t - a.tin - 0.3) / 0.25); sc = 1 - Math.sin(pr * Math.PI) * 0.15; break; }
  }
  if (a.tout !== null && t > a.tout) op *= 1 - clamp((t - a.tout) / 0.25);
  if (a.bob) ty += Math.sin(t * 2.2) * 12;
  a.el.style.opacity = op;
  a.el.style.transform = `${a.cx ? "translateX(-50%) " : ""}translate(${tx}px,${ty}px) scale(${sc}) rotate(${a.rot}deg)`;
}

const CAP = {
  dark:  { said: "#fff", dim: "rgba(255,255,255,.32)", bg: "#fff", fg: "#0a1430", kbg: "#2f6bff", kfg: "#fff" },
  light: { said: "#0a1430", dim: "rgba(10,20,48,.28)", bg: "#0a1430", fg: "#fff", kbg: "#2f6bff", kfg: "#fff" },
  blue:  { said: "#fff", dim: "rgba(255,255,255,.45)", bg: "#fff", fg: "#1d4fd6", kbg: "#0a1430", kfg: "#fff" },
};

function renderCaption(t, theme) {
  const cap = $("cap");
  let c = null;
  for (const ch of CHUNKS) if (ch.t0 - 0.05 <= t) c = ch;
  if (!c || t > SPEECH_END + 0.5) { cap.innerHTML = ""; return; }
  const col = CAP[theme];
  let cur = -1;
  c.words.forEach((w, i) => { if (w.t0 - 0.03 <= t) cur = i; });
  cap.innerHTML = c.words.map((w, i) => {
    const key = ENGINE.keys.has(w.w.toLowerCase().replace(/[^a-z0-9:₹%]/g, ""));
    if (i === cur) return `<span style="background:${key ? col.kbg : col.bg};color:${key ? col.kfg : col.fg}">${w.w}</span>`;
    return `<span style="color:${i < cur ? col.said : col.dim}">${w.w}</span>`;
  }).join("");
}

window.render = function (t) {
  let cur = SCENES[0];
  for (const s of SCENES) if (t >= s.start) cur = s;
  SCENES.forEach((s, i) => {
    const vis = t >= s.start && t < s.end + 0.3;
    s.el.style.visibility = vis ? "visible" : "hidden";
    if (!vis) return;
    const p = clamp((t - s.start) / 0.22);
    s.el.style.opacity = s === cur ? eOut(p) : 1;
    s.el.style.transform = s === cur ? `scale(${1.04 - 0.04 * eOut(p)})` : "";
    s.el.style.zIndex = i + 1;
  });
  ANIMS.forEach(a => { if (t >= a.scene.start - 0.1 && t < a.scene.end + 0.4) applyFx(a, t); });
  CUSTOM.forEach(f => f(t));
  $("topbar").className = cur.type;
  $("tr").textContent = cur.tr || "";
  const col = { dark: "#4c8dff", light: "#2f6bff", blue: "rgba(255,255,255,.92)" }[cur.type];
  $("motifpath").style.stroke = col;
  $("motifnodes").style.fill = col;
  $("motifsvg").style.filter = cur.type === "dark" ? "drop-shadow(0 0 8px rgba(76,141,255,.85))" : "none";
  $("motifsvg").style.transform = `translateX(${-((t * 170) % 360)}px)`;
  $("motif").style.opacity = cur.el.dataset.start === "END" ? 0 : 1;
  renderCaption(t, cur.type);
  return TOTAL;
};
