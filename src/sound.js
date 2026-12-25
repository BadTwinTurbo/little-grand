// ---------- Piano sound and microphone ----------
const Sound = {
  ctx: null, cache: new Map(), live: new Set(),
  on(rec) {
    try { if (navigator.audioSession) navigator.audioSession.type = rec ? 'play-and-record' : 'playback'; } catch {}
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      this.ctx = new A({ latencyHint: 'interactive' }); this.out = this.ctx.createDynamicsCompressor(); this.out.connect(this.ctx.destination);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  },
  get now() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000; },
  tone(m) { // one struck string, built from slightly stretched partials
    if (this.cache.has(m)) return this.cache.get(m);
    const r = this.ctx.sampleRate, f = freqOf(m), len = Math.min(3.2, 1.4 + (90 - m) * .04), n = Math.floor(r * len), b = this.ctx.createBuffer(1, n, r), d = b.getChannelData(0);
    for (let k = 1; k <= 12; k++) {
      const fk = f * k * Math.sqrt(1 + .0004 * k * k); if (fk > 9000) break;
      const amp = (k === 1 && m < 48 ? .6 : 1) / k ** 1.25 * (k % 7 ? 1 : .3), dec = (1.1 + (m - 40) * .025) * (1 + k * .28), w = 2 * Math.PI * fk / r;
      // running products instead of sin() and exp() per sample: far quicker on older iPads
      const c = 2 * Math.cos(w), fast = Math.exp(-dec * 2.2 / r), slow = Math.exp(-dec * .6 / r);
      for (let i = 0, y = 0, y1 = -Math.sin(w), a = .7 * amp, b2 = .3 * amp; i < n; i++) { d[i] += y * (a + b2); const y2 = c * y - y1; y1 = y; y = y2; a *= fast; b2 *= slow; }
    }
    for (let i = 0, v = 0; i < r * .012; i++) { v = .7 * v + .3 * (Math.random() * 2 - 1); d[i] += v * .35 * (1 - i / (r * .012)); }
    for (let i = 0; i < n; i++) d[i] *= .3 * Math.min(1, i / (r * .002)) * Math.min(1, (n - i) / (r * .15));
    this.cache.set(m, b); return b;
  },
  warm(notes) { // build a song's notes ahead of time, one per turn, so the first tap isn't late
    const left = [...new Set(notes)]; clearTimeout(this.warming);
    const go = () => { if (!this.ctx) return; const m = left.find(m => !this.cache.has(m)); if (m == null) return; this.tone(m); this.warming = setTimeout(go, 15); };
    this.warming = setTimeout(go, 50);
  },
  play(m, when = 0, dur = 1.6, vol = .9) {
    if (!this.ctx) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = Math.max(when, this.ctx.currentTime);
    s.buffer = this.tone(m); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + dur, .09);
    s.connect(g).connect(this.out); s.start(t); s.stop(t + dur + .6); this.live.add(s); s.onended = () => this.live.delete(s);
  },
  tick(when, strong) { // soft wood click, no pitch the listener could mistake for a note
    if (!this.ctx) return;
    const r = this.ctx.sampleRate, b = this.ctx.createBuffer(1, r * .03, r), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (r * .004)) * (strong ? .5 : .25);
    const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.out); s.start(when); this.live.add(s); s.onended = () => this.live.delete(s);
  },
  hush() { for (const s of this.live) try { s.stop(); } catch {} this.live.clear(); },
};
const Mic = {
  on: false, hear: null, judge: null,
  async start() {
    if (this.on && this.stream.getAudioTracks()[0]?.readyState === 'live') { this.ctx.resume?.().catch(() => {}); return; }
    this.stop();
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(Error('none'), { name: 'NotFoundError' });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const A = window.AudioContext || window.webkitAudioContext; this.ctx = new A(); await this.ctx.resume().catch(() => {});
    this.an = this.ctx.createAnalyser(); this.an.fftSize = FFT_N; this.src = this.ctx.createMediaStreamSource(this.stream); this.src.connect(this.an);
    this.buf = new Float32Array(FFT_N); this.hear = new Hearing(this.ctx.sampleRate); this.hear.tune = save.tune || 0; this.judge = new Judge(this.hear); this.on = true;
  },
  stop() { this.stream?.getTracks().forEach(t => t.stop()); this.ctx?.close?.().catch(() => {}); this.on = false; this.stream = this.ctx = null; },
  get db() { return 20 * Math.log10(this.hear.rms + 1e-7); },
  get level() { return Math.max(0, Math.min(1, (this.db + 78) / 53)).toFixed(2); }, // loudness as the ear hears it, so quiet sound still shows
  feed() { this.an.getFloatTimeDomainData(this.buf); this.hear.feed(this.buf); },
};
