/*!
 * Village of Code · my skills as a periodic table
 * © 2026 Diptanil Chakraborty · Aflame-d-Blue · MIT
 * Each skill is an element. Projects are "compounds": the elements they are made of come
 * straight from the tech list in data/projects.json, so nothing here is made up.
 */

// group id → colour + names (English · Benglish · Hinglish)
const GROUPS = {
  py:    { c: "#3f7fd8", bng: "পাইথন পরিবার", en: "Python family",       bn: "Python poribar",       hi: "Python parivaar" },
  ai:    { c: "#22a06b", bng: "AI / ML", en: "AI / ML",             bn: "AI / ML",              hi: "AI / ML" },
  auto:  { c: "#e0a526", bng: "অটোমেশন", en: "Automation",          bn: "Automation",           hi: "Automation" },
  data:  { c: "#8b5cc7", bng: "ডেটা ও DBMS", en: "Data & DBMS",         bn: "Data & DBMS",          hi: "Data & DBMS" },
  web:   { c: "#e2672a", bng: "ওয়েব", en: "Web",                 bn: "Web",                  hi: "Web" },
  tools: { c: "#7b8794", bng: "আরও জানি", en: "Also speaks",         bn: "Aro jani",             hi: "Ye bhi aata hai" },
  proj:  { c: "#c23b5a", bng: "প্রজেক্টে শিখেছি", en: "Picked up in projects", bn: "Project-e shikhechi", hi: "Projects mein seekha" },
};

// [symbol, name, group, grid row, grid col, words that match a project's tech list]
// Layout follows a real periodic table: s-block left, p-block right, d-block in row 4, an f-style row below.
const ELEMENTS = [
  ["Py", "Python", "py", 1, 1, ["python"]],
  ["Os", "Windows · Linux", "tools", 1, 18, []],
  ["Fa", "FastAPI", "py", 2, 1, ["fastapi"]],
  ["Pt", "pytest", "py", 2, 2, ["pytest"]],
  ["Ml", "Machine Learning", "ai", 2, 13, ["scikit-learn", "lead scoring"]],
  ["Dl", "Deep Learning", "ai", 2, 14, ["stable diffusion"]],
  ["Ga", "Generative AI", "ai", 2, 15, ["stable diffusion", "claude api", "edge tts"]],
  ["Sd", "Stable Diffusion XL", "ai", 2, 16, ["stable diffusion"]],
  ["Pe", "Prompt Engineering", "ai", 2, 17, ["claude api", "stable diffusion"]],
  ["Gr", "Gradio", "ai", 2, 18, ["gradio"]],
  ["Pd", "Pandas", "py", 3, 1, ["pandas"]],
  ["Np", "NumPy", "py", 3, 2, ["numpy"]],
  ["Sq", "SQL", "data", 3, 13, ["sqlite", "supabase"]],
  ["Sl", "SQLite", "data", 3, 14, ["sqlite"]],
  ["En", "Encryption at rest", "data", 3, 15, ["encrypted", "cryptography", "hmac"]],
  ["Pb", "Power BI", "data", 3, 16, []],
  ["Tb", "Tableau", "data", 3, 17, []],
  ["Ex", "MS Excel", "data", 3, 18, []],
  ["Sk", "scikit-learn", "py", 4, 1, ["scikit-learn"]],
  ["Jv", "Java", "tools", 4, 2, []],
  ["Wa", "WhatsApp Cloud API", "auto", 4, 3, ["whatsapp"]],
  ["Wh", "Webhooks", "auto", 4, 4, ["webhook"]],
  ["Sc", "Schedulers", "auto", 4, 5, ["scheduler"]],
  ["Pw", "Playwright", "auto", 4, 6, ["playwright"]],
  ["Ff", "FFmpeg", "auto", 4, 7, ["ffmpeg"]],
  ["Vo", "AI voice (TTS)", "auto", 4, 8, ["tts", "pyttsx3", "speechrecognition"]],
  ["Cp", "C++", "tools", 4, 9, []],
  ["Gt", "Git", "tools", 4, 10, []],
  ["Gh", "GitHub", "tools", 4, 11, []],
  ["Vs", "VS Code", "tools", 4, 12, []],
  ["Ht", "HTML", "web", 4, 13, ["html"]],
  ["Cs", "CSS", "web", 4, 14, ["css"]],
  ["Js", "JavaScript", "web", 4, 15, ["javascript", "typescript"]],
  ["Sv", "SVG animation", "web", 4, 16, []],
  ["Rd", "Responsive design", "web", 4, 17, ["html"]],
  ["Dm", "Digital marketing", "web", 4, 18, []],
  ["Nd", "Node.js", "proj", 6, 4, ["node.js"]],
  ["Nx", "Next.js", "proj", 6, 5, ["next.js"]],
  ["Ts", "TypeScript", "proj", 6, 6, ["typescript"]],
  ["Cl", "Claude API", "proj", 6, 7, ["claude api"]],
  ["Su", "Supabase", "proj", 6, 8, ["supabase"]],
  ["Cf", "Cloudflare Tunnel", "proj", 6, 9, ["cloudflare"]],
  ["Vt", "Vitest", "proj", 6, 10, ["vitest"]],
].map(([sym, name, g, r, c, match], i) => ({ n: i + 1, sym, name, g, r, c, match }));

const TXT = {
  en: { title: "The Periodic Table of Diptanil", key: "How to read a tile", num: "number", sym: "symbol", used: "projects", tap: "Tap any element to see the projects it went into.",
        none: "No project in the khet lists this one yet, but I use it.", made: "Compounds (projects) made with it", open: "Open in the khet",
        all: "All groups", fRow: "Picked up while building projects" },
  bn: { title: "Diptanil-er Periodic Table", key: "Ekta tile kibhabe porbe", num: "number", sym: "chinho", used: "project", tap: "Je kono element-e tap koro, dekho kon kon project-e laglo.",
        none: "Khet-er kono project-e eta ekhono lekha nei, kintu ami eta use kori.", made: "Eta diye bana compound (project)", open: "Khet-e kholo",
        all: "Sob group", fRow: "Project banate banate shikhechi" },
  bng: { title: "দীপ্তনীলের পর্যায় সারণি", key: "একটা টাইল কীভাবে পড়বে", num: "নম্বর", sym: "চিহ্ন", used: "প্রজেক্ট", tap: "যেকোনো মৌলে ট্যাপ করো, দেখো কোন কোন প্রজেক্টে লেগেছে।",
        none: "খেতের কোনো প্রজেক্টে এটা এখনও লেখা নেই, কিন্তু আমি এটা ব্যবহার করি।", made: "এটা দিয়ে বানানো যৌগ (প্রজেক্ট)", open: "খেতে খোলো",
        all: "সব গ্রুপ", fRow: "প্রজেক্ট বানাতে বানাতে শিখেছি" },
  hi: { title: "Diptanil ki Periodic Table", key: "Tile kaise padhein", num: "number", sym: "symbol", used: "projects", tap: "Kisi bhi element pe tap karo, dekho kin projects mein laga.",
        none: "Khet ke kisi project mein ye abhi likha nahi hai, par main ise use karta hoon.", made: "Isse bane compound (projects)", open: "Khet mein kholo",
        all: "Saare groups", fRow: "Projects banate hue seekha" },
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const usedIn = (el, projects) => !el.match.length ? [] :
  projects.filter((p) => (p.tech || []).some((t) => el.match.some((m) => t.toLowerCase().includes(m))));
// a project's formula: the symbols of every element it contains, Python first
const formula = (p) => ELEMENTS.filter((e) => e.match.length && (p.tech || []).some((t) => e.match.some((m) => t.toLowerCase().includes(m))))
  .map((e) => e.sym).join("·");

export function renderTable(root, { projects = [], lang = "en", onOpen } = {}) {
  if (!root) return;
  const T = TXT[lang] || TXT.en, gname = (g) => GROUPS[g][lang] || GROUPS[g].en;
  const sel = root.dataset.sel ? +root.dataset.sel : 0, focusG = root.dataset.group || "";
  root.innerHTML = `
    <div class="pt-legend" role="group" aria-label="Groups">
      <button type="button" data-g="" aria-pressed="${!focusG}">${T.all}</button>
      ${Object.entries(GROUPS).map(([g, v]) => `<button type="button" data-g="${g}" style="--c:${v.c}" aria-pressed="${focusG === g}"><i></i>${esc(gname(g))}</button>`).join("")}
    </div>
    <div class="pt-scroll"><div class="pt-grid${focusG ? " focus" : ""}" role="list">
      ${ELEMENTS.map((e) => {
        const n = usedIn(e, projects).length;
        return `<button type="button" role="listitem" class="pt-el${e.g === focusG ? " in" : ""}${e.n === sel ? " on" : ""}" data-n="${e.n}"
          style="grid-row:${e.r};grid-column:${e.c};--c:${GROUPS[e.g].c}" aria-label="${esc(e.name)}, element ${e.n}, ${esc(gname(e.g))}${n ? `, ${n} ${T.used}` : ""}">
          <small class="no">${e.n}</small>${n ? `<small class="mass">×${n}</small>` : ""}<b>${e.sym}</b><span>${esc(e.name)}</span></button>`;
      }).join("")}
      <p class="pt-title" aria-hidden="true">${T.title}<small>${T.tap}</small></p>
      <div class="pt-panel" aria-live="polite"></div>
      <p class="pt-frow">${T.fRow} →</p>
    </div></div>`;
  const panel = root.querySelector(".pt-panel");
  const show = (n) => {
    const e = ELEMENTS.find((x) => x.n === n);
    if (!e) {
      panel.innerHTML = `<p class="pt-k">${T.key}</p>
        <div class="pt-demo"><div class="pt-el big" style="--c:${GROUPS.py.c}"><small class="no">1</small><small class="mass">×${usedIn(ELEMENTS[0], projects).length || "n"}</small><b>Py</b><span>Python</span></div>
        <ul><li><b>1</b> · ${T.num}</li><li><b>Py</b> · ${T.sym}</li><li><b>×n</b> · ${T.used}</li></ul></div><p class="pt-tip">${T.tap}</p>`;
      return;
    }
    const list = usedIn(e, projects);
    panel.innerHTML = `<div class="pt-detail"><div class="pt-el big" style="--c:${GROUPS[e.g].c}"><small class="no">${e.n}</small>${list.length ? `<small class="mass">×${list.length}</small>` : ""}<b>${e.sym}</b><span>${esc(e.name)}</span></div>
      <div><p class="pt-k" style="color:${GROUPS[e.g].c}">${esc(gname(e.g))}</p><h3>${esc(e.name)}</h3>
      ${list.length ? `<p class="pt-sub">${T.made}</p><ul class="pt-comp">${list.map((p) => `<li><button type="button" data-open="${esc(p.id)}"><span>${p.emoji || "🌱"} ${esc(p.title)}</span><code>${formula(p)}</code></button></li>`).join("")}</ul>`
        : `<p class="pt-sub">${T.none}</p>`}</div></div>`;
  };
  show(sel);
  root.onclick = (ev) => {
    const g = ev.target.closest(".pt-legend button");
    if (g) { root.dataset.group = g.dataset.g; return renderTable(root, { projects, lang, onOpen }); }
    const op = ev.target.closest("[data-open]");
    if (op) { onOpen?.(op.dataset.open); return; }
    const el = ev.target.closest(".pt-grid .pt-el");
    if (!el) return;
    const n = +el.dataset.n;
    root.dataset.sel = String(n);
    root.querySelectorAll(".pt-grid .pt-el").forEach((b) => b.classList.toggle("on", b === el));
    show(n);
    if (matchMedia("(max-width: 760px)").matches) panel.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
}
