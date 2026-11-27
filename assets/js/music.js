/*!
 * Village music · © 2026 Diptanil Chakraborty · Aflame-d-Blue · MIT
 * 100% original and generated live with the Web Audio API: no recordings, no samples.
 * A tanpura-like drone, a bansuri-like melody wandering through Raag Bhupali
 * (Sa Re Ga Pa Dha), birds by day and crickets by night.
 */
const BHUPALI = [0, 2, 4, 7, 9, 12, 14, 16, 19]; // Sa Re Ga Pa Dha Sa' Re' Ga' Pa'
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
    g.linearRampToValueAtTime(0.42, t + 2.5);
    this.nextDrone = t + 0.15;
    this.nextPhrase = t + 1.8;
    this.nextCritter = t + 2.5;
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

  schedule() {
    const now = this.ctx.currentTime, ahead = now + 1.2;
    while (this.nextDrone < ahead) { this.tanpura(this.nextDrone); this.nextDrone += 4.2; }
    if (this.nextPhrase < ahead) this.nextPhrase = this.phrase(this.nextPhrase) + 2.5 + Math.random() * 4;
    if (this.nextCritter < ahead) {
      if (this.night) this.crickets(this.nextCritter); else this.birds(this.nextCritter);
      this.nextCritter += (this.night ? 2.2 : 4.5) + Math.random() * 5;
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

  tanpura(t) {                       // Pa · Sa · Sa · low Sa
    this.pluck(t, SA * 0.749, 0.05);
    this.pluck(t + 1.05, SA, 0.042);
    this.pluck(t + 1.7, SA, 0.042);
    this.pluck(t + 2.6, SA / 2, 0.06);
  }

  note(t, f, dur, prev) {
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
    vibAmt.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.4, dur * 0.6));
    vib.connect(vibAmt);
    vibAmt.connect(osc.frequency);
    vibAmt.connect(soft.frequency);
    const softLevel = ctx.createGain();
    softLevel.gain.value = 0.25;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.075, t + 0.09);
    env.gain.setValueAtTime(0.065, t + Math.max(0.1, dur - 0.05));
    env.gain.linearRampToValueAtTime(0, t + dur + 0.3);
    // breath
    const br = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), brEnv = ctx.createGain();
    br.buffer = this.noise;
    bp.type = "bandpass";
    bp.frequency.value = f * 2;
    bp.Q.value = 1.2;
    brEnv.gain.setValueAtTime(0, t);
    brEnv.gain.linearRampToValueAtTime(0.012, t + 0.05);
    brEnv.gain.linearRampToValueAtTime(0.003, t + 0.3);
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
    let idx = pick([0, 2, 3, 4]);
    let prev = null;
    const n = 4 + rand(5);
    for (let i = 0; i < n; i++) {
      idx = Math.min(BHUPALI.length - 1, Math.max(0, idx + pick([-2, -1, -1, 1, 1, 2])));
      if (i === n - 1) idx = pick([0, 2, 3, 5]);               // rest on Sa, Ga, Pa or upper Sa
      const f = FLUTE_SA * Math.pow(2, BHUPALI[idx] / 12) / 2;
      const d = i === n - 1 ? 1.8 + Math.random() : pick([0.45, 0.6, 0.9, 1.2]);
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
    const pan = Math.random() * 1.4 - 0.7, n = 2 + rand(3), base = 2500 + Math.random() * 900;
    for (let i = 0; i < n; i++) this.chirp(t + i * 0.14, base, base * 1.6, 0.07, 0.03, pan);
  }

  crickets(t) {
    const pan = Math.random() * 1.6 - 0.8, n = 3 + rand(4);
    for (let i = 0; i < n; i++) this.chirp(t + i * 0.06, 4700, 4600, 0.025, 0.016, pan);
  }
}
