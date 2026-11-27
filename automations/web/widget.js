/*!
 * Aflame-d-Blue Chat Demo widget · © 2026 Diptanil Chakraborty · MIT
 * Embeddable WhatsApp-style demo of any Aflame-d-Blue flow. Runs fully in the
 * browser: nothing typed here leaves the visitor's device.
 *
 *   import { mountChat } from "./widget.js";
 *   mountChat(document.querySelector("#demo"), { flowUrl: "flows/clinic.json" });
 */
import { Engine, newSession, parseIso } from "./engine.js";

const BRAND = { name: "Aflame-d-Blue", url: "https://dipto0718.github.io" };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const linkify = (s) => esc(s).replace(/\n/g, "<br>").replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CSS = `
:host{all:initial;display:block;--f:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-family:var(--f);color:#111b21}
*{box-sizing:border-box}
.wrap{display:flex;flex-direction:column;height:100%;min-height:520px;border-radius:22px;overflow:hidden;background:#efeae2;
  box-shadow:0 18px 50px rgba(20,30,20,.18);border:1px solid rgba(0,0,0,.06)}
.top{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#0b4a3f;color:#fff}
.av{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#25d366;font-weight:800;font-size:15px;flex:none}
.top b{display:block;font-size:15px}.top small{opacity:.8;font-size:12px}
.tabs{margin-left:auto;display:flex;gap:6px}
.tab{border:0;border-radius:20px;padding:6px 10px;font:600 12px var(--f);cursor:pointer;background:rgba(255,255,255,.14);color:#fff}
.tab[aria-pressed=true]{background:#fff;color:#0b4a3f}
.body{flex:1;overflow:auto;padding:14px 12px;display:flex;flex-direction:column;gap:8px;
  background-image:radial-gradient(rgba(0,0,0,.035) 1px,transparent 1px);background-size:14px 14px}
.msg{max-width:84%;padding:8px 11px;border-radius:12px;font-size:14px;line-height:1.38;box-shadow:0 1px 1px rgba(0,0,0,.08);word-wrap:break-word;animation:pop .18s ease-out}
.bot{background:#fff;align-self:flex-start;border-top-left-radius:3px}
.me{background:#d9fdd3;align-self:flex-end;border-top-right-radius:3px}
.sys{align-self:center;background:#fff7d6;color:#6b5400;font-size:12px;border-radius:8px;padding:5px 10px;box-shadow:none}
.msg a{color:#0b6bcb;word-break:break-all}
.opts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.opt{border:1.5px solid #0b8a6b;background:#fff;color:#0b6b54;border-radius:18px;padding:6px 11px;font:600 13px var(--f);cursor:pointer;text-align:left}
.opt small{display:block;font-weight:500;color:#667781;font-size:11px}
.opt:hover:not(:disabled){background:#e7f7f1}.opt:disabled{opacity:.45;cursor:default}
.card{display:flex;gap:10px;align-items:center;background:#f5f6f6;border-radius:10px;padding:8px;margin-top:2px}
.ic{width:38px;height:44px;border-radius:7px;display:grid;place-items:center;color:#fff;font:800 11px var(--f);flex:none}
.map{height:90px;border-radius:10px;margin-bottom:6px;background:linear-gradient(90deg,transparent 47%,#fff 47% 53%,transparent 53%),
  linear-gradient(0deg,transparent 45%,#fff 45% 55%,transparent 55%),#d7e8dc;display:grid;place-items:center;font-size:28px}
.typing{align-self:flex-start;background:#fff;border-radius:12px;padding:9px 12px;display:flex;gap:4px}
.typing i{width:6px;height:6px;border-radius:50%;background:#9aa;animation:blink 1s infinite}
.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}
.bar{display:flex;gap:8px;padding:10px;background:#f0f2f5;align-items:center}
.bar input{flex:1;border:0;border-radius:20px;padding:10px 14px;font:14px var(--f);outline:none;min-width:0}
.bar button,.tool{border:0;border-radius:20px;padding:9px 12px;font:700 13px var(--f);cursor:pointer}
.send{background:#00a884;color:#fff}
.tools{display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;background:#fff;border-top:1px solid #e9edef}
.tool{background:#eef3ff;color:#1d4fd6;font-size:12px;padding:7px 10px}
.tool:disabled{opacity:.4;cursor:default}
.owner{display:none;flex:1;overflow:auto;padding:12px;background:#f7f9fc;font-size:13px}
.owner h4{margin:12px 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#5b6475}
.note{background:#fff;border-left:4px solid #2f6bff;border-radius:8px;padding:8px 10px;margin-bottom:8px;white-space:pre-wrap;box-shadow:0 1px 2px rgba(0,0,0,.05)}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:8px;overflow:hidden;font-size:12px}
td,th{padding:6px 8px;border-bottom:1px solid #eef1f6;text-align:left;vertical-align:top}
.empty{color:#8a94a6;font-style:italic}
.brand{display:flex;justify-content:space-between;align-items:center;padding:6px 12px;background:#0a1430;color:#cfe0ff;font-size:11px}
.brand a{color:#8fb6ff;text-decoration:none;font-weight:700}
.wrap.show-owner .body,.wrap.show-owner .bar{display:none}.wrap.show-owner .owner{display:block}
@keyframes pop{from{transform:translateY(4px);opacity:0}to{transform:none;opacity:1}}
@keyframes blink{50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){.msg{animation:none}.typing i{animation:none}}
`;

export async function mountChat(host, opts = {}) {
  const flow = opts.flow || (await (await fetch(opts.flowUrl)).json());
  const root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
  const brandUrl = opts.brandUrl || BRAND.url;
  root.innerHTML = `<style>${CSS}</style>
  <div class="wrap" part="chat">
    <div class="top"><div class="av">${esc((flow.vars?.business || "Bot").split(" ").map((w) => w[0]).join("").slice(0, 2))}</div>
      <div><b>${esc(flow.vars?.business || flow.title)}</b><small>Live demo · bot</small></div>
      <div class="tabs"><button class="tab" data-v="chat" aria-pressed="true">Customer</button><button class="tab" data-v="owner" aria-pressed="false">Owner</button></div></div>
    <div class="body" role="log" aria-live="polite"></div>
    <div class="owner"><h4>Owner alerts</h4><div class="notes"><p class="empty">No alerts yet</p></div><h4>Saved records</h4><div class="recs"><p class="empty">Nothing saved yet</p></div><h4>Owner actions</h4><div class="acts"><p class="empty">Appear after an order or booking</p></div></div>
    <div class="tools"><button class="tool auto">▶ Auto demo</button><button class="tool skip" disabled>⏩ Skip time</button><button class="tool reset">↺ Restart</button></div>
    <form class="bar"><input aria-label="Message" placeholder="Type 'hi' or tap an option…" autocomplete="off"><button class="send" type="submit">Send</button></form>
    <div class="brand"><span>Demo runs in your browser · no data is sent</span><a href="${esc(brandUrl)}" target="_blank" rel="noopener">⚡ by ${BRAND.name}</a></div>
  </div>`;
  const $ = (s) => root.querySelector(s);
  const body = $(".body"), wrap = $(".wrap"), input = $(".bar input"), skipBtn = $(".skip");

  let engine, session, clock, jobs, records, notes, busy = false;
  function reset() {
    engine = new Engine(flow);
    session = newSession("919800000000", opts.customerName || "Rahul");
    clock = new Date(); clock.setSeconds(0, 0);
    jobs = []; records = []; notes = [];
    body.innerHTML = "";
    sys(`${flow.title} · try it like a customer`);
    renderOwner(); updateSkip();
    if (flow.entries?.missed_call) sys("Tip: this flow also starts from a missed call → tap ⏩ or type 'hi'");
  }

  function sys(text) { const d = document.createElement("div"); d.className = "msg sys"; d.textContent = text; body.append(d); scroll(); }
  function scroll() { body.scrollTop = body.scrollHeight; }
  function disableOld() { body.querySelectorAll(".opt").forEach((b) => (b.disabled = true)); }

  function bubble(m) {
    const d = document.createElement("div");
    d.className = "msg bot";
    if (m.type === "text") d.innerHTML = linkify(m.text);
    else if (m.type === "buttons" || m.type === "list") {
      d.innerHTML = linkify(m.text) + `<div class="opts">${m.options.map((o) =>
        `<button class="opt" data-id="${esc(o.id)}" data-title="${esc(o.title)}">${esc(o.title)}${o.desc ? `<small>${esc(o.desc)}</small>` : ""}</button>`).join("")}</div>`;
    } else if (m.type === "document") {
      d.innerHTML = `<div class="card"><div class="ic" style="background:#e5484d">PDF</div><div><b>${esc(m.filename || "Document")}</b><br><small>${esc(m.caption || "")}</small></div></div>`;
    } else if (m.type === "location") {
      d.innerHTML = `<div class="map">📍</div><b>${esc(m.name)}</b><br><small>${esc(m.address)}</small><br>
        <a href="https://www.google.com/maps?q=${encodeURIComponent(m.lat + "," + m.lng)}" target="_blank" rel="noopener noreferrer">Open in Maps</a>`;
    }
    body.append(d); scroll();
  }

  async function play(res) {
    for (const m of res.messages) {
      const t = document.createElement("div"); t.className = "typing"; t.innerHTML = "<i></i><i></i><i></i>";
      body.append(t); scroll();
      await sleep(opts.fast ? 60 : 380 + Math.min(700, (m.text || "").length * 6));
      t.remove(); bubble(m);
    }
    for (const e of res.effects) {
      if (e.type === "record") records.push({ table: e.table, ...e.data });
      if (e.type === "notify_owner") notes.push(e.text);
      if (e.type === "schedule") jobs.push(e);
    }
    jobs.sort((a, b) => a.run_at.localeCompare(b.run_at));
    if (res.effects.some((e) => e.type === "notify_owner")) sys("🔔 Owner got an alert → see the Owner tab");
    renderOwner(); updateSkip();
  }

  function me(text) { const d = document.createElement("div"); d.className = "msg me"; d.textContent = text; body.append(d); scroll(); }

  async function send(inbound, label) {
    if (busy) return; busy = true;
    disableOld(); me(label ?? inbound.text);
    clock = new Date(clock.getTime() + 60e3);
    await play(engine.handle(session, inbound, clock));
    busy = false;
  }

  function human(ms) {
    const h = Math.round(ms / 3600e3);
    if (h < 1) return "a few min";
    if (h < 36) return `${h} hour${h > 1 ? "s" : ""}`;
    return `${Math.round(h / 24)} days`;
  }
  function updateSkip() {
    const j = jobs[0];
    skipBtn.disabled = !j && !flow.entries?.missed_call;
    skipBtn.textContent = j ? `⏩ Skip ${human(parseIso(j.run_at) - clock)} → ${j.state.replace(/_/g, " ")}`
      : flow.entries?.missed_call ? "📞 Simulate missed call" : "⏩ Skip time";
  }
  async function skip() {
    if (busy) return; busy = true; disableOld();
    const j = jobs.shift();
    if (!j) { sys("📞 Missed call from +91 98•••••000"); await play(engine.start(session, clock, "missed_call")); busy = false; return; }
    clock = new Date(parseIso(j.run_at).getTime() + 1000);
    sys(`⏩ ${clock.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`);
    const res = engine.runScheduled(session, j.state, clock);
    if (!res.messages.length) sys("(skipped: customer was active recently)");
    await play(res); busy = false;
  }

  function renderOwner() {
    $(".notes").innerHTML = notes.length ? notes.map((n) => `<div class="note">${esc(n)}</div>`).join("") : '<p class="empty">No alerts yet</p>';
    $(".recs").innerHTML = records.length
      ? `<table>${records.map((r) => `<tr><th>${esc(r.table)}</th><td>${esc(Object.entries(r).filter(([k]) => !["table", "phone", "created_at"].includes(k)).map(([k, v]) => `${k}: ${v}`).join(" · "))}</td></tr>`).join("")}</table>`
      : '<p class="empty">Nothing saved yet</p>';
    const cmds = Object.entries(flow.owner_commands || {});
    const target = [...records].reverse().find((r) => r.id && cmds.some(([, s]) => s.table === r.table));
    $(".acts").innerHTML = target ? cmds.filter(([, s]) => s.table === target.table)
      .map(([c]) => `<button class="opt owner-cmd" data-cmd="${esc(c)}">${esc(c)} ${esc(target.id)}</button>`).join(" ")
      : '<p class="empty">Appear after an order or booking</p>';
    root.querySelectorAll(".owner-cmd").forEach((b) => b.addEventListener("click", async () => {
      const args = b.dataset.cmd === "report" ? (target.table === "students" ? "Maths test 18/25 ↑ · Attendance 6/6" : "https://example.org/report.pdf") : "";
      notes.push(`You sent: ${b.dataset.cmd} ${target.id}`);
      view("chat"); sys(`👤 Owner: ${b.dataset.cmd} ${target.id}`);
      await play(engine.ownerAction(b.dataset.cmd, target, session, clock, args));
    }));
  }

  function view(v) {
    wrap.classList.toggle("show-owner", v === "owner");
    root.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.v === v)));
  }

  body.addEventListener("click", (e) => {
    const b = e.target.closest(".opt");
    if (b && !b.disabled && !b.classList.contains("owner-cmd")) send({ id: b.dataset.id, text: b.dataset.title }, b.dataset.title);
  });
  $(".bar").addEventListener("submit", (e) => { e.preventDefault(); const t = input.value.trim(); if (t) { input.value = ""; send({ text: t }); } });
  root.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => view(t.dataset.v)));
  skipBtn.addEventListener("click", skip);
  $(".reset").addEventListener("click", () => { if (!busy) reset(); });
  $(".auto").addEventListener("click", async () => {
    if (busy) return;
    reset();
    for (const line of flow.demo_script || ["hi"]) { await send({ text: line }); await sleep(450); }
  });
  reset();
  return { reset, send, skip };
}
