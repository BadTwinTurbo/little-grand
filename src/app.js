// ---------- Saved progress ----------
const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let save = { v: 0, lessons: {}, steps: {}, songs: {}, tips: {}, days: {}, input: '', names: true, fingers: true, guide: true, tune: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem('little-grand') || '{}') }; } catch {}
// Version 1 scored out of three stars. Bring those up to five, once.
const isPlay = k => { const [id, i] = k.split('-'), s = COURSE.flatMap(u => u.lessons).find(l => l.id === id)?.steps[i]; return !!s && !!(s.ex || s.song); };
function toFive(o) {
  const up = (m, only) => Object.fromEntries(Object.entries(m || {}).map(([k, n]) => [k, only && !isPlay(k) ? n : [0, 2, 4, 5][n] ?? n]));
  return (o.v || 0) >= 2 ? o : { ...o, v: 2, lessons: up(o.lessons), songs: up(o.songs), steps: up(o.steps, true) };
}
// Tips saved by earlier versions used the British spelling.
const spell = tips => Object.fromEntries(Object.entries(tips || {}).map(([k, v]) => [k, v.map(t => t.replace(/Practise/g, 'Practice'))]));
save = toFive(save); save.tips = spell(save.tips);
let cloud = null, cloudReady = false, cloudBusy = false, cloudDirty = false;
const maxMerge = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, +b[k] || 0); return o; };
function persist() { try { localStorage.setItem('little-grand', JSON.stringify(save)); } catch {} cloudDirty = true; pushCloud(); }
async function pushCloud() {
  if (!cloudReady || cloudBusy || !cloudDirty) return;
  cloudBusy = true; cloudDirty = false;
  try { await cloud.set({ v: 2, tips: save.tips, lessons: save.lessons, steps: save.steps, songs: save.songs, days: save.days }); } catch { cloudDirty = true; }
  cloudBusy = false; if (cloudDirty) setTimeout(pushCloud, 15000);
}
async function openCloud() {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
    if (!db || !user) return;
    cloud = db.doc(`data/users/${await user.id()}/progress`);
    const got = await cloud.get(); if (got.metadata?.fromCache) { setTimeout(openCloud, 15000); return; }
    const d = got.exists ? toFive(got.data()) : {}; save.tips = { ...spell(d.tips), ...save.tips };
    for (const k of ['lessons', 'steps', 'songs', 'days']) save[k] = maxMerge(d[k], save[k]);
    cloudReady = true; persist(); renderHome();
  } catch { setTimeout(openCloud, 30000); }
}
const LESSONS = COURSE.flatMap(u => u.lessons), songOf = id => SONGS.find(s => s.id === id);
// Each finished step is kept as "lesson-step": best stars. A finished lesson counts as having every step done.
const stepDone = (l, i) => save.steps[`${l.id}-${i}`] || (save.lessons[l.id] ? 1 : 0);
const markStep = (l, i, st) => { const k = `${l.id}-${i}`; save.steps[k] = Math.max(save.steps[k] || 0, st); persist(); };
const isRead = s => !s.ex && !s.song; // an explanation: reading it earns full marks
const stepStars = (l, i) => { const n = save.steps[`${l.id}-${i}`] || 0; return isRead(l.steps[i]) ? (stepDone(l, i) ? 5 : 0) : n; };
const firstLeft = l => l.steps.findIndex((_, i) => !stepDone(l, i));
const nextLesson = () => LESSONS.find(l => !save.lessons[l.id]) || LESSONS[LESSONS.length - 1];
function streak() { let n = 0; const d = new Date(); const key = () => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; if (!save.days[key()]) d.setDate(d.getDate() - 1); while (save.days[key()]) { n++; d.setDate(d.getDate() - 1); } return n; }

// ---------- Installed on the iPad ----------
async function keepOffline() {
  const home = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  $('#install').hidden = !!home; navigator.storage?.persist?.().catch(() => {});
  if (!('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
    if (home && !save.kept) { save.kept = true; persist(); toast('Saved on this iPad. Little Grand now works without internet.'); }
  } catch {}
}

// ---------- Home ----------
const star = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>`;
const stars = n => `<span class="stars" role="img" aria-label="${n} of 5 stars">${[1, 2, 3, 4, 5].map(i => star(i <= n)).join('')}</span>`;
let level = 0;
function renderHome() {
  const nx = nextLesson(), started = Object.keys(save.lessons).length;
  const at = Math.max(0, firstLeft(nx)), going = at > 0;
  $('#go').textContent = started || going ? 'Continue' : 'Start lesson 1';
  $('#nextname').textContent = `Lesson ${LESSONS.indexOf(nx) + 1}: ${nx.title}${going ? `, step ${at + 1} of ${nx.steps.length}` : ''}`;
  const s = streak(), mins = Math.round((save.days[today()] || 0) / 60);
  $('#stat').textContent = started || s ? `${s} day${s === 1 ? '' : 's'} in a row, ${mins} min today` : 'About five minutes, on a real piano or on the screen.';
  $('#units').innerHTML = COURSE.map(u => `<section class="unit"><header><h3>${u.name}</h3><p>${u.about}</p></header><ol>${u.lessons.map(l => {
    const i = LESSONS.indexOf(l), st = save.lessons[l.id] || 0, n = l.steps.filter((_, i) => stepDone(l, i)).length;
    return `<li><button data-lesson="${l.id}" class="${l === nx ? 'next' : ''}"><b>${i + 1}</b><span>${l.title}</span>${st ? stars(st) : n ? `<i>${n} of ${l.steps.length} steps</i>` : l === nx ? '<i>Up next</i>' : ''}</button></li>`;
  }).join('')}</ol></section>`).join('');
  $('#songs').innerHTML = SONGS.filter(s => !level || Math.min(4, s.level) === level).map(s => `<li><button data-song="${s.id}"><span><strong>${s.title}</strong><small>${s.by}</small></span><em>${['', 'First tunes', 'Easy', 'Medium', 'Harder', 'Challenge'][s.level]}</em>${stars(save.songs[s.id] || 0)}</button></li>`).join('');
  document.querySelectorAll('#levels button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.level === level));
  $('#inmic').setAttribute('aria-pressed', save.input === 'mic'); $('#intouch').setAttribute('aria-pressed', save.input !== 'mic');
}

// ---------- Choosing an input ----------
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 5200); }
async function useInput(kind) {
  save.input = kind; persist(); renderHome();
  if (kind === 'mic') { Sound.on(true); return await micOn(); }
  Mic.stop(); Sound.on(false); return true;
}
async function micOn() {
  try { await Mic.start(); return true; } catch (e) {
    // Not saved here: allowing the microphone can reload the page, and the choice should survive that.
    save.input = 'touch'; renderHome(); Sound.on(false);
    toast(e.name === 'NotFoundError' ? 'No microphone found, so you’re using the keys on screen.' : INSTALLED ? 'The microphone is blocked. Close the app, open it again and tap Allow, or look in Settings, Safari, Microphone. For now, use the keys on screen.' : 'The microphone is off for this page. Open it in Safari and allow the microphone to use a real piano. For now, use the keys on screen.');
    return false;
  }
}
const askInput = () => new Promise(res => {
  if (save.input) return res();
  const d = $('#ask'); d.showModal();
  d.onclick = async e => { const k = e.target.closest('[data-in]')?.dataset.in; if (!k) return; d.close(); await useInput(k); res(); };
  d.oncancel = () => { save.input = 'touch'; res(); };
});

// ---------- Player ----------
const P = { on: false };
const palette = () => ({ ink: css('--ink'), soft: css('--soft'), staff: css('--staff'), paper: css('--paper'), now: css('--now'), hit: css('--hit'), slip: css('--bad'), miss: css('--miss'), R: css('--right'), L: css('--left'), font: getComputedStyle(document.body).fontFamily });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { P.col = palette(); });
new MutationObserver(() => { P.col = palette(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

function openPlayer(src, o) { // o: {hands, timed, title, tip, done(result), quit()}
  P.src = src; P.sc = compile(src); P.o = o; P.on = true;
  const both = P.sc.hands.R && P.sc.hands.L;
  P.hands = both ? (o.hands || 'B') : P.sc.hands.R ? 'R' : 'L'; P.timed = !!o.timed; P.rate = P.timed ? .8 : 1; P.col = palette();
  $('#player').hidden = false; $('#card').hidden = true; $('#hands').hidden = !both; $('#ptitle').textContent = o.title || src.title; $('#rate').value = P.rate * 100;
  const all = P.sc.items.flatMap(i => i.notes.map(n => n.midi)), narrow = innerWidth < 620;
  let lo = Math.min(...all), hi = Math.max(...all); lo -= lo % 12; hi += 11 - hi % 12;
  const want = narrow ? 12 : 24; if (hi - lo + 1 < want) { if (lo >= 60) hi += 12; else hi += 12; } if (hi > 96) hi = 96;
  if (narrow && hi - lo > 23) { lo = Math.min(...all); hi = Math.max(...all); }
  P.keys = new Keys($('#pkeys'), lo, hi, { play: m => { Sound.on(save.input === 'mic'); Sound.play(m); P.touched = performance.now(); noteOn(m, 'touch'); }, labels: save.names ? 'all' : 'c' });
  Sound.on(save.input === 'mic'); Sound.warm(all);
  reset(); if (!P.raf) P.raf = requestAnimationFrame(frame);
}
function reset(from = 0) {
  Sound.hush(); P.evs = eventsFor(P.sc, P.hands); P.i = Math.max(0, P.evs.findIndex(e => e.beat >= from - 1e-6)); P.first = P.i;
  P.pos = P.evs[P.i].beat; P.run = false; P.demo = false; P.over = false; P.wrong = 0; P.hits = 0; P.log = []; P.late = []; P.times = []; P.slips = new Set(); P.ahead = null; P.unheard = 0; P.saw = -1; P.ringing = P.pos; P.state = new Map(); P.began = null; P.sched = [];
  if (Mic.judge) Mic.judge = new Judge(Mic.hear);
  controls();
  say(P.o.tip || (P.timed ? 'Press Start. You get one bar of clicks first.' : 'Press Start, then play the first note. The music waits for you.'));
}
function controls() {
  $('#start').textContent = P.run ? 'Pause' : P.began != null ? 'Resume' : 'Start'; $('#start').classList.toggle('big', !P.run); $('#listen').textContent = P.demo ? 'Stop' : 'Listen';
  $('#mwait').setAttribute('aria-pressed', !P.timed); $('#mtime').setAttribute('aria-pressed', P.timed);
  for (const b of $('#hands').children) b.setAttribute('aria-pressed', b.dataset.h === P.hands);
  for (const k of ['names', 'fingers', 'guide']) $('#o' + k).setAttribute('aria-pressed', save[k]);
  $('#ratev').textContent = `${Math.round(P.src.bpm * P.rate)} beats a minute`;
}
let sayT; function say(t, cls = '') { const e = $('#say'); clearTimeout(sayT); if (cls === 'bad') sayT = setTimeout(() => { if (P.run && !P.timed && need(P.evs[P.i]).length) say(`Next: ${need(P.evs[P.i]).map(n => n.nt.label).join(' and ')}`); }, 2500); if (e.textContent !== t) e.textContent = t; e.className = cls; }
async function start() {
  if (P.run || P.demo) return pause();
  Sound.on(save.input === 'mic');
  if (save.input === 'mic' && !await micOn()) controls();
  if (P.over) reset();
  P.run = true; if (P.began == null) P.began = P.pos; begin(); controls(); if (!P.timed) say('Your turn');
}
function begin() { // sets the clock and lines up clicks and any part the app plays
  const spb = 60 / (P.src.bpm * P.rate), lead = P.timed || P.demo ? (P.demo ? .5 : Math.max(P.sc.barLen, 3)) : 0;
  P.spb = spb; P.t0 = Sound.now + .15 + lead * spb - P.pos * spb; P.tickAt = P.demo ? 1e9 : Math.ceil(P.pos - lead - 1e-6); P.cue = P.pos - 1e-6;
}
function pause() { const wasDemo = P.demo; P.run = P.demo = false; Sound.hush(); if (wasDemo) reset(P.listenFrom); else { controls(); say('Paused'); } }
function listen() {
  if (P.demo) return pause(); if (P.over) reset(); if (P.run) pause();
  Sound.on(save.input === 'mic'); P.listenFrom = P.evs[Math.min(P.i, P.evs.length - 1)].beat; P.pos = P.listenFrom; P.demo = true; begin(); controls(); say('Listen first');
}
const stateOf = n => P.state.get(n) || '';
const need = ev => ev ? ev.notes.filter(n => !stateOf(n.nt)) : [];
// The mic can miss a note. If the player has gone on and what they play fits the music further along, go with them,
// rather than calling every right note wrong. One matching note is only a hint; two in a row settle it.
function catchUp(m) {
  const fits = i => P.evs[i] && P.evs[i].notes.some(n => n.midi === m);
  const a = P.ahead;
  if (a && a.i === P.i && fits(a.next)) {
    for (let i = P.i; i <= a.next; i++) for (const n of P.evs[i].notes) if (!stateOf(n.nt)) { const heard = i > P.i + a.gap - 1; P.state.set(n.nt, heard ? 'hit' : 'miss'); if (heard) P.hits++; else P.unheard++; }
    P.i = a.next + 1; P.ahead = null; P.keys.flash(m, 'good'); say('Caught up with you', 'good'); if (P.i >= P.evs.length) setTimeout(finish, 700);
    return true;
  }
  P.ahead = null;
  for (const gap of [1, 2]) if (fits(P.i + gap)) { P.ahead = { i: P.i, gap, m, next: P.i + gap + 1, heard: P.saw === P.i }; say(`Heard ${labelOf(m)}. Still listening for ${need(P.evs[P.i]).map(n => n.nt.label).join(' and ')}`); return P.i + gap + 1 < P.evs.length; }
  return false;
}
function noteOn(m, via, octave = 0) {
  if (!P.on || P.demo) return;
  if (!P.run) return;
  if (P.timed) {
    const b = P.pos - (via === 'mic' ? .1 / P.spb : 0), win = Math.min(.45, .3 / P.spb * 1);
    let best = null;
    for (const ev of P.evs) { const d = Math.abs(ev.beat - b); if (d > win) continue; const n = ev.notes.find(n => n.midi === m && !stateOf(n.nt)); if (n && (!best || d < best.d)) best = { d, n, late: b - ev.beat }; }
    if (best) { P.state.set(best.n.nt, 'hit'); P.hits++; P.late.push(best.late * P.spb); P.keys.flash(m, 'good'); say(best.d * P.spb < .11 ? 'On the beat' : best.late > 0 ? 'A little late' : 'A little early', 'good'); }
    else if (P.pos > P.began - win) {
      // the right note, only very early or late, already costs a missed note: don't charge for it twice
      if (P.evs.some(ev => Math.abs(ev.beat - b) * P.spb < .9 && ev.notes.some(n => n.midi === m && stateOf(n.nt) !== 'hit'))) return;
      const near = P.evs.reduce((x, y) => Math.abs(y.beat - b) < Math.abs(x.beat - b) ? y : x);
      P.wrong++; P.keys.flash(m, 'bad'); slip(near, m); say(`That was ${labelOf(m)}`, 'bad');
    }
    return;
  }
  const ev = P.evs[P.i]; if (!ev) return;
  const ns = ev.notes.filter(n => n.midi === m && !stateOf(n.nt));
  if (ns.length) {
    // They came back to this note. If the mic never showed it before the other one, that was a real slip.
    if (P.ahead?.i === P.i && !P.ahead.heard) { P.wrong++; slip(ev, P.ahead.m); }
    P.ahead = null; ns.forEach(n => P.state.set(n.nt, P.slips.has(n) ? 'slip' : 'hit')); P.hits += ns.length; P.keys.flash(m, 'good');
    if (!need(ev).length) { P.times[P.i] = performance.now() / 1000; P.i++; say(octave ? `Right letter. Try it ${Math.abs(octave) > 1 ? 'two octaves' : 'one octave'} ${octave < 0 ? 'higher' : 'lower'}` : `Yes, ${ev.notes.map(n => n.nt.label).join(' and ')}`, 'good'); if (P.i >= P.evs.length) setTimeout(finish, 700); }
  } else if (!ev.notes.some(n => n.midi === m)) {
    // Already on the note after a repeated one? Then the repeat was played and not heard. Catch up instead of calling this wrong.
    if (via === 'mic' && catchUp(m)) return;
    const was = P.evs[P.i - 1], next = P.evs[P.i + 1], one = e => e && e.notes.length === 1 && e.notes[0].midi;
    if (via === 'mic' && one(ev) && one(ev) === one(was) && one(next) === m) { noteOn(one(ev), 'mic'); return noteOn(m, 'mic'); }
    P.wrong++; P.keys.flash(m, 'bad', 420); slip(ev, m);
    const w = need(ev).sort((a, b) => a.midi - b.midi)[0];
    if (w) say(m === w.midi - 12 || m === w.midi + 12 ? `Right note, wrong place: play ${w.nt.label} one octave ${m < w.midi ? 'higher' : 'lower'}` : `That was ${labelOf(m)}. Look for ${w.nt.label}, ${m < w.midi ? 'to the right' : 'to the left'}`, 'bad');
  }
}
// Remember what went wrong and where, for the marks on the music and the advice afterwards.
function slip(ev, m) {
  const n = ev.notes.filter(n => !stateOf(n.nt) || P.timed).sort((a, b) => Math.abs(a.midi - m) - Math.abs(b.midi - m))[0]; if (!n) return;
  P.slips.add(n); P.log.push({ want: n.nt.label, midi: n.midi, got: labelOf(m), gm: m, bar: n.it.bar + 1, hand: n.it.hand });
}
const most = (list, key) => { const c = new Map(); for (const x of list) { const k = key(x); if (!c.has(k)) c.set(k, []); c.get(k).push(x); } return [...c.values()].sort((a, b) => b.length - a.length)[0] || []; };
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
function coach() { // up to three things to work on, most useful first
  const out = [], all = P.evs.filter(e => e.beat >= P.began - 1e-6), notes = all.flatMap(e => e.notes), hand = { R: 'right', L: 'left' };
  const missed = P.timed ? notes.filter(n => stateOf(n.nt) === 'miss') : [];
  const mix = most(P.log, x => x.want + x.got);
  if (mix.length) { const x = mix[0]; out.push(`${mix.length > 1 ? `Tell ${x.want} and ${x.got} apart. You played ${x.got} where the music has ${x.want} ${times(mix.length)}, first in bar ${x.bar}.` : `In bar ${x.bar} you played ${x.got}, but the music has ${x.want}.`} ${x.want} is ${x.gm > x.midi ? 'to the left of' : 'to the right of'} where you landed.`); }
  const spots = [...P.log.map(x => x.bar), ...missed.map(n => n.it.bar + 1)], worst = most(spots, x => x);
  const swamped = missed.length > notes.length * .3;
  if (!swamped && worst.length > 1 && (!mix.length || worst.length > mix.length)) out.push(`Bar ${worst[0]} was the hardest part, with ${worst.length} slips. Use the Bar buttons to go to it, and repeat just that bar slowly.`);
  if (P.hands === 'B') {
    const rate = h => { const t = notes.filter(n => n.it.hand === h).length; return t ? (P.log.filter(x => x.hand === h).length + missed.filter(n => n.it.hand === h).length) / t : 0; }, r = rate('R'), l = rate('L');
    if (Math.max(r, l) > .08 && Math.max(r, l) > 1.6 * Math.min(r, l)) { const h = l > r ? 'L' : 'R'; out.push(`Your ${hand[h]} hand needs more time. Practice it by itself, then put both hands back together.`); }
  }
  if (P.timed) {
    if (P.late.length > 5) { const a = P.late.reduce((x, y) => x + y, 0) / P.late.length; if (Math.abs(a) > .085) out.push(a > 0 ? 'You were often a little behind the beat. Look one note ahead, so your finger is ready before the click.' : 'You were often ahead of the beat. Count aloud with the clicks and hold long notes for their full length.'); }
    if (missed.length > notes.length * .2) out.unshift(`Too many notes went by to keep up (${missed.length} of ${notes.length}). Bring the tempo down until you catch nearly all of them, then speed up a little at a time.`);
  } else {
    const gaps = []; for (let i = P.first + 1; i < P.evs.length; i++) if (P.times[i] && P.times[i - 1]) gaps.push({ i, pace: (P.times[i] - P.times[i - 1]) / Math.max(.5, P.evs[i].beat - P.evs[i - 1].beat), wait: P.times[i] - P.times[i - 1] });
    const mid = gaps.map(g => g.pace).sort((a, b) => a - b)[gaps.length >> 1], slow = gaps.filter(g => g.pace > 2.4 * mid && g.wait > 1.5 && !P.evs[g.i].notes.some(n => P.slips.has(n))).sort((a, b) => b.wait - a.wait)[0];
    if (slow) { const n = P.evs[slow.i].notes[0]; out.push(`You stopped to find ${n.nt.label} in bar ${n.it.bar + 1}. Go back and forth between it and the note before, until your hand knows the way.`); }
  }
  return out.slice(0, 3);
}
let lastT = 0;
function frame(ts) {
  P.raf = 0; if (!P.on) return; P.raf = requestAnimationFrame(frame);
  const dt = Math.min(.1, (ts - lastT) / 1000); lastT = ts;
  if (P.run && !P.over) { const k = today(); save.days[k] = (save.days[k] || 0) + dt; }
  if ((P.run && P.timed) || P.demo) {
    P.pos = (Sound.now - P.t0) / P.spb;
    const ahead = P.pos + .12 / P.spb;
    while (P.tickAt <= ahead && P.tickAt < P.sc.beats) { Sound.tick(P.t0 + P.tickAt * P.spb, Math.abs(P.tickAt / P.sc.barLen % 1) < 1e-6); P.tickAt++; }
    // the app plays everything in a demo, or the other hand when keys are on screen
    if (P.demo || (P.hands !== 'B' && save.input !== 'mic')) for (const it of P.sc.items) if (it.beat > P.cue && it.beat <= ahead && it.notes.length && (P.demo ? P.hands === 'B' || it.hand === P.hands : it.hand !== P.hands))
      for (const n of it.notes) Sound.play(n.midi, P.t0 + it.beat * P.spb, it.dur * P.spb * .95, P.demo ? .8 : .45);
    P.cue = Math.max(P.cue, ahead);
    if (P.demo) { for (const e of P.evs) if (e.beat <= P.pos && e.beat > P.pos - .2) for (const n of e.notes) if (!P.sched.includes(n)) { P.sched.push(n); P.keys.flash(n.midi, 'g' + n.it.hand, n.it.dur * P.spb * 850); } }
    else {
      if (P.pos < P.began) { const left = Math.ceil(P.began - P.pos - 1e-6); say(`Ready: ${left}`); }
      const late = Math.min(.45, .3 / P.spb) + (save.input === 'mic' ? .15 / P.spb : 0);
      for (const e of P.evs) if (e.beat >= P.began - 1e-6 && e.beat < P.pos - late) for (const n of e.notes) if (!stateOf(n.nt)) P.state.set(n.nt, 'miss');
    }
    if (P.pos > P.sc.beats + .3) { if (P.demo) pause(); else finish(); }
  } else if (!P.timed && P.run) {
    const to = P.i < P.evs.length ? P.evs[P.i].beat : P.sc.beats; P.pos = Math.abs(to - P.pos) < .004 ? to : P.pos + (to - P.pos) * Math.min(1, dt * 9);
  }
  const meter = $('#mic'); meter.hidden = save.input !== 'mic';
  if (Mic.on && save.input === 'mic') {
    Mic.feed(); const h = Mic.hear; $('#lvl').style.transform = `scaleX(${Mic.level})`;
    const m = h.mono && h.mono.conf > .9 ? labelOf(h.mono.midi) : ''; if (m) $('#heard').textContent = m;
    if (P.run && !P.demo && !P.over && performance.now() - (P.touched || -999) > 500) {
      let want, size;
      if (P.timed) {
        const b = P.pos - .1 / P.spb, win = Math.min(.45, .3 / P.spb), near = P.evs.filter(e => Math.abs(e.beat - b) <= win && need(e).length).sort((x, y) => x.beat - y.beat)[0];
        want = near ? need(near).map(n => n.midi) : []; size = near ? near.notes.length : 1;
      } else { const ev = P.evs[P.i]; want = need(ev).map(n => n.midi); size = ev ? ev.notes.length : 1; }
      const same = P.evs[P.i - 1]?.notes[0].midi === want[0]; // can't tell a repeat from the note before still ringing
      if (!P.timed && want.length && (same || h.mono && h.mono.conf > .8 && want.some(w => (w - h.mono.midi) % 12 === 0))) P.saw = P.i;
      const r = Mic.judge.step(performance.now() / 1000, [...new Set(want)], size);
      r.hits.forEach(x => noteOn(x, 'mic', r.octave)); if (r.wrong && (P.timed || P.i < P.evs.length)) { noteOn(r.wrong, 'mic'); }
    }
  }
  const ev = P.timed ? P.evs.find(e => e.beat > P.pos - .3 && need(e).length) : P.evs[P.i];
  P.keys.guide(need(ev).map(n => ({ midi: n.midi, hand: n.it.hand, finger: save.fingers && n.nt.finger })), save.guide && !P.demo && !P.over);
  // Redraw the music only when it has changed: on an older iPad that leaves far more time for listening.
  const cv = $('#sheet'), pic = [P.pos.toFixed(3), P.state.size, P.hands, save.names, save.fingers, cv.clientWidth, cv.clientHeight].join(); if (pic === P.pic && P.col === P.picCol && P.sc === P.picSc) return;
  P.pic = pic; P.picCol = P.col; P.picSc = P.sc;
  drawSheet(cv, P.sc, { pos: P.pos, hands: P.hands, state: stateOf, names: save.names, fingers: save.fingers, col: P.col });
  $('#bar').style.transform = `scaleX(${Math.max(0, Math.min(1, P.pos / P.sc.beats))})`;
}
function finish() {
  if (P.over || !P.on || !P.run) return; P.over = true; P.run = false; controls();
  const total = P.evs.filter(e => e.beat >= P.began - 1e-6).reduce((n, e) => n + e.notes.length, 0), judged = Math.max(1, total - (P.timed ? 0 : P.unheard)), clean = judged - P.slips.size, score = P.timed ? Math.max(0, P.hits - P.wrong * .5) / total : clean / judged;
  const whole = P.first === 0 && P.began < 1e-6 + P.evs[0].beat, cut = P.timed ? [0, .5, .7, .85, .95] : [0, .6, .78, .9, .97], st = cut.filter(c => score >= c).length, tips = coach();
  P.o.done && whole && P.o.done(st, tips); persist();
  $('#rstars').innerHTML = stars(st);
  $('#rtitle').textContent = ['', 'You got through it', 'Getting there', 'Good work', 'Very good', 'Beautifully played'][st];
  $('#rtext').textContent = P.timed ? `You caught ${P.hits} of ${total} notes at ${Math.round(P.src.bpm * P.rate)} beats a minute${P.wrong ? `, with ${P.wrong} wrong ${P.wrong === 1 ? 'note' : 'notes'}` : ''}.` : clean < judged ? `${clean} of ${judged} notes right first time. The ones you corrected are red on the music.` : save.input === 'mic' ? `${P.unheard ? '' : 'All '}${judged} notes heard, and no wrong ones.` : `All ${total} notes right first time.`;
  if (!P.timed && P.unheard) $('#rtext').textContent += ` ${P.unheard} more ${P.unheard === 1 ? 'note was' : 'notes were'} not heard clearly, so ${P.unheard === 1 ? 'it doesn’t' : 'they don’t'} count either way.`;
  if (!whole) $('#rtext').textContent += ' Play it from the very beginning to save your stars.';
  $('#rhead').textContent = tips.length ? 'What to work on' : 'Next step';
  $('#rtips').textContent = ''; for (const t of tips.length ? tips : [st < 5 ? 'Play it once more, a little slower, and aim for every note first time.' : !P.timed ? 'Now play it In time, with the tempo turned down to start.' : P.rate < 1 ? 'Clean and steady. Raise the tempo a little.' : save.guide ? 'Turn off Key hints and read it from the music alone.' : 'You have this one. Try something new.']) $('#rtips').append(el('li', '', t));
  $('#rnext').textContent = P.o.next || 'Done'; $('#result').showModal();
}
function closePlayer() { P.on = false; P.run = P.demo = false; Sound.hush(); Mic.stop(); if ($('#result').open) $('#result').close(); $('#player').hidden = true; persist(); renderHome(); }

// ---------- Lessons ----------
let L = null;
const stepName = s => { if (!s.song) return s.h; const g = songOf(s.song); return g.title + (g.L ? { R: ', right hand', L: ', left hand', B: ', both hands' }[s.hands] || '' : ''); };
const stepKind = s => (s.song ? 'Song' : s.ex ? 'Exercise' : 'Learn') + (s.timed ? ', in time' : '');
function pickStep(id) { // the list of steps in one lesson
  const l = LESSONS.find(x => x.id === id), at = firstLeft(l);
  $('#stitle').textContent = `Lesson ${LESSONS.indexOf(l) + 1}: ${l.title}`;
  $('#steplist').innerHTML = l.steps.map((s, i) => `<li><button data-of="${id}" data-step="${i}" class="${i === at ? 'next' : ''}"><b>${i + 1}</b><span>${stepName(s)}<small>${stepKind(s)}</small></span><em>${i === at ? `<i>${i ? 'Continue' : 'Start'}</i>` : stepDone(l, i) && stepStars(l, i) < 1 ? '<i>Play it to get stars</i>' : ''}${stars(stepStars(l, i))}</em></button></li>`).join('');
  $('#steplist').querySelectorAll('button').forEach((b, i) => { const t = save.tips[`${id}-${i}`]?.[0]; if (t) b.children[1].append(el('small', 'tip', `Work on: ${t}`)); });
  if (!$('#steps').open) $('#steps').showModal();
}
function lessonEnd(l, st) { // stars, and what to work on from every step just played
  const all = l.steps.map((s, i) => ({ s, i, st: stepStars(l, i), tips: save.tips[`${l.id}-${i}`] || [] })), show = new Set();
  for (let r = 0; r < 3; r++) for (const x of [...all].sort((a, b) => a.st - b.st)) if (x.tips[r] && show.size < 4) show.add(x.tips[r]);
  const nx = nextLesson(), more = nx !== l && !save.lessons[nx.id];
  $('#lstars').innerHTML = stars(st); $('#ltitle').textContent = `Lesson ${LESSONS.indexOf(l) + 1} finished`; $('#lhead').textContent = show.size ? 'Each step, and what to work on' : 'Each step. Nothing stood out to fix';
  const ul = $('#lwork'); ul.textContent = '';
  for (const x of all) {
    const li = el('li'), top = el('div', 'top'), tips = x.tips.filter(t => show.delete(t)); top.innerHTML = `<b>${x.i + 1}</b><span>${stepName(x.s)}<small>${stepKind(x.s)}</small></span>${stars(x.st)}`; li.append(top);
    for (const t of tips) li.append(el('p', '', t));
    if (tips.length || !isRead(x.s) && x.st < 4) { const b = el('button', '', `Practice step ${x.i + 1}`); b.dataset.of = l.id; b.dataset.step = x.i; li.append(b); }
    ul.append(li);
  }
  $('#lnext').hidden = !more; $('#lnext').textContent = `Next: ${nx.title}`; $('#lnext').dataset.of = nx.id; $('#lnext').dataset.step = Math.max(0, firstLeft(nx));
  $('#lessonend').showModal();
}
async function openLesson(id, i) {
  for (const d of ['#steps', '#lessonend']) if ($(d).open) $(d).close();
  await askInput(); const l = LESSONS.find(x => x.id === id);
  L = { l, i: i ?? Math.max(0, firstLeft(l)) }; document.body.classList.add('busy'); step();
}
function step() {
  const s = L.l.steps[L.i], n = LESSONS.indexOf(L.l) + 1; $('#dots').innerHTML = L.l.steps.map((s, i) => `<button data-of="${L.l.id}" data-step="${i}" class="${stepDone(L.l, i) ? 'done' : ''}" aria-label="Step ${i + 1}: ${stepName(s)}"${i === L.i ? ' aria-current="step"' : ''}><b>${i + 1}</b></button>`).join('');
  if ($('#result').open) $('#result').close();
  const last = L.i === L.l.steps.length - 1;
  if (!s.ex && !s.song) { P.on = false; Sound.hush(); return card(s, n); }
  const src = s.ex || songOf(s.song), hn = { R: ', right hand', L: ', left hand', B: ', both hands' }[s.hands] || '';
  openPlayer(src, { hands: s.hands, timed: s.timed, title: s.ex ? s.h : src.title + hn, next: last ? 'Finish lesson' : 'Next', done: (st, tips) => { save.tips[`${L.l.id}-${L.i}`] = tips; markStep(L.l, L.i, st); if (s.song) save.songs[s.song] = Math.max(save.songs[s.song] || 0, s.hands === 'B' || !src.L ? st : Math.min(st, 3)); } });
}
function card(s) {
  $('#player').hidden = false; $('#card').hidden = false; $('#ptitle').textContent = L.l.title; $('#ch').textContent = s.h; $('#cp').textContent = s.p;
  const k = $('#ckeys'), cv = $('#csheet'); k.hidden = !s.keys; cv.hidden = !s.notes && !s.notesL;
  if (s.keys) {
    const ms = s.keys.map(midiOf); let lo = Math.min(...ms), hi = Math.max(...ms); lo -= lo % 12; hi += 11 - hi % 12; if (hi - lo < 23 && innerWidth > 620) hi += 12;
    const ks = new Keys(k, lo, hi, { play: m => { Sound.on(false); Sound.play(m); }, labels: '' });
    for (const m of ms) { const e = ks.map.get(m); e.classList.add(ms[0] < 58 ? 'gL' : 'gR'); e.firstChild.textContent = labelOf(m); }
    s.keys.forEach(n => { ks.map.get(midiOf(n)).firstChild.textContent = pitch(n).label; });
  } else { const sc = compile({ R: s.notes, L: s.notesL, time: s.time }, false); requestAnimationFrame(() => drawSheet(cv, sc, { still: true, names: true, col: palette() })); }
}
function advance() {
  if (!L) return closePlayer();
  markStep(L.l, L.i, isRead(L.l.steps[L.i]) ? 5 : .5); L.i++; // a half means done, but not yet played right through for stars
  if (L.i >= L.l.steps.length) {
    const l = L.l, left = l.steps.filter((_, i) => !stepDone(l, i)).length;
    if (left) { quit(); pickStep(l.id); toast(left === 1 ? 'One step left to finish this lesson.' : `${left} steps left to finish this lesson.`); return; }
    const b = l.steps.map((s, i) => isRead(s) ? 0 : stepStars(l, i)).filter(n => n >= 1), st = Math.max(1, Math.round(b.reduce((a, c) => a + c, 0) / (b.length || 1)));
    save.lessons[l.id] = Math.max(save.lessons[l.id] || 0, st); persist(); quit(); lessonEnd(l, st); return;
  }
  step();
}
function quit() { L = null; document.body.classList.remove('busy'); closePlayer(); }
async function openSong(id) { await askInput(); document.body.classList.add('busy'); $('#dots').textContent = ''; const s = songOf(id); openPlayer(s, { hands: 'R', done: st => { const v = P.hands === 'B' || !s.L ? st : Math.min(st, 3); save.songs[id] = Math.max(save.songs[id] || 0, v); } }); }

// ---------- Sight reading: a fresh line of music each time ----------
async function openDrill(kind) {
  await askInput(); document.body.classList.add('busy'); $('#dots').textContent = '';
  const right = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], left = ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3'], done = Object.keys(save.lessons).length, R = kind === 'R' ? right.slice(0, done > 13 ? 8 : 5) : left.slice(0, done > 13 ? 7 : 5);
  const pats = ['qqqq', 'qqh', 'hqq', 'hh', 'qhq']; let at = Math.floor(Math.random() * 5);
  const walk = () => { const j = [-2, -1, -1, 1, 1, 2, 3, -3][Math.floor(Math.random() * 8)]; at += j; if (at < 0 || at >= R.length) at -= 2 * j; at = Math.max(0, Math.min(R.length - 1, at)); return R[at]; };
  const line = Array.from({ length: 6 }, () => [...pats[Math.floor(Math.random() * pats.length)]].map(d => walk() + d).join(' ')).join(' | ') + ' | ' + R[0] + 'w';
  openPlayer({ title: 'Sight reading', bpm: 72, [kind]: line, pos: ['C4', 'C3'] }, { title: `Sight reading, ${kind === 'R' ? 'right' : 'left'} hand`, tip: 'A line nobody has played before. Press Start and take your time.', next: 'New line', again: kind });
}

// ---------- Tuning check ----------
async function tuneUp() {
  save.input = 'mic'; Sound.on(true); if (!await micOn()) return; persist(); renderHome();
  Mic.sample = null; $('#rec').textContent = 'Record a 20-second sample'; $('#rec').hidden = !INSTALLED;
  const d = $('#tune'), out = $('#tunetext'); out.textContent = 'Play the A above middle C and let it ring.'; d.showModal(); Mic.hear.tune = 0; const got = []; let seen = 0, top = -200; const begun = performance.now();
  const go = () => {
    if ($('#rec').disabled || Mic.sample) return;
    if (!d.open || !Mic.on) { Mic.stop(); return; } Mic.feed(); const m = Mic.hear.mono;
    $('#tunelvl').style.transform = `scaleX(${Mic.level})`;
    top = Math.max(Mic.db, top - .05); if (seen++ % 15 === 0) $('#tunedb').textContent = `Loudest sound ${Math.round(top)} dB, quiet room ${Math.round(20 * Math.log10(Mic.hear.floor + 1e-7))} dB, listening ${Math.round(seen / Math.max(.1, (performance.now() - begun) / 1000))} times a second`;
    if (m && m.conf > .93) { const c = (m.midi - 69) * 100 + m.cents; if (Math.abs(c) < 90) got.push(c); else out.textContent = `I hear ${labelOf(m.midi)}. Look for the A above middle C.`; }
    if (got.length > 45) { got.sort((a, b) => a - b); save.tune = Math.round(got[got.length >> 1]); persist(); out.textContent = Math.abs(save.tune) < 8 ? 'I can hear you, and your piano is in tune.' : `I can hear you. Your piano is ${Math.abs(save.tune)} hundredths of a semitone ${save.tune < 0 ? 'low' : 'high'}, so I’ll listen for it there.`; Mic.stop(); return; }
    requestAnimationFrame(go);
  }; go();
}

// ---------- Recording a sample, to find out why notes are misheard ----------
async function record() {
  const b = $('#rec'), out = $('#tunetext');
  if (Mic.sample) { // second tap: hand it over (iOS only allows sharing straight from a tap)
    try { await navigator.share({ files: [Mic.sample] }); } catch (e) { if (e.name !== 'AbortError') out.textContent = 'This iPad would not share the recording.'; } return;
  }
  Mic.stop(); if (!await micOn()) return;
  const rate = Mic.ctx.sampleRate, parts = [], node = Mic.ctx.createScriptProcessor(4096, 1, 1), secs = 20; b.disabled = true;
  node.onaudioprocess = e => { parts.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
  Mic.src.connect(node); node.connect(Mic.ctx.destination);
  for (let s = secs; s > 0; s--) { out.textContent = `Recording: ${s}. Play C D E F G slowly, then C four times.`; await new Promise(r => setTimeout(r, 1000)); if (!$('#tune').open) break; }
  node.disconnect(); Mic.stop(); b.disabled = false; if (!$('#tune').open) return;
  const n = parts.length * 4096, v = new DataView(new ArrayBuffer(44 + n * 2)), txt = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  let top = 1e-6; for (const p of parts) for (const x of p) top = Math.max(top, Math.abs(x));
  txt(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); txt(36, 'data'); v.setUint32(40, n * 2, true);
  let o = 44; for (const p of parts) for (const x of p) { v.setInt16(o, x / top * 32000, true); o += 2; }
  const f = new File([v], `piano-sample-peak-${Math.round(20 * Math.log10(top))}dB.wav`, { type: 'audio/wav' });
  if (!navigator.canShare?.({ files: [f] })) { out.textContent = 'This browser can’t share the recording. Try from the installed app or Safari.'; return; }
  Mic.sample = f; b.textContent = 'Share the recording'; out.textContent = 'Done. Tap Share the recording, then save it to Files. It stays on this iPad unless you send it.';
}
$('#rec').onclick = record;

// ---------- Buttons ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.step) openLesson(d.of, +d.step); else if (d.lesson) pickStep(d.lesson); else if (d.song) openSong(d.song); else if (d.level) { level = +d.level; renderHome(); } else if (d.drill) openDrill(d.drill);
  else if (d.h) { P.hands = d.h; reset(); } else if (d.close != null) b.closest('dialog').close();
});
$('#go').onclick = () => openLesson(nextLesson().id);
$('#start').onclick = start; $('#listen').onclick = listen; $('#quit').onclick = quit; $('#cnext').onclick = advance;
$('#restart').onclick = () => reset(); $('#cback').onclick = () => { if (L.i) { L.i--; step(); } else quit(); };
$('#back').onclick = () => jump(-1); $('#fwd').onclick = () => jump(1);
function jump(n) { const b = P.sc.barLen, at = Math.max(0, Math.min(P.sc.beats - b, (Math.floor(P.pos / b + 1e-3) + n) * b)); if (P.evs.some(e => e.beat >= at - 1e-6)) reset(at); }
$('#mwait').onclick = () => { P.timed = false; reset(); }; $('#mtime').onclick = () => { P.timed = true; reset(); };
$('#rate').oninput = e => { P.rate = e.target.value / 100; if (P.run && P.timed) pause(); controls(); };
for (const k of ['names', 'fingers', 'guide']) $('#o' + k).onclick = () => { save[k] = !save[k]; persist(); controls(); if (k === 'names') P.keys.map.forEach((x, m) => x.firstChild.textContent = !isBlack(m) && (save.names || m % 12 === 0) ? labelOf(m) : ''); P.keys.sig = null; };
$('#ragain').onclick = () => { $('#result').close(); reset(); };
$('#rnext').onclick = () => { $('#result').close(); if (P.o.again) openDrill(P.o.again); else if (L) advance(); else quit(); };
$('#result').oncancel = () => reset();
$('#inmic').onclick = async () => { if (await useInput('mic')) { Mic.stop(); toast('Listening through the microphone. Put the iPad on the music stand.'); } };
$('#intouch').onclick = () => useInput('touch'); $('#tuneb').onclick = tuneUp;
$('#tune').onclose = () => Mic.stop();
const CODES = { KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75, Semicolon: 76 };
addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || !P.on) return; if (e.code === 'Escape' && !$('#result').open) return quit(); const m = CODES[e.code]; if (m) { Sound.on(save.input === 'mic'); Sound.play(m); P.touched = performance.now(); P.keys.flash(m, 'down', 160); noteOn(m, 'touch'); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && P.on) { if (P.run || P.demo) pause(); Mic.stop(); persist(); } });
document.addEventListener('gesturestart', e => { if (P.on) e.preventDefault(); });
const heroKeys = () => new Keys($('#hkeys'), 48, innerWidth < 620 ? 64 : innerWidth < 1000 ? 76 : 84, { play: m => { Sound.on(false); Sound.play(m); }, labels: 'c' });
let hw = innerWidth; addEventListener('resize', () => { if (innerWidth !== hw) { hw = innerWidth; heroKeys(); } });
// Scroll without changing the address: iOS asks for the microphone again whenever the address changes.
document.querySelectorAll('nav a').forEach(a => a.onclick = e => { e.preventDefault(); $(a.getAttribute('href')).scrollIntoView(); });
document.fonts?.ready.then(() => { P.pic = null; }); document.fonts?.load?.("800 16px 'Round Digits'", '3').then(() => { P.pic = null; }).catch(() => {});
heroKeys(); renderHome(); openCloud(); if (INSTALLED) keepOffline();
