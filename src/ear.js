// ---------- Listening: finds which notes are sounding ----------
const FFT_N = 8192, QUICK_N = 2048;
const STRIKE = .5, SOFT = .25; // jump needed for a repeat of the same key, and for any other note
const freqOf = m => 440 * 2 ** ((m - 69) / 12);
class Hearing { // pure signal maths, no browser parts
  constructor(rate) {
    this.rate = rate; this.tables = {}; this.tune = 0; this.max = 0; this.rms = 0; this.floor = .0005; this.ref = .003; this.mono = null;
    this.re = new Float32Array(FFT_N); this.im = new Float32Array(FFT_N); this.mag = new Float32Array(FFT_N / 4);
    this.hann = Float32Array.from({ length: FFT_N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / FFT_N));
    this.hannQ = Float32Array.from({ length: QUICK_N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / QUICK_N));
    this.small = new Float32Array(2048);
  }
  feed(raw) {
    // take out rumble and mains hum below the piano notes used here, so they can't mask or delay a note
    const buf = this.buf ||= new Float32Array(FFT_N), a = Math.exp(-2 * Math.PI * 90 / this.rate);
    for (let i = 0, x1 = raw[0], y1 = 0, z1 = 0, y = 0; i < FFT_N; i++) { y = a * (y1 + raw[i] - x1); z1 = a * (z1 + y - y1); x1 = raw[i]; y1 = y; buf[i] = z1; }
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
  turn(n) { // in-place FFT of re/im, with the sines and bit order worked out once per size
    const { re, im } = this, t = this.tables[n] ||= (() => {
      const cos = new Float32Array(n / 2), sin = new Float32Array(n / 2), order = new Uint16Array(n), bits = Math.log2(n);
      for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = -Math.sin(2 * Math.PI * i / n); }
      for (let i = 0; i < n; i++) { let x = i, y = 0; for (let b = 0; b < bits; b++) { y = y << 1 | x & 1; x >>= 1; } order[i] = y; }
      return { cos, sin, order };
    })(), { cos, sin, order } = t;
    for (let i = 0; i < n; i++) { const j = order[i]; if (j > i) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; } }
    for (let h = 1; h < n; h <<= 1) {
      const skip = n / (2 * h);
      for (let p = 0; p < n; p += 2 * h) for (let k = 0, w = 0; k < h; k++, w += skip) {
        const a = p + k, q = a + h, c = cos[w], d = sin[w], xr = re[q] * c - im[q] * d, xi = re[q] * d + im[q] * c;
        re[q] = re[a] - xr; im[q] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
  }
  // Loudness of each frequency in n samples ending `back` samples ago, written into out
  fft(n, hann, out, back = 0) {
    const { re, im, buf } = this, o = FFT_N - n - back;
    for (let i = 0; i < n; i++) { re[i] = buf[o + i] * hann[i]; im[i] = 0; }
    this.turn(n);
    for (let i = 0; i < out.length; i++) out[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
  }
  spectrum() {
    const { mag } = this; this.fft(FFT_N, this.hann, mag); this.max = 0;
    for (let i = 9, top = Math.min(FFT_N / 2, Math.ceil(4500 / this.rate * FFT_N)); i < top; i++) if (mag[i] > this.max) this.max = mag[i];
  }
  quick(out, back) { this.fft(QUICK_N, this.hannQ, out, back); return out; } // 43 ms only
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
    const maxLag = Math.floor(r / 62), nsdf = this.nsdf ||= new Float32Array(maxLag + 1);
    const { re, im } = this; re.fill(0, 0, 2 * n); im.fill(0, 0, 2 * n); re.set(x); this.turn(2 * n);
    for (let i = 0; i < 2 * n; i++) { re[i] = re[i] * re[i] + im[i] * im[i]; im[i] = 0; }
    this.turn(2 * n); // re now holds how well the sound matches itself at each delay
    let pow = 0; for (let i = 0; i < n; i++) pow += 2 * x[i] * x[i];
    for (let t = 0; t <= maxLag; t++) {
      nsdf[t] = pow > 0 ? 2 * re[t] / (2 * n) / pow : 0;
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
  constructor(h) { this.h = h; this.past = []; this.pool = Array.from({ length: 8 }, () => new Float32Array(260)); this.seen = null; this.gap = .017; this.marks = new Map(); this.held = new Map(); this.run = null; this.recent = []; this.wrongAt = -9; }
  bins(m) { // where this note's overtones fall
    const { h } = this; if (this.tuned !== h.tune) { this.tuned = h.tune; this.where = {}; }
    return this.where[m] ||= Array.from({ length: m < 52 ? 9 : 6 }, (_, i) => Math.round(freqOf(m + h.tune / 100) * QUICK_N / h.rate * (i + 1) * (1 + .0002 * (i + 1) ** 2))).filter(c => c < 257);
  }
  rise(m) { // average jump of the overtones over the last tenth of a second, in doublings
    let best = -9; for (const p of this.refs) best = Math.max(best, this.jump(m, p.mag)); return best;
  }
  jump(m, before) {
    const { h, now } = this, at = this.bins(m), eps = 60 * h.floor + 10 * h.ref; let sum = 0, all = 0, oddSum = 0, odd = 0; this.heard = 0;
    for (let k = 0; k < at.length; k++) {
      const c = at[k], a = Math.max(now[c - 1], now[c], now[c + 1]), b = Math.max(before[c - 1], before[c], before[c + 1]);
      if (a < eps && b < eps) continue;
      const w = Math.sqrt(Math.max(a, b)), v = w * Math.max(-1.5, Math.min(2.5, Math.log2((a + eps) / (b + eps))));
      this.heard++; all += w; sum += v; if (k % 2 === 0) { odd += w; oddSum += v; }
    }
    // the note an octave up shares every even overtone, so the odd ones have to jump too
    return all && odd ? Math.min(sum / all, oddSum / odd) : 0;
  }
  // Notes the moment each pitch jumps. A slow iPad looks only a few times a second, so go back through
  // the sound since the last look in small steps: what counts as a strike must not depend on its speed.
  watch(t) {
    const since = this.seen == null ? .125 : Math.min(.125, t - this.seen), n = Math.max(1, Math.min(5, Math.round(since / .025))); this.seen = t;
    for (let i = n - 1; i >= 0; i--) this.look(t - i * since / n, Math.round(i * since / n * this.h.rate));
  }
  look(t, back) {
    while (this.past.length && (t - this.past[0].at > .13 || this.past.length > 7)) this.pool.push(this.past.shift().mag);
    this.now = this.h.quick(this.pool.pop() || new Float32Array(260), back);
    const old = this.past.filter(p => t - p.at > .038); this.refs = old.length > 2 ? [old[0], old[old.length >> 1], old[old.length - 1]] : old;
    this.past.push({ at: t, mag: this.now });
    if (!this.refs.length) return;
    for (let m = 36; m <= 88; m++) {
      let k = this.marks.get(m); if (!k) this.marks.set(m, k = { strike: -9, used: -9, up: false, top: 0, soft: -9, low: 9 });
      const r = this.rise(m), high = Math.max(0, Math.min(.4, (m - 66) * .04)); // high notes waver more
      k.low = Math.min(k.low, r); if (r > SOFT + high / 2 && r - k.low > .2) { k.soft = t; k.low = r; } // only where a jump begins
      if (!k.up && r > STRIKE + high) { k.up = true; k.strike = t; k.top = r; k.rich = this.heard > 2 || m > 76; } else if (k.up) { k.top = Math.max(k.top, r); if (r < Math.max(.15, k.top * .15)) k.up = false; }
    }
  }
  fresh(m, t) { const k = this.marks.get(m); return !!k && k.strike > k.used + .02 && t - k.strike < .6; }
  use(m, t) { const k = this.marks.get(m); if (k) k.used = Math.max(k.strike, t - .02); }
  // want: midi numbers still needed. size: how many notes the moment has. Returns {hits, wrong}
  step(t, want, size) {
    const h = this.h, hits = []; this.gap = this.seen == null ? .017 : t - this.seen; this.watch(t); const slow = this.gap > .045;
    if (!h.loud) { this.run = null; this.held.clear(); return { hits, wrong: null }; }
    const mono = h.mono;
    this.run = mono && this.run && this.run.midi === mono.midi ? { midi: mono.midi, n: this.run.n + 1, since: this.run.since } : mono ? { midi: mono.midi, n: 1, since: t } : null;
    const lately = m => this.recent.some(r => r.m === m && t - r.at < 4);
    for (const m of want) {
      // A repeat has to be a clear new strike. Any other note only needs some sign of one.
      const lastAt = this.recent.length ? this.recent[this.recent.length - 1].at : -9, repeat = this.recent.some(r => r.m === m && r.at > lastAt - .25);
      const k = this.marks.get(m), soft = !repeat && k && k.soft > k.used + (this.recent.some(r => r.at > lastAt - .25 && [12, 19, 24, 28, 31].includes(m - r.m)) ? .3 : .07) && t - k.soft < .5;
      const firm = this.fresh(m, t) && !(repeat && k.strike < lastAt + .09); // the same press can't count twice
      if (!soft && !firm) {
        // No clear strike, but the tune has plainly moved to this note since the last one. Never used for a repeat.
        const last = this.recent[this.recent.length - 1], moved = this.run && this.run.midi === m && mono.conf > .9 && this.run.n >= (slow ? 2 : 4) && t - this.run.since > .06;
        if (size === 1 && moved && !last && t - this.run.since > .2 && h.present(m)) hits.push(m); // the very first note
        else if (size === 1 && moved && last && last.m !== m && !this.recent.some(r => r.m === m && r.at > last.at - .05) && this.run.since > last.at + .02 && h.present(m)) hits.push(m);
        this.held.delete(m); continue;
      }
      if (size === 1 && !lately(m - 12)) { // an octave too low sounds similar: look for its extra partials
        const f = freqOf(m + h.tune / 100);
        if (h.peak(f * 1.5) > .06 * h.max || h.peak(f / 2) > .1 * h.max) if (!this.recent.some(r => t - r.at < 4 && (r.m - m) % 12 && r.m < m + 8)) continue; else if (mono && mono.midi === m - 12) continue;
      }
      const alone = mono && mono.midi === m && (this.run.n >= 2 || slow && mono.conf > .9);
      // other notes are ringing: wait until the pitch has stood clear of the hammer noise
      const here = h.present(m); if (!here) this.held.delete(m); else if (!this.held.has(m)) this.held.set(m, t);
      const settled = here && t - this.held.get(m) > .06;
      const phantom = mono && mono.midi !== m && (lately(mono.midi) && !this.fresh(mono.midi, t) || h.peak(freqOf(mono.midi + h.tune / 100)) < .06 * h.max);
      if (size === 1 ? alone || (firm && (!mono || mono.conf < .88 || phantom) && settled) : alone || settled) hits.push(m);
    }
    // Right letter, another octave (or the low overtones fooled the ear): accept it and say so.
    let octave = 0; const steady = this.run && this.run.n >= (slow ? 2 : 4) && t - this.run.since > .1 && mono.conf > .9;
    if (!hits.length && size === 1 && want.length && steady && mono.midi !== want[0] && (mono.midi - want[0]) % 12 === 0 && this.fresh(mono.midi, t) && h.present(mono.midi)) { hits.push(want[0]); octave = (mono.midi - want[0]) / 12; }
    // The mic plainly shows the wanted note and it isn't left over from before: that is enough, strike or no strike.
    if (!hits.length && size === 1 && want.length && steady && mono.midi === want[0] && t - this.run.since > .2) {
      const lastAt = this.recent.length ? this.recent[this.recent.length - 1].at : -9;
      if (!this.recent.some(r => r.m === want[0] && r.at > lastAt - .25) && this.run.since > lastAt) hits.push(want[0]);
    }
    if (hits.length) {
      const rest = want.filter(m => !hits.includes(m)); // the same strike must not count for anything that comes next
      for (const [m, k] of this.marks) if (!rest.includes(m)) k.used = Math.max(k.used, t + .03);
      for (const m of hits) { this.held.delete(m); this.recent.push({ m, at: t }); }
    }
    this.recent = this.recent.filter(r => t - r.at < 6).slice(-12);
    return { hits, octave, wrong: hits.length ? null : this.stray(t, want) };
  }
  // A wrong note is only ever the one note the mic label shows, held steadily and newly struck, and never the
  // letter being asked for. Anything less certain is let go: a false alarm is worse than a missed slip.
  stray(t, want) {
    const h = this.h, r = this.run; if (!r || t - this.wrongAt < .25 || h.mono.conf < .9) return null;
    if (r.n < (this.gap > .045 ? 2 : 4) || t - r.since < .1) return null;
    const m = r.midi, kin = (a, b) => (a - b) % 12 === 0 || [19, 28, 31, 34].includes(a - b); // b's overtones include a
    if (m < 36 || m > 88 || !this.fresh(m, t) || !this.marks.get(m).rich) return null;
    if (want.some(w => (m - w) % 12 === 0) || this.recent.some(x => x.m === m && t - x.at < (x.bad ? .5 : .3))) return null;
    if (this.recent.some(x => t - x.at < 2.5 && x.m < m && kin(m, x.m)) || !h.present(m) || h.peak(freqOf(m + h.tune / 100)) < .15 * h.max) return null;
    this.wrongAt = t; const at = this.marks.get(m).strike + .1; // one strike, one note; but a quick correction after it still counts
    for (let i = m - 2; i <= m + 2; i++) { const k = this.marks.get(i); if (k) k.used = Math.max(k.used, at); }
    this.recent.push({ m, at: t, bad: true }); return m;
  }
}
