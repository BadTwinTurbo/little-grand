// ---------- Listening: finds which notes are sounding ----------
const FFT_N = 8192;
const freqOf = m => 440 * 2 ** ((m - 69) / 12);
class Hearing { // pure signal maths, no browser parts
  constructor(rate) {
    this.rate = rate; this.tune = 0; this.max = 0; this.rms = 0; this.floor = .0005; this.ref = .003; this.mono = null;
    this.re = new Float32Array(FFT_N); this.im = new Float32Array(FFT_N); this.mag = new Float32Array(FFT_N / 2);
    this.hann = Float32Array.from({ length: FFT_N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / FFT_N));
    this.small = new Float32Array(2048);
  }
  feed(buf) {
    this.buf = buf;
    let s = 0; for (let i = FFT_N - 2048; i < FFT_N; i++) s += buf[i] * buf[i];
    this.rms = Math.sqrt(s / 2048);
    // Background level: drops at once in a pause, creeps up slowly so long playing isn't taken for noise.
    // Old iPads give a very quiet raw signal, so everything is judged against it and not against a fixed volume.
    this.floor = this.rms < this.floor ? this.floor * .9 + this.rms * .1 : Math.min(.003, this.floor * 1.0004 + 1e-9);
    this.ref = Math.max(.0003, this.rms, this.ref * .9995);
    this.loud = this.rms > Math.max(.00004, this.floor * 1.5);
    // sharpness of the last 21 ms: jumps when any hammer strikes
    s = 0; for (let i = FFT_N - 1024; i < FFT_N; i++) { const d = buf[i] - buf[i - 1]; s += d * d; }
    this.edge = Math.sqrt(s / 1024);
    this.mono = null;
    if (!this.loud) return;
    this.spectrum(); this.mono = this.single();
  }
  spectrum() {
    const { re, im, mag, hann, buf } = this, n = FFT_N;
    for (let i = 0, j = 0; i < n; i++) {
      re[j] = buf[i] * hann[i]; im[j] = 0;
      let b = n >> 1; while (j & b) { j ^= b; b >>= 1; } j |= b;
    }
    for (let len = 2; len <= n; len <<= 1) {
      const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
      for (let i = 0; i < n; i += len) for (let k = 0, cr = 1, ci = 0; k < h; k++) {
        const p = i + k, q = p + h, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr;
        re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
    this.max = 0;
    const top = Math.min(n / 2, Math.ceil(4500 / this.rate * n));
    for (let i = 0; i < n / 2; i++) { mag[i] = Math.hypot(re[i], im[i]); if (i > 8 && i < top && mag[i] > this.max) this.max = mag[i]; }
  }
  // Strength of a true spectral peak within ~45 cents of f, else 0
  peak(f) {
    const { mag, rate } = this, lo = Math.floor(f * .974 / rate * FFT_N), hi = Math.ceil(f * 1.0263 / rate * FFT_N);
    let best = 0;
    for (let i = Math.max(2, lo); i <= hi; i++) if (mag[i] >= mag[i - 1] && mag[i] > mag[i + 1]) {
      const a = Math.log(mag[i - 1] + 1e-9), b = Math.log(mag[i] + 1e-9), c = Math.log(mag[i + 1] + 1e-9);
      const at = (i + .5 * (a - c) / (a - 2 * b + c)) * rate / FFT_N;
      if (Math.abs(1200 * Math.log2(at / f)) < 48 && mag[i] > best) best = mag[i];
    }
    return best;
  }
  // Does the pitch stand well clear of the hiss around it?
  clear(f) {
    const c = Math.round(f / this.rate * FFT_N), a = Array.from(this.mag.subarray(Math.max(3, c - 36), c + 37)).sort((x, y) => x - y);
    return this.peak(f) > 7 * a[Math.floor(a.length * .3)];
  }
  present(midi) {
    if (!this.loud) return false;
    const f = freqOf(midi + this.tune / 100);
    if (!this.clear(f) && !(midi < 52 && this.clear(2 * f))) return false;
    const a = [1, 2, 3, 4].map(k => this.peak(f * k) / this.max);
    const seen = a.filter(x => x > .025).length;
    return midi < 52 ? Math.max(a[0], a[1]) > .1 && a[0] > .02 && seen >= 2 : a[0] > .1 && (seen >= 2 || a[0] > .4);
  }
  // Pitch of a single note (McLeod method on half-rate audio)
  single() {
    const x = this.small, b = this.buf, n = 2048, r = this.rate / 2;
    for (let i = 0, o = FFT_N - 2 * n; i < n; i++) x[i] = (b[o + 2 * i] + b[o + 2 * i + 1]) / 2;
    const maxLag = Math.floor(r / 62), nsdf = new Float32Array(maxLag + 1);
    let pow = 0; for (let i = 0; i < n; i++) pow += 2 * x[i] * x[i];
    for (let t = 0; t <= maxLag; t++) {
      let ac = 0; for (let i = 0; i < n - t; i++) ac += x[i] * x[i + t];
      nsdf[t] = pow > 0 ? 2 * ac / pow : 0;
      pow -= x[t] * x[t] + x[n - 1 - t] * x[n - 1 - t];
    }
    const peaks = []; let t = 1, best = 0;
    while (t < maxLag && nsdf[t] > 0) t++;
    while (t < maxLag) {
      while (t < maxLag && nsdf[t] <= 0) t++;
      let p = t; while (t < maxLag && nsdf[t] > 0) { if (nsdf[t] > nsdf[p]) p = t; t++; }
      if (p > 0 && p < maxLag && nsdf[p] > nsdf[p - 1]) { peaks.push(p); best = Math.max(best, nsdf[p]); }
    }
    const p = peaks.find(p => nsdf[p] > .9 * best);
    if (!p || best < .6) return null;
    const d = nsdf[p - 1] - 2 * nsdf[p] + nsdf[p + 1], lag = p + (d ? .5 * (nsdf[p - 1] - nsdf[p + 1]) / d : 0);
    const exact = 69 + 12 * Math.log2(r / lag / 440) - this.tune / 100, midi = Math.round(exact);
    return { midi, cents: (exact - midi) * 100, conf: best };
  }
  // Short-window energy of one pitch, body and brightness apart. Brightness fades first, so it shows a key struck again.
  energy(midi) {
    const n = 2048, o = FFT_N - n, f = freqOf(midi + this.tune / 100);
    return [[1, 2], [3, 4, 5]].map(ks => {
      let sum = 0;
      for (const k of ks) {
        const c = 2 * Math.cos(2 * Math.PI * f * k / this.rate); let a = 0, b = 0;
        for (let i = 0; i < n; i++) { const s = this.buf[o + i] * this.hann[i * 4] + c * a - b; b = a; a = s; }
        sum += Math.sqrt(Math.max(0, a * a + b * b - c * a * b));
      }
      return sum;
    });
  }
}
// Decides, frame by frame, which wanted notes were newly struck.
class Judge {
  constructor(h) { this.h = h; this.last = new Map(); this.held = new Map(); this.run = null; this.quiet = 0; this.recent = []; }
  // want: midi numbers still needed. size: how many notes the moment has. Returns {hits, wrong}
  step(now, want, size) {
    const h = this.h, hits = [];
    this.edges = (this.edges || []).filter(e => now - e.at < .16);
    if (this.edges.length && h.edge > 1.08 * Math.max(...this.edges.map(e => e.v))) this.struck = now;
    this.edges.push({ at: now, v: h.edge });
    for (const [m, r] of this.last) {
      if (now - r.at > .13) { r.now = h.energy(m); r.min = r.min.map((v, i) => Math.min(v, r.now[i])); }
    }
    if (!h.loud) { this.run = null; for (const [m, r] of this.last) if (now - r.at > .13) r.min = [0, 0]; return { hits, wrong: null }; }
    const mono = h.mono;
    this.run = mono && this.run && this.run.midi === mono.midi ? { midi: mono.midi, n: this.run.n + 1, since: this.run.since } : mono ? { midi: mono.midi, n: 1, since: now } : null;
    for (const m of want) {
      const r = this.last.get(m);
      if (r && now - r.at <= .13) continue;
      if (r) { // still ringing from before? then ask for a fresh strike, unless it had clearly died away
        const struck = now - (this.struck ?? -9) < .2, [lo, hi] = r.now.map((v, i) => (v - 4 * h.ref) / (r.min[i] + 1e-9));
        if (!(lo > 4 || (struck && (lo > 1.3 || hi > 1.6)))) continue;
      }
      if (size === 1 && !this.recent.includes(m - 12)) { // an octave too low sounds similar: look for its extra partials
        const f = freqOf(m + h.tune / 100);
        if (h.peak(f * 1.5) > .06 * h.max || h.peak(f / 2) > .1 * h.max) if (!this.recent.some(x => (x - m) % 12 && x < m + 8)) continue; else if (mono && mono.midi === m - 12) continue;
      }
      const alone = mono && mono.midi === m && this.run.n >= 2;
      // other notes are ringing: wait until the pitch has stood clear of the hammer noise
      const here = h.present(m); if (!here) this.held.delete(m); else if (!this.held.has(m)) this.held.set(m, now);
      const phantom = mono && mono.midi !== m && now - (this.struck ?? -9) < .3 &&
        (this.recent.includes(mono.midi) || h.peak(freqOf(mono.midi + h.tune / 100)) < .06 * h.max);
      const settled = here && now - this.held.get(m) > .06;
      if (size === 1 ? alone || ((!mono || mono.conf < .88 || phantom) && settled) : alone || settled) { hits.push(m); this.held.delete(m); this.last.set(m, { at: now, min: [1e9, 1e9], now: [0, 0] }); this.recent.push(m); }
    }
    for (const m of this.held.keys()) if (!want.includes(m)) this.held.delete(m);
    this.recent = this.recent.slice(-8);
    let wrong = null;
    const off = m => m === this.run.midi || Math.abs(m - this.run.midi) % 12 === 0;
    if (!hits.length && this.run && this.run.n >= 6 && !this.run.told && mono.conf > .92 && h.present(mono.midi) && h.peak(freqOf(mono.midi + h.tune / 100)) > .3 * h.max && !want.some(off) && !this.recent.some(off)) { this.told = this.told || {}; if (!(now - this.told[this.run.midi] < 1)) { wrong = this.run.midi; this.last.set(wrong, { at: now, min: [1e9, 1e9], now: [0, 0] }); } this.told[this.run.midi] = now; }
    if (hits.length) this.told = {};
    return { hits, wrong };
  }
}
