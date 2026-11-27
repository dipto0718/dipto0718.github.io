/*!
 * Aflame-d-Blue flow engine (browser / Node) · © 2026 Diptanil Chakraborty · MIT
 * JavaScript twin of aflame/engine.py: runs the same JSON flows so the live
 * demos on the website behave exactly like the WhatsApp server.
 * Parity is checked by automations/tests/test_parity.py.
 */
const MAX_STEPS = 25;
const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const TPL = /\{([a-zA-Z_][\w.]*)\}/g;
const has = (o, k) => o != null && typeof o === "object" && Object.prototype.hasOwnProperty.call(o, k);

export function newSession(phone = "", name = "") {
  return { state: null, waiting: false, vars: {}, contact: { phone, name: name || "ji" } };
}

// ------------------------------------------------------------- time helpers
const pad = (n) => String(n).padStart(2, "0");
export function isoLocal(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
export function parseIso(s) {
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) throw new Error("bad date " + s);
  return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
}
export function parseDuration(text) {
  const m = String(text).trim().match(/^([+-]?)(\d+)\s*([mhd])$/);
  if (!m) throw new Error("bad duration " + text);
  const n = +m[2] * (m[1] === "-" ? -1 : 1);
  return { m: n * 60e3, h: n * 3600e3, d: n * 86400e3 }[m[3]];
}
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export function resolveWhen(text, now) {
  text = String(text).trim().toLowerCase();
  const parts = text.split(/\s+/);
  let hh = 9, mm = 0;
  if (parts.length === 2) [hh, mm] = parts[1].split(":").map(Number);
  const day = parts[0] || "today";
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
  if (day === "today") return base;
  if (day === "tomorrow") return addDays(base, 1);
  const wi = WEEKDAYS.indexOf(day);
  if (wi >= 0) {
    const today = (now.getDay() + 6) % 7;
    const ahead = ((wi - today) % 7 + 7) % 7 || 7;
    return addDays(base, ahead);
  }
  if (day.startsWith("+") && day.endsWith("d")) {
    const dt = addDays(now, parseInt(day.slice(1, -1), 10));
    if (parts.length === 2) dt.setHours(hh, mm, 0, 0);
    return dt;
  }
  if (day.startsWith("monthday:")) {
    const d = parseInt(day.split(":")[1], 10);
    let cand = new Date(now.getFullYear(), now.getMonth(), d, hh, mm, 0);
    if (cand <= now) cand = new Date(now.getFullYear(), now.getMonth() + 1, d, hh, mm, 0);
    return cand;
  }
  return parseIso(text);
}

// ---------------------------------------------------------------- helpers
const num = (v) => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };
export const fmtNum = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(2));
// Python urllib.parse.quote (safe="/") compatible encoder
const quote = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()).replace(/%2F/g, "/");

export class Engine {
  constructor(flow, idGen) {
    this.flow = flow;
    this.states = flow.states;
    this.counters = {};
    this.idGen = idGen || ((prefix) => { this.counters[prefix] = (this.counters[prefix] || 100) + 1; return prefix + this.counters[prefix]; });
  }

  lookup(path, session, extra) {
    const scopes = [extra || {}, session.vars, session.contact, this.flow.vars || {}];
    const [head, ...rest] = path.split(".");
    const scope = scopes.find((s) => has(s, head));
    if (!scope) return "";
    let val = scope[head];
    for (const k of rest) val = val && typeof val === "object" && !Array.isArray(val) ? (has(val, k) ? val[k] : "") : "";
    return val;
  }

  render(text, session, extra) {
    return String(text).replace(TPL, (_, path) => {
      let v = this.lookup(path, session, extra);
      if (v && typeof v === "object") v = v.title ?? "";
      if (typeof v === "number") v = fmtNum(v);
      return String(v ?? "");
    });
  }

  askMessage(ask, session) {
    const kind = ask.type || "text";
    const text = this.render(ask.text || "", session);
    if (kind === "text") return { type: "text", text };
    const options = ask.options.map((o) => {
      const opt = { id: o.id, title: this.render(o.title, session) };
      if (o.desc) opt.desc = this.render(o.desc, session);
      return opt;
    });
    if (kind === "buttons" && options.length <= 3) return { type: "buttons", text, options };
    return { type: "list", text, button: ask.button || "Options", options };
  }

  sendItems(items, session) {
    return (items || []).map((it) => {
      const msg = {};
      for (const [k, v] of Object.entries(it)) msg[k] = typeof v === "string" ? this.render(v, session) : v;
      if (msg.type === "document" && !msg.url) msg.url = "";
      return msg;
    });
  }

  actions(list, session, now, res) {
    const v = session.vars;
    for (const a of list || []) {
      if ("set" in a) {
        const val = a.value ?? "";
        v[a.set] = val === "$now" ? isoLocal(now) : typeof val === "string" ? this.render(val, session) : val;
      } else if ("calc" in a) {
        const nums = (a.mul || a.add || []).map((p) => (typeof p === "string" ? num(this.render("{" + p + "}", session)) : num(p)));
        const total = a.mul ? nums.reduce((x, y) => x * y, 1) : nums.reduce((x, y) => x + y, 0);
        v[a.calc] = fmtNum(total);
      } else if ("new_id" in a) {
        v[a.new_id] = this.idGen(a.prefix || "ID");
      } else if ("upi" in a) {
        const fv = this.flow.vars || {};
        const q = [["pa", fv.upi_id || ""], ["pn", fv.business || ""], ["am", this.render(a.amount || "", session)],
          ["cu", "INR"], ["tn", this.render(a.note || "", session)]].map(([k, x]) => `${k}=${quote(String(x))}`).join("&");
        v[a.upi] = `upi://pay?${q}`;
      } else if ("score" in a) {
        let total = 0;
        for (const rule of a.rules || []) {
          const ans = v[rule.var] ?? {};
          const key = ans && typeof ans === "object" ? ans.id : String(ans);
          total += rule.map[key] ?? 0;
        }
        v[a.score] = total;
        for (const [threshold, band] of a.bands || []) if (total >= threshold) { v[a.band || "band"] = band; break; }
      } else if ("record" in a) {
        const data = {};
        for (const f of a.fields || []) { const val = v[f] ?? ""; data[f] = val && typeof val === "object" ? (val.title ?? "") : val; }
        if (a.id) data.id = v[a.id] ?? "";
        Object.assign(data, { phone: session.contact.phone, name: session.contact.name, created_at: isoLocal(now) });
        res.effects.push({ type: "record", table: a.record, data });
      } else if ("notify_owner" in a) {
        res.effects.push({ type: "notify_owner", text: this.render(a.notify_owner, session) });
      } else if ("schedule" in a) {
        let when;
        if ("after" in a) when = new Date(now.getTime() + parseDuration(a.after));
        else {
          when = resolveWhen(this.render(a.at, session), now);
          if (a.offset) when = new Date(when.getTime() + parseDuration(a.offset));
        }
        if (when > now) res.effects.push({ type: "schedule", state: a.schedule, run_at: isoLocal(when) });
      }
    }
  }

  next(spec, session, answer) {
    if (spec == null || typeof spec === "string") return spec ?? null;
    const by = spec.by || "answer";
    let key;
    if (by === "answer") key = answer && typeof answer === "object" ? answer.id : String(answer);
    else { const val = session.vars[by.split(":")[1]] ?? ""; key = val && typeof val === "object" ? val.id : String(val); }
    return spec.map[key] ?? spec.map["*"] ?? null;
  }

  enter(session, state, now, scheduled = false) {
    const res = { messages: [], effects: [] };
    let steps = 0;
    while (state) {
      if (++steps > MAX_STEPS) throw new Error("flow loop near " + state);
      const st = this.states[state];
      const skip = st.skip_if_recent;
      if (scheduled && steps === 1 && skip) {
        const last = session.vars[skip.var];
        if (last && now - parseIso(last) < skip.days * 86400e3) return res;
      }
      this.actions(st.do, session, now, res);
      for (const line of st.say || []) res.messages.push({ type: "text", text: this.render(line, session) });
      res.messages.push(...this.sendItems(st.send, session));
      if (st.ask) {
        res.messages.push(this.askMessage(st.ask, session));
        session.state = state; session.waiting = true;
        return res;
      }
      state = this.next(st.next, session, null);
    }
    session.state = null; session.waiting = false;
    return res;
  }

  match(ask, inbound) {
    const text = String(inbound.text ?? "").trim();
    if ((ask.type || "text") === "text") {
      const check = ask.validate || "any";
      if (!text) return null;
      if (check === "phone" && text.replace(/\D/g, "").length < 10) return null;
      if (check === "number" && !/^\d+(\.\d+)?$/.test(text)) return null;
      return text;
    }
    const low = text.toLowerCase();
    let i = 0;
    for (const o of ask.options) {
      i += 1;
      if (inbound.id === o.id || [o.id.toLowerCase(), o.title.toLowerCase(), String(i)].includes(low)) return { ...o };
    }
    return null;
  }

  handle(session, inbound, now) {
    const text = String(inbound.text ?? "").trim().toLowerCase();
    const keywords = this.flow.keywords || {};
    if (inbound.id == null && has(keywords, text)) return this.enter(session, keywords[text], now);
    if (!session.waiting || !has(this.states, session.state)) return this.enter(session, this.flow.start, now);
    const st = this.states[session.state];
    const answer = this.match(st.ask, inbound);
    if (answer === null) {
      return { messages: [
        { type: "text", text: this.render(st.ask.error || "Please neeche diye options mein se chuniye 👇", session) },
        this.askMessage(st.ask, session)], effects: [] };
    }
    if (st.save) session.vars[st.save] = answer;
    const res = { messages: [], effects: [] };
    this.actions(st.then, session, now, res);
    const more = this.enter(session, this.next(st.next, session, answer), now);
    res.messages.push(...more.messages); res.effects.push(...more.effects);
    return res;
  }

  start(session, now, entry = null) {
    const state = entry ? ((this.flow.entries || {})[entry] ?? this.flow.start) : this.flow.start;
    return this.enter(session, state, now);
  }

  runScheduled(session, state, now) { return this.enter(session, state, now, true); }

  ownerAction(command, record, session, now, args = "") {
    const spec = (this.flow.owner_commands || {})[command];
    const extra = { ...record, args };
    const res = { messages: [{ type: "text", text: this.render(spec.say, session, extra) }], effects: [] };
    if (spec.doc_from_args && args) {
      res.messages.push({ type: "document", url: args.split(/\s+/)[0],
        filename: this.render(spec.filename || "Document.pdf", session, extra), caption: "" });
    }
    if (spec.schedule) this.actions([{ schedule: spec.schedule.state, after: spec.schedule.after }], session, now, res);
    return res;
  }
}
