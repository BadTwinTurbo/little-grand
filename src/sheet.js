// ---------- Drawing the music ----------
const PATHS = Object.fromEntries(Object.entries(GLYPHS).map(([k, d]) => [k, new Path2D(d)]));
// a hidden element turns each color variable into a plain color for the canvas
const probe = document.body.appendChild(document.createElement('i')); probe.hidden = true;
const css = n => { probe.style.color = `var(${n})`; return getComputedStyle(probe).color; };
function fitCanvas(cv) {
  const r = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
  return [c, w, h];
}
// o: {pos, hands, state(nt), names, fingers, still, wrong}
function drawSheet(cv, sc, o) {
  const [c, W, H] = fitCanvas(cv); if (!W || !H) return;
  const col = o.col, two = !!sc.hands.L && !!sc.hands.R, only = sc.hands.L && !two ? 'L' : 'R';
  const sp = Math.min(o.still ? 15 : 17, H / (two ? 23 : 14)), S = sp / 250;
  const top = two ? (H - 15 * sp) / 2 : (H - 4 * sp) / 2;
  const base = { R: top + 4 * sp, L: two ? top + 15 * sp : top + 4 * sp }, low = { R: 30, L: 18 };
  const staves = two ? ['R', 'L'] : [only];
  const y = (h, step) => base[h] - (step - low[h]) * sp / 2;
  const glyph = (n, x, yy, k = 1) => { c.save(); c.translate(x, yy); c.scale(S * k, -S * k); c.fill(PATHS[n]); c.restore(); };
  const sig = sc.sig ? 1.4 : 0, left = 12, head = left + (3.6 + sig + 2) * sp;
  const ppb = o.still ? Math.max(3 * sp, (W - head - 3 * sp) / sc.beats) : Math.max(4.4 * sp, 2.5 * sp / sc.minDur);
  const line = o.still ? head + sp : Math.max(head + 2.5 * sp, W * .27), X = b => line + (b - (o.pos || 0)) * ppb;
  const endX = o.still ? Math.min(W - 12, X(sc.beats) + sp) : W;

  c.fillStyle = col.staff;
  for (const h of staves) for (let i = 0; i < 5; i++) c.fillRect(left, base[h] - i * sp - .6, endX - left, 1.2);
  const barTop = base[staves[0]] - 4 * sp, barBot = base[staves[staves.length - 1]];
  if (two) c.fillRect(left, barTop, 1.5, barBot - barTop);
  for (let b = sc.barLen; b <= sc.beats + 1e-6; b += sc.barLen) {
    const x = X(b) - 1.1 * sp, last = b > sc.beats - 1e-6;
    if (x > head - sp && x < W) { c.fillRect(x, barTop, 1.3, barBot - barTop); if (last) c.fillRect(x + 4, barTop, 4, barBot - barTop); }
  }
  if (!o.still) { c.fillStyle = col.now; c.fillRect(line - 1.05 * sp, barTop - 3 * sp, 2.1 * sp, barBot - barTop + 6 * sp); }

  c.save(); c.beginPath(); c.rect(head - sp * .9, 0, W, H); c.clip();
  for (const h of staves) {
    const dim = o.hands && o.hands !== 'B' && o.hands !== h && two;
    for (const it of sc.hands[h]) {
      const x = X(it.beat); if (x < head - 3 * sp || x > W + 3 * sp) continue;
      c.globalAlpha = dim ? .28 : 1;
      if (!it.notes.length) {
        c.fillStyle = col.ink; const m = base[h] - 2 * sp;
        if (it.kind === 'w') c.fillRect(x - .6 * sp, m - sp, 1.3 * sp, .5 * sp);
        else if (it.kind === 'h') c.fillRect(x - .6 * sp, m - .5 * sp, 1.3 * sp, .5 * sp);
        else glyph('rest' + it.kind, x - .5 * sp, base[h]);
        if (it.dot) { c.beginPath(); c.arc(x + 1.2 * sp, m - .5 * sp, .18 * sp, 0, 7); c.fill(); }
        continue;
      }
      const steps = it.notes.map(n => n.step), hi = Math.max(...steps), lo = Math.min(...steps);
      const group = it.beam && it.beam.items.length > 1 ? it.beam : null;
      const pool = group ? group.items.flatMap(i => i.notes.map(n => n.step)) : steps, mid = low[h] + 4;
      const up = Math.max(...pool) - mid <= mid - Math.min(...pool);
      const color = n => { const s = o.state ? o.state(n) : ''; return s === 'hit' ? col.hit : s === 'slip' ? col.slip : s === 'miss' ? col.miss : col[h]; };
      c.fillStyle = c.strokeStyle = col.staff;
      for (let s = low[h] - 2; s >= lo; s -= 2) c.fillRect(x - 1.05 * sp, y(h, s) - .8, 2.1 * sp, 1.6);
      for (let s = low[h] + 10; s <= hi; s += 2) c.fillRect(x - 1.05 * sp, y(h, s) - .8, 2.1 * sp, 1.6);
      for (const n of it.notes) {
        const ny = y(h, n.step), k = color(n); c.fillStyle = c.strokeStyle = k;
        c.beginPath(); c.ellipse(x, ny, .68 * sp, .48 * sp, -.35, 0, 7); c.fill();
        const open = it.kind === 'w' || it.kind === 'h';
        if (open) { c.fillStyle = col.paper; c.beginPath(); c.ellipse(x, ny, .5 * sp, .27 * sp, -.6, 0, 7); c.fill(); }
        c.fillStyle = k;
        if (n.acc) glyph(n.acc, x - (n.acc === 'natural' ? 1.9 : 2.1) * sp, ny + (n.acc === 'flat' ? .4 : .52) * sp);
        if (it.dot) { c.beginPath(); c.arc(x + 1.1 * sp, ny - ((n.step - low[h]) % 2 ? 0 : .5 * sp), .18 * sp, 0, 7); c.fill(); }
        if (o.names && sp > 7) {
          c.font = `700 ${Math.max(10, .95 * sp)}px ${col.font}`; c.textAlign = 'center'; c.fillStyle = k;
          const i = it.notes.indexOf(n); c.fillText(n.label, x, base[h] + (h === 'R' && two ? 3.3 : 3.4) * sp - i * 1.05 * sp);
        }
      }
      let crown = y(h, hi) - .5 * sp; // the top of everything drawn for this note
      if (it.kind !== 'w') {
        const sx = x + (up ? .62 : -.62) * sp, from = y(h, up ? lo : hi);
        let tip = y(h, up ? hi : lo) + (up ? -3.3 : 3.3) * sp;
        if (group) tip = up ? y(h, Math.max(...pool)) - 3 * sp : y(h, Math.min(...pool)) + 3 * sp;
        if (two && h === 'L' && up) tip = Math.max(tip, base.L - 5.4 * sp); // keep clear of the right hand's letters
        if (up) crown = tip;
        c.fillStyle = c.strokeStyle = color(it.notes[0]);
        c.fillRect(sx - .8, Math.min(from, tip), 1.6, Math.abs(tip - from));
        const flags = it.dur < .5 ? 2 : it.dur < 1 ? 1 : 0, dir = up ? 1 : -1;
        if (group) {
          const i = group.items.indexOf(it), nx = group.items[i + 1], pv = group.items[i - 1];
          for (let f = 0; f < flags; f++) {
            const by = tip + dir * f * .75 * sp - (up ? 0 : .45 * sp);
            if (nx && (f === 0 || nx.dur < .5)) c.fillRect(sx - .8, by, (nx.beat - it.beat) * ppb + 1.6, .45 * sp);
            else if (f && !(pv && pv.dur < .5)) c.fillRect(pv ? sx - .9 * sp : sx, by, .9 * sp, .45 * sp);
          }
        } else for (let f = 0; f < flags; f++) {
          const fy = tip + dir * f * .8 * sp;
          c.beginPath(); c.moveTo(sx, fy); c.quadraticCurveTo(sx + .2 * sp, fy + dir * sp, sx + sp, fy + dir * 1.4 * sp);
          c.quadraticCurveTo(sx + 1.1 * sp, fy + dir * 2.2 * sp, sx + .7 * sp, fy + dir * 2.6 * sp);
          c.quadraticCurveTo(sx + 1 * sp, fy + dir * 1.7 * sp, sx, fy + dir * 1 * sp); c.fill();
        }
      }
      const fn = [...it.notes].sort((a, b) => a.midi - b.midi).map(n => n.finger).filter(Boolean).join(' ');
      if (o.fingers && fn && sp > 6) { // always right above its own note, clear of the stem, beam and staff
        c.fillStyle = color(it.notes[0]); c.font = `800 ${Math.max(11, 1.2 * sp)}px ${col.font}`; c.textAlign = 'center';
        c.fillText(fn, x, Math.min(base[h] - 4.5 * sp, crown - .45 * sp));
      }
      c.globalAlpha = 1;
    }
  }
  c.restore();
  c.fillStyle = col.ink;
  for (const h of staves) {
    glyph(h === 'R' ? 'treble' : 'bass', left + .3 * sp, base[h]);
    let x = left + 3.5 * sp;
    if (sc.sig === 1) glyph('sharp', x, y(h, h === 'R' ? 38 : 24) + .52 * sp);
    if (sc.sig === -1) glyph('flat', x, y(h, h === 'R' ? 34 : 20) + .4 * sp);
    x += sig * sp; c.font = `800 ${2.5 * sp}px ${col.font}`; c.textAlign = 'center';
    const [n, d] = sc.time.split('/'); c.fillText(n, x + .8 * sp, base[h] - 2.12 * sp); c.fillText(d, x + .8 * sp, base[h] - .1 * sp);
  }
}

// ---------- On-screen keyboard ----------
const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
class Keys {
  constructor(el, lo, hi, opt = {}) {
    this.el = el; this.opt = opt; this.down = new Map(); el.textContent = ''; el.classList.add('keys');
    while (isBlack(lo)) lo--; while (isBlack(hi)) hi++;
    this.map = new Map(); let n = 0; for (let m = lo; m <= hi; m++) if (!isBlack(m)) n++;
    const w = 100 / n; let i = 0;
    for (let m = lo; m <= hi; m++) {
      const k = document.createElement('div'); k.dataset.m = m;
      if (isBlack(m)) { k.className = 'bk'; k.style.left = (i * w - w * .3) + '%'; k.style.width = w * .6 + '%'; }
      else { k.className = 'wk'; k.style.left = i * w + '%'; k.style.width = w + '%'; i++; }
      const s = document.createElement('span'); k.append(s); this.map.set(m, k); el.append(k);
      if (opt.labels === 'all' ? !isBlack(m) : opt.labels === 'c' ? m % 12 === 0 : false) s.textContent = labelOf(m);
    }
    if (opt.play) {
      el.style.touchAction = 'none';
      const at = e => { const t = document.elementFromPoint(e.clientX, e.clientY), k = t && t.closest && t.closest('[data-m]'); return k && el.contains(k) ? +k.dataset.m : null; };
      const go = (e, m) => { const was = this.down.get(e.pointerId); if (was === m) return; if (was != null) this.press(was, false); this.down.set(e.pointerId, m); if (m != null) { this.press(m, true); opt.play(m); } };
      el.onpointerdown = e => { e.preventDefault(); try { el.releasePointerCapture(e.pointerId); } catch {} go(e, at(e)); };
      el.onpointermove = e => { if (this.down.has(e.pointerId)) go(e, at(e)); };
      const end = e => { const m = this.down.get(e.pointerId); if (m != null) this.press(m, false); this.down.delete(e.pointerId); };
      el.onpointerup = el.onpointercancel = end; el.onpointerleave = e => { if (e.pointerType !== 'touch') end(e); };
      el.oncontextmenu = e => e.preventDefault();
    }
  }
  press(m, on) { this.map.get(m)?.classList.toggle('down', on); }
  flash(m, cls, ms = 260) { const k = this.map.get(m); if (!k) return; k.classList.add(cls); setTimeout(() => k.classList.remove(cls), ms); }
  // notes: [{midi, hand, finger}]
  guide(notes, show) {
    const sig = show ? notes.map(n => n.midi + n.hand).join() : ''; if (sig === this.sig) return; this.sig = sig;
    for (const [m, k] of this.map) { k.classList.remove('gR', 'gL'); if (k.dataset.f) { delete k.dataset.f; } }
    if (show) for (const n of notes) { const k = this.map.get(n.midi); if (k) { k.classList.add('g' + n.hand); if (n.finger) k.dataset.f = n.finger; } }
  }
}
