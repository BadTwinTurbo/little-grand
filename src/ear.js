// ---------- Listening: finds which notes are sounding ----------
const FFT_N = 8192, QUICK_N = 2048;
const STRIKE = .6;
const freqOf = m => 440 * 2 ** ((m - 69) / 12);
class Hearing { // pure signal maths, no browser parts
  constructor(rate) {
    this.rate = rate; this.tune = 0; this.max = 0; this.rms = 0; this.floor = .0005; this.ref = .003; this.mono = null;
    this.re = new Float32Array(FFT_N); this.im = new Float32Array(FFT_N); this.mag = new Float32Array(FFT_N / 4);
    this.hann = Float32Array.from({ length: FFT_N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / FFT_N));
    this.hannQ = Float32Array.from({ length: QUICK_N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / QUICK_N));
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
    this.mono = null;
    if (!this.loud) return;
    this.spectrum(); this.mono = this.single();
  }
  // Loudness of each frequency in the last n samples, written into out
  fft(n, hann, out) {
    const { re, im, buf } = this, o = FFT_N - n;
    for (let i = 0, j = 0; i < n; i++) {
      re[j] = buf[o + i] * hann[i]; im[j] = 0;
      let b = n >> 1; while (j & b) { j ^= b; b >>= 1; } j |= b;
    }
    for (let len = 2; len <= n; len <<= 1) {
      const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
      for (let k = 0, cr = 1, ci = 0; k < h; k++) {
        for (let p = k; p < n; p += len) {
          const q = p + h, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr;
          re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
        }
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
    for (let i = 0; i < out.length; i++) out[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
  }
  spectrum() {
    const { mag } = this; this.fft(FFT_N, this.hann, mag); this.max = 0;
    for (let i = 9, top = Math.min(FFT_N / 2, Math.ceil(4500 / this.rate * FFT_N)); i < top; i++) if (mag[i] > this.max) this.max = mag[i];
  }
  quick() { const out = new Float32Array(260); this.fft(QUICK_N, this.hannQ, out); return out; } // the last 43 ms only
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
}
// Decides, frame by frame, which wanted notes were newly struck, and which struck notes were wrong.
// A strike makes all of a note's overtones jump together. When a held note wavers they drift apart, so it isn't one.
class Judge {
  constructor(h) { this.h = h; this.past = []; this.marks = new Map(); this.held = new Map(); this.run = null; this.recent = []; this.wrongAt = -9; }
  rise(m) { // average jump of the overtones over the last tenth of a second, in doublings
    let best = -9; for (const p of this.refs) best = Math.max(best, this.jump(m, p.mag)); return best;
  }
  jump(m, before) {
    const { h, now } = this, f = freqOf(m + h.tune / 100) * QUICK_N / h.rate, eps = 60 * h.floor + .02 * h.ref * QUICK_N / 4;
    let sum = 0, all = 0, oddSum = 0, odd = 0;
    for (let k = 1, n = m < 52 ? 9 : 6; k <= n; k++) {
      const c = Math.round(f * k * (1 + .0002 * k * k)); if (c > 256) break;
      let a = 0, b = 0; for (let i = c - 1; i <= c + 1; i++) { a = Math.max(a, now[i]); b = Math.max(b, before[i]); }
      if (a < eps && b < eps) continue;
      const w = Math.sqrt(Math.max(a, b)), v = w * Math.max(-1.5, Math.min(2.5, Math.log2((a + eps) / (b + eps))));
      all += w; sum += v; if (k % 2) { odd += w; oddSum += v; }
    }
    // the note an octave up shares every even overtone, so the odd ones have to jump too
    return all && odd ? Math.min(sum / all, oddSum / odd) : 0;
  }
  watch(t) { // notes the moment each pitch jumps
    this.now = this.h.quick();
    while (this.past.length && t - this.past[0].at > .13) this.past.shift();
    this.refs = this.past.filter(p => t - p.at > .038).filter((_, i) => i % 2 === 0); this.past.push({ at: t, mag: this.now });
    if (!this.refs.length) return;
    for (let m = 36; m <= 88; m++) {
      let k = this.marks.get(m); if (!k) this.marks.set(m, k = { strike: -9, used: -9, up: false, top: 0 });
      const r = this.rise(m);
      if (!k.up && r > STRIKE + Math.max(0, Math.min(.4, (m - 66) * .04))) // high notes waver more
        { k.up = true; k.strike = t; k.top = r; } else if (k.up) { k.top = Math.max(k.top, r); if (r < .15) k.up = false; }
    }
  }
  fresh(m, t) { const k = this.marks.get(m); return !!k && k.strike > k.used + .02 && t - k.strike < .6; }
  use(m, t) { const k = this.marks.get(m); if (k) k.used = Math.max(k.strike, t - .02); }
  // want: midi numbers still needed. size: how many notes the moment has. Returns {hits, wrong}
  step(t, want, size) {
    const h = this.h, hits = []; this.watch(t);
    if (!h.loud) { this.run = null; this.held.clear(); return { hits, wrong: null }; }
    const mono = h.mono;
    this.run = mono && this.run && this.run.midi === mono.midi ? { midi: mono.midi, n: this.run.n + 1, since: this.run.since } : mono ? { midi: mono.midi, n: 1, since: t } : null;
    const lately = m => this.recent.some(r => r.m === m && t - r.at < 4);
    for (const m of want) {
      if (!this.fresh(m, t)) {
        // No clear strike, but the tune has plainly moved to this note since the last one. Never used for a repeat.
        const last = this.recent[this.recent.length - 1], moved = this.run && this.run.midi === m && mono.conf > .9 && this.run.n >= 4 && t - this.run.since > .06;
        if (size === 1 && moved && last && last.m !== m && !this.recent.some(r => r.m === m && r.at > last.at - .05) && this.run.since > last.at + .02 && h.present(m)) hits.push(m);
        this.held.delete(m); continue;
      }
      if (size === 1 && !lately(m - 12)) { // an octave too low sounds similar: look for its extra partials
        const f = freqOf(m + h.tune / 100);
        if (h.peak(f * 1.5) > .06 * h.max || h.peak(f / 2) > .1 * h.max) if (!this.recent.some(r => t - r.at < 4 && (r.m - m) % 12 && r.m < m + 8)) continue; else if (mono && mono.midi === m - 12) continue;
      }
      const alone = mono && mono.midi === m && this.run.n >= 2;
      // other notes are ringing: wait until the pitch has stood clear of the hammer noise
      const here = h.present(m); if (!here) this.held.delete(m); else if (!this.held.has(m)) this.held.set(m, t);
      const settled = here && t - this.held.get(m) > .06;
      const phantom = mono && mono.midi !== m && (lately(mono.midi) && !this.fresh(mono.midi, t) || h.peak(freqOf(mono.midi + h.tune / 100)) < .06 * h.max);
      if (size === 1 ? alone || ((!mono || mono.conf < .88 || phantom) && settled) : alone || settled) hits.push(m);
    }
    if (hits.length) {
      const rest = want.filter(m => !hits.includes(m)); // the same strike must not count for anything that comes next
      for (const [m, k] of this.marks) if (!rest.includes(m)) k.used = Math.max(k.used, t + .03);
      for (const m of hits) { this.held.delete(m); this.recent.push({ m, at: t }); }
    }
    this.recent = this.recent.filter(r => t - r.at < 6).slice(-12);
    return { hits, wrong: hits.length ? null : this.stray(t, want) };
  }
  stray(t, want) { // a clearly struck note that isn't asked for
    const h = this.h; if (t - this.wrongAt < .25) return null;
    const kin = (a, b) => (a - b) % 12 === 0 || [19, 28, 31, 34].includes(a - b); // b's overtones include a
    let best = null; const under = [];
    for (let m = 36; m <= 88; m++) {
      if (!this.fresh(m, t) || t - this.marks.get(m).strike < .1 || t - this.marks.get(m).strike > .32 || !h.present(m)) continue;
      if (under.some(u => kin(m, u))) continue; // only an overtone of a lower note
      under.push(m);
      if (this.recent.some(r => r.m === m && t - r.at < (r.bad ? .5 : .3))) continue; // the same press, already counted
      if (want.some(w => kin(m, w) || kin(w, m)) || this.recent.some(r => t - r.at < 2.5 && r.m !== m && kin(m, r.m) && !(this.run && this.run.midi === m))) continue;
      const single = this.run && this.run.midi === m && this.run.n >= 4 && h.mono.conf > .88;
      const f = freqOf(m + h.tune / 100), a = h.peak(f) / h.max;
      if (!(single ? a > .15 : a > .35 && this.marks.get(m).top > STRIKE * 1.5)) continue;
      // neighbours smear into each other: keep the one that jumped the most
      if (!best || (single ? 9 : this.marks.get(m).top) > best.top) best = { m, single, top: single ? 9 : this.marks.get(m).top };
    }
    if (!best) return null;
    this.wrongAt = t; for (let m = best.m - 2; m <= best.m + 2; m++) if (best.single || !want.includes(m)) this.use(m, t); // one strike, one note
    this.recent.push({ m: best.m, at: t, bad: true }); return best.m;
  }
}
