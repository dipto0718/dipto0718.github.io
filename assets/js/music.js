/*!
 * Village music · © 2026 Diptanil Chakraborty · Aflame-d-Blue · MIT
 * 100% original and generated live with the Web Audio API: no recordings, no samples.
 * A tanpura-like drone, a bansuri-like melody wandering through Raag Bhupali
 * (Sa Re Ga Pa Dha) on a low, soft bansuri, answered by one long bansuri Sa; a koel and soft birdsong by day, crickets at night.
 */
const BHUPALI = [0, 2, 4, 7, 9, 12, 14, 16, 19]; // Sa Re Ga Pa Dha Sa' Re' Ga' Pa'
const FLUTE_SCALE = [-5, -3, 0, 2, 4, 7, 9, 12];    // low Pa, low Dha, Sa Re Ga Pa Dha, Sa': a calm middle range, no shrill top notes
const SA = 146.83;                              // D3, the drone's Sa
const FLUTE_SA = 587.33;                        // D5, the melody's Sa
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];

export class VillageMusic {
  constructor() {
    this.ctx = null;
    this.on = false;
    this.night = false;
    this.timer = null;
  }

  init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    this.master.connect(comp).connect(ctx.destination);
    // a small "village courtyard" reverb made from decaying noise
    this.verb = ctx.createConvolver();
    this.verb.buffer = this.impulse(2.8, 2.4);
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    this.verb.connect(wet).connect(this.master);
    this.bus = ctx.createGain();
    this.bus.connect(this.master);
    this.bus.connect(this.verb);
    this.noise = this.noiseBuffer(1.5);
    return true;
  }

  impulse(seconds, decay) {
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  noiseBuffer(seconds) {
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  /* ------------------------------------------------------------ transport */
  start() {
    if (!this.ctx && !this.init()) return false;
    this.ctx.resume();
    this.on = true;
    const t = this.ctx.currentTime, g = this.master.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.28, t + 2.5);
    this.nextPhrase = t + 1.2;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.schedule(), 250);
    return true;
  }

  stop() {
    if (!this.ctx) return;
    this.on = false;
    const t = this.ctx.currentTime, g = this.master.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + 0.8);
    clearInterval(this.timer);
    setTimeout(() => { if (!this.on) this.ctx.suspend(); }, 900);
  }

  pause() { if (this.ctx && this.on) this.ctx.suspend(); }
  resume() { if (this.ctx && this.on) this.ctx.resume(); }
  setNight(night) { this.night = night; }

  // Turn-taking, so nothing plays on top of anything else:
  // flute phrase → (gap) one santoor stroke → koel or birds by day / crickets at night → next flute phrase
  schedule() {
    const now = this.ctx.currentTime, ahead = now + 1.2;
    if (this.nextPhrase >= ahead) return;
    const end = this.phrase(this.nextPhrase);
    const gap = 4.2 + Math.random() * 3.5, next = end + gap;
    this.nextPhrase = next;
    const sant = end + 0.4;
    this.bansuriSa(sant);                  // a long, quiet low bansuri note where the string stroke used to be
    const tN = sant + 1.7, gEnd = next - 0.4;
    if (this.night) {
      for (let c = tN; c < gEnd - 0.3; c += 0.8 + Math.random() * 1.1) this.crickets(c);
    } else if ((this.koelAfter || 0) < tN && tN + 3.3 < gEnd) {
      this.koel(tN); this.koelAfter = tN + 18 + Math.random() * 10;
    } else if (tN + 0.8 < gEnd) {
      this.birds(tN);
    }
  }

  /* --------------------------------------------------------------- voices */
  pluck(t, f, level) {
    const ctx = this.ctx;
    const a = ctx.createOscillator(), b = ctx.createOscillator();
    a.type = b.type = "sawtooth";
    a.frequency.value = f;
    b.frequency.value = f * 1.004;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(2400, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 3.2);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(level, t + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
    a.connect(lp); b.connect(lp); lp.connect(env).connect(this.bus);
    a.start(t); b.start(t); a.stop(t + 4); b.stop(t + 4);
  }

  // santoor: a hammered string, bright attack, long shimmer; sometimes a quick double stroke
  santoor(t, f, level) {
    const ctx = this.ctx, out = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 2600;
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(level, t + 0.006);
    out.gain.exponentialRampToValueAtTime(level * 0.35, t + 0.35);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    [[1, 1], [2.003, 0.35], [3.01, 0.12]].forEach(([m, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = f * m; g.gain.value = a;
      o.connect(g).connect(lp); o.start(t); o.stop(t + 1.6);
    });
    const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = f * 1.002;   // the paired string's slow beating
    const g2 = ctx.createGain(); g2.gain.value = 0.5; o2.connect(g2).connect(lp); o2.start(t); o2.stop(t + 1.6);
    lp.connect(out).connect(this.bus);
  }

  bansuriSa(t) {                     // one soft, long Sa (sometimes Pa) on a low bansuri
    const S = FLUTE_SA / 2, f = Math.random() < 0.7 ? S : S * 0.749;
    this.note(t, f, 1.3, null, 0.7);
  }

  santoorBar(t) {                    // one santoor stroke on Sa or Pa, sometimes a quick double hit
    const S = SA * 2, f = Math.random() < 0.7 ? S : S * 1.498;
    this.santoor(t, f, 0.05);
    if (Math.random() < 0.35) this.santoor(t + 0.12, f, 0.03);
  }

  tanpura(t) {                       // Pa · Sa · Sa · low Sa
    this.pluck(t, SA * 0.749, 0.05);
    this.pluck(t + 1.05, SA, 0.042);
    this.pluck(t + 1.7, SA, 0.042);
    this.pluck(t + 2.6, SA / 2, 0.06);
  }

  note(t, f, dur, prev, level = 1) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator(), soft = ctx.createOscillator();
    osc.type = "sine";
    soft.type = "triangle";
    if (prev) {                      // meend: a gentle glide from the previous note
      osc.frequency.setValueAtTime(prev, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      soft.frequency.setValueAtTime(prev, t);
      soft.frequency.exponentialRampToValueAtTime(f, t + 0.12);
    } else {
      osc.frequency.value = f;
      soft.frequency.value = f;
    }
    const vib = ctx.createOscillator(), vibAmt = ctx.createGain();
    vib.frequency.value = 5.2;
    vibAmt.gain.setValueAtTime(0, t);
    vibAmt.gain.linearRampToValueAtTime(f * 0.005, t + Math.min(0.5, dur * 0.6));
    vib.connect(vibAmt);
    vibAmt.connect(osc.frequency);
    vibAmt.connect(soft.frequency);
    const softLevel = ctx.createGain();
    softLevel.gain.value = 0.12;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.07 * level, t + 0.18);
    env.gain.setValueAtTime(0.06 * level, t + Math.max(0.2, dur - 0.05));
    env.gain.linearRampToValueAtTime(0, t + dur + 0.3);
    // breath
    const br = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), brEnv = ctx.createGain();
    br.buffer = this.noise;
    bp.type = "bandpass";
    bp.frequency.value = f * 1.3;
    bp.Q.value = 2;
    brEnv.gain.setValueAtTime(0, t);
    brEnv.gain.linearRampToValueAtTime(0.004, t + 0.08);
    brEnv.gain.linearRampToValueAtTime(0.001, t + 0.3);
    brEnv.gain.linearRampToValueAtTime(0, t + dur + 0.2);
    br.connect(bp).connect(brEnv).connect(this.bus);
    osc.connect(env);
    soft.connect(softLevel).connect(env);
    env.connect(this.bus);
    const end = t + dur + 0.4;
    for (const o of [osc, soft, vib]) { o.start(t); o.stop(end); }
    br.start(t, Math.random()); br.stop(end);
  }

  phrase(t) {
    let idx = pick([2, 3, 4]);
    let prev = null;
    const n = 4 + rand(4);
    for (let i = 0; i < n; i++) {
      idx = Math.min(FLUTE_SCALE.length - 1, Math.max(0, idx + pick([-2, -1, -1, 1, 1])));
      if (i === n - 1) idx = pick([2, 2, 4, 5]);               // rest on Sa, Ga or Pa
      const f = FLUTE_SA * Math.pow(2, FLUTE_SCALE[idx] / 12) / 2;   // around D4: a low, soothing bansuri
      const d = i === n - 1 ? 2.4 + Math.random() : pick([0.7, 0.9, 1.1, 1.4]);
      this.note(t, f, d, prev);
      prev = f;
      t += d;
    }
    return t;
  }

  chirp(t, f0, f1, len, level, pan) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.01);
    g.gain.linearRampToValueAtTime(0, t + len + 0.02);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.value = pan; o.connect(g).connect(p).connect(this.bus); } else o.connect(g).connect(this.bus);
    o.start(t); o.stop(t + len + 0.05);
  }

  birds(t) {
    // a gentle "tsi-tsiu" phrase from a far-off bird: lower and softer than a real sparrow, easy on the ear
    const pan = Math.random() * 1.4 - 0.7, n = 2 + rand(3), base = 1500 + Math.random() * 500;
    for (let i = 0; i < n; i++) this.chirp(t + i * 0.16, base * (i % 2 ? 1.15 : 1), base * (i % 2 ? 0.95 : 1.3), 0.09, 0.012, pan);
  }

  crickets(t) {                      // a cricket chirp: 3-4 quick pulses, sometimes answered by a second one
    const voice = (t0, f, pan, level) => {
      const n = 3 + rand(2);
      for (let i = 0; i < n; i++) this.chirp(t0 + i * 0.045, f, f * 0.985, 0.03, level, pan);
    };
    const pan = Math.random() * 1.6 - 0.8, f = 3200 + Math.random() * 400;
    voice(t, f, pan, 0.006);
    if (Math.random() < 0.6) voice(t + 0.32 + Math.random() * 0.2, f * 1.04, -pan, 0.004);
  }

  // kokil (Asian koel): "ku-hoo, ku-hoo…", each call a little higher and closer than the last
  koel(t) {
    const ctx = this.ctx, n = 3 + rand(2), pan = Math.random() * 1.2 - 0.6, base = 620 + Math.random() * 60;
    let gap = 0.95;
    for (let i = 0; i < n; i++) {
      const f = base * Math.pow(1.07, i), lvl = 0.022 + i * 0.006;
      const o = ctx.createOscillator(), h = ctx.createOscillator(), hg = ctx.createGain(), g = ctx.createGain();
      o.type = "sine"; h.type = "sine";
      // "ku" (low, short) slides up into "hoo" (long, high) and sighs down at the end
      o.frequency.setValueAtTime(f * 0.78, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.82, t + 0.1);
      o.frequency.setValueAtTime(f * 0.95, t + 0.16);
      o.frequency.exponentialRampToValueAtTime(f * 1.12, t + 0.3);
      o.frequency.exponentialRampToValueAtTime(f * 1.02, t + 0.55);
      h.frequency.setValueAtTime(f * 1.56, t);
      h.frequency.exponentialRampToValueAtTime(f * 2.24, t + 0.3);
      h.frequency.exponentialRampToValueAtTime(f * 2.04, t + 0.55);
      hg.gain.value = 0.12;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(lvl * 0.7, t + 0.03);
      g.gain.linearRampToValueAtTime(0.0001, t + 0.12);
      g.gain.linearRampToValueAtTime(lvl, t + 0.2);
      g.gain.setValueAtTime(lvl, t + 0.42);
      g.gain.linearRampToValueAtTime(0, t + 0.6);
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      o.connect(g); h.connect(hg).connect(g);
      if (p) { p.pan.value = pan; g.connect(p).connect(this.bus); } else g.connect(this.bus);
      o.start(t); h.start(t); o.stop(t + 0.65); h.stop(t + 0.65);
      t += gap; gap *= 0.9;
    }
    return t;
  }
}
