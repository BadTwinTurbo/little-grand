// ---------- Music data ----------
// Token: pitch(es) joined by +, then an optional length (w h q e s, dot allowed) that carries on until changed.
// "r" is a rest. "|" is a barline. sig: 1 = one sharp, -1 = one flat. pos: [right thumb note, left little-finger note].
const CHORDS = { C3: 'C3+E3+G3', F3: 'C3+F3+A3', G3: 'B2+D3+G3', A3: 'C3+E3+A3', G2: 'B2+D3+G3' };
const chords = line => line.replace(/(C3|F3|G3|A3|G2)/g, n => CHORDS[n]);

const SONGS = [
  { id: 'buns', title: 'Hot Cross Buns', by: 'Traditional', level: 1, bpm: 100, pos: ['C4', 'C3'],
    R: 'E4h D4 | C4w | E4h D4 | C4w | C4q C4 C4 C4 | D4 D4 D4 D4 | E4h D4 | C4w' },
  { id: 'mary', title: 'Mary Had a Little Lamb', by: 'Traditional', level: 1, bpm: 96, pos: ['C4', 'C3'],
    R: 'E4q D4 C4 D4 | E4 E4 E4h | D4q D4 D4h | E4q G4 G4h | E4q D4 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4w',
    L: 'C3w | C3 | G3 | C3 | C3 | C3 | G3 | C3' },
  { id: 'aulait', title: 'Au clair de la lune', by: 'Traditional French', level: 1, bpm: 96, pos: ['C4', 'C3'],
    R: 'C4q C4 C4 D4 | E4h D4 | C4q E4 D4 D4 | C4w | C4q C4 C4 D4 | E4h D4 | C4q E4 D4 D4 | C4w',
    L: 'C3w | C3h G3 | C3h G3 | C3w | C3w | C3h G3 | C3h G3 | C3w' },
  { id: 'ode1', title: 'Ode to Joy, easy', by: 'Beethoven', level: 1, bpm: 100, pos: ['C4', 'C3'],
    R: 'E4q E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4 D4 D4h | E4q E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4 C4 C4h',
    L: 'C3w | G3 | C3 | G3 | C3 | G3 | C3 | G3h C3' },
  { id: 'bells', title: 'Jingle Bells', by: 'James Pierpont', level: 2, bpm: 112, pos: ['C4', 'C3'],
    R: 'E4q E4 E4h | E4q E4 E4h | E4q G4 C4q. D4e | E4w | F4q F4 F4q. F4e | F4q E4 E4 E4e E4 | E4q D4 D4 E4 | D4h G4 | E4q E4 E4h | E4q E4 E4h | E4q G4 C4q. D4e | E4w | F4q F4 F4q. F4e | F4q E4 E4 E4e E4 | G4q G4 F4 D4 | C4w',
    L: 'C3w | C3 | C3 | C3 | F3 | C3 | G3 | G3 | C3 | C3 | C3 | C3 | F3 | C3 | G3 | C3' },
  { id: 'saints', title: 'When the Saints Go Marching In', by: 'Traditional', level: 2, bpm: 120, pos: ['C4', 'C3'],
    R: 'rq C4 E4 F4 | G4w | rq C4 E4 F4 | G4w | rq C4 E4 F4 | G4h E4 | C4 E4 | D4w | rq E4 E4 D4 | C4h. C4q | E4h G4q G4 | F4w | rh E4q F4 | G4h E4 | C4 D4 | C4w',
    L: 'rw | C3w | C3 | C3 | C3 | C3 | C3 | G3 | G3 | C3 | C3 | F3 | F3 | C3 | G3 | C3' },
  { id: 'london', title: 'London Bridge', by: 'Traditional', level: 2, bpm: 104,
    R: 'G4q. A4e G4q F4 | E4 F4 G4h | D4q E4 F4h | E4q F4 G4h | G4q. A4e G4q F4 | E4 F4 G4h | D4h G4 | E4q C4h.',
    L: 'C3w | C3 | G3 | C3 | C3 | C3 | G3 | C3' },
  { id: 'twinkle', title: 'Twinkle Twinkle Little Star', by: 'Traditional', level: 2, bpm: 96,
    R: 'C4q C4 G4 G4 | A4 A4 G4h | F4q F4 E4 E4 | D4 D4 C4h | G4q G4 F4 F4 | E4 E4 D4h | G4q G4 F4 F4 | E4 E4 D4h | C4q C4 G4 G4 | A4 A4 G4h | F4q F4 E4 E4 | D4 D4 C4h',
    L: 'C3w | F3h C3 | F3 C3 | G3 C3 | C3 F3 | C3 G3 | C3 F3 | C3 G3 | C3w | F3h C3 | F3 C3 | G3 C3' },
  { id: 'jacques', title: 'Frère Jacques', by: 'Traditional French', level: 2, bpm: 100,
    R: 'C4q D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4h | E4q F4 G4h | G4e A4 G4 F4 E4q C4 | G4e A4 G4 F4 E4q C4 | C4 G3 C4h | C4q G3 C4h',
    L: 'C3h G3 | C3 G3 | C3 G3 | C3 G3 | C3 G3 | C3 G3 | C3q G3 C3h | C3q G3 C3h' },
  { id: 'yankee', title: 'Yankee Doodle', by: 'Traditional', level: 2, bpm: 120,
    R: 'C5q C5 D5 E5 | C5 E5 D5 G4 | C5 C5 D5 E5 | C5h B4 | C5q C5 D5 E5 | F5 E5 D5 C5 | B4 G4 A4 B4 | C5h C5',
    L: 'C3w | C3h G3 | C3w | C3h G3 | C3w | F3 | G3 | C3' },
  { id: 'grace', title: 'Amazing Grace', by: 'Traditional', level: 3, bpm: 84, time: '3/4',
    R: 'rh G3q | C4h E4e C4 | E4h D4q | C4h A3q | G3h G3q | C4h E4e C4 | E4h D4q | G4h. | G4h E4q | G4h E4e C4 | E4h D4q | C4h A3q | G3h G3q | C4h E4e C4 | E4h D4q | C4h.',
    L: 'rh. | C3h. | C3 | F3 | C3 | C3 | C3 | G3 | G3 | C3 | C3 | F3 | C3 | C3 | G3 | C3' },
  { id: 'silent', title: 'Silent Night', by: 'Franz Gruber', level: 3, bpm: 88, time: '3/4',
    R: 'G4q. A4e G4q | E4h. | G4q. A4e G4q | E4h. | D5h D5q | B4h. | C5h C5q | G4h. | A4h A4q | C5q. B4e A4q | G4q. A4e G4q | E4h. | A4h A4q | C5q. B4e A4q | G4q. A4e G4q | E4h. | D5h D5q | F5q. D5e B4q | C5h. | E5h. | C5q G4 E4 | G4q. F4e D4q | C4h. | C4h.',
    L: 'C3h. | C3 | C3 | C3 | G3 | G3 | C3 | C3 | F3 | F3 | C3 | C3 | F3 | F3 | C3 | C3 | G3 | G3 | C3 | C3 | C3 | G3 | C3 | C3' },
  { id: 'birthday', title: 'Happy Birthday', by: 'Traditional', level: 3, bpm: 96, time: '3/4', sig: -1,
    R: 'rh C4e C4 | D4q C4 F4 | E4h C4e C4 | D4q C4 G4 | F4h C4e C4 | C5q A4 F4 | E4 D4 Bb4e Bb4 | A4q F4 G4 | F4h.',
    L: 'rh. | F3h. | C3 | C3 | F3 | F3 | Bb2 | F3h C3q | F3h.' },
  { id: 'auld', title: 'Auld Lang Syne', by: 'Traditional Scottish', level: 3, bpm: 100, sig: -1,
    R: 'rh. C4q | F4q. F4e F4q A4 | G4q. F4e G4q A4 | F4q. F4e A4q C5 | D5h. D5q | C5q. A4e A4q F4 | G4q. F4e G4q A4 | F4q. D4e D4q C4 | F4h. D5q | C5q. A4e A4q F4 | G4q. F4e G4q D5 | C5q. A4e A4q C5 | D5h. D5q | C5q. A4e A4q F4 | G4q. F4e G4q A4 | F4q. D4e D4q C4 | F4w',
    L: 'rw | F3w | C3 | F3 | Bb2 | F3 | C3 | Bb2h C3 | F3w | F3 | C3 | F3 | Bb2 | F3 | C3 | Bb2h C3 | F3w' },
  { id: 'lullaby', title: 'Lullaby', by: 'Brahms', level: 3, bpm: 80, time: '3/4',
    R: 'rh E4e E4 | G4q. E4e E4q | G4h E4e G4 | C5q B4q. A4e | A4q G4 D4e E4 | F4q D4 D4e E4 | F4h D4e F4 | B4e A4 G4q B4 | C5h C4e C4 | C5h A4e F4 | G4h E4e C4 | F4q G4 A4 | G4h C4e C4 | C5h A4e F4 | G4h E4e C4 | F4q E4 D4 | C4h.',
    L: 'rh. | C3h. | C3 | C3 | C3 | G3 | G3 | G3 | C3 | F3 | C3 | F3 | C3 | F3 | C3 | G3 | C3' },
  { id: 'joy', title: 'Joy to the World', by: 'Lowell Mason, after Handel', level: 3, bpm: 126,
    R: 'C5h B4q. A4e | G4h. F4q | E4h D4 | C4h. G4q | A4h. A4q | B4h. B4q | C5h. C5q | C5 B4 A4 G4 | G4q. F4e E4q C5 | C5 B4 A4 G4 | G4q. F4e E4q E4 | E4 E4 E4 E4e F4 | G4h. F4e E4 | D4q D4 D4 D4e E4 | F4h. E4e D4 | C4q C5h A4q | G4q. F4e E4q F4 | E4h D4 | C4w',
    L: 'C3w | C3 | G3 | C3 | F3 | G3 | C3 | C3 | C3 | C3 | C3 | C3 | C3 | G3 | G3 | C3 | C3 | G3 | C3' },
  { id: 'ode2', title: 'Ode to Joy, full theme', by: 'Beethoven', level: 3, bpm: 112,
    R: 'E4q E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4q. D4e D4h | E4q E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4q. C4e C4h | D4q D4 E4 C4 | D4 E4e F4 E4q C4 | D4 E4e F4 E4q D4 | C4 D4 G3h | E4q E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4q. C4e C4h',
    L: chords('C3w | G3 | C3 | G3 | C3 | G3 | C3 | G3h C3 | G3w | G3h C3 | G3w | A3h ') + 'G2h | ' + chords('C3w | G3 | C3 | G3h C3') },
  { id: 'saints2', title: 'The Saints, with chords', by: 'Traditional', level: 3, bpm: 126,
    R: 'rq C4 E4 F4 | G4w | rq C4 E4 F4 | G4w | rq C4 E4 F4 | G4h E4 | C4 E4 | D4w | rq E4 E4 D4 | C4h. C4q | E4h G4q G4 | F4w | rh E4q F4 | G4h E4 | C4 D4 | C4w',
    L: chords('rw | C3w | C3 | C3 | C3 | C3 | C3 | G3 | G3 | C3 | C3 | F3 | F3 | C3 | G3 | C3') },
  { id: 'canon', title: 'Canon, in C', by: 'Pachelbel', level: 4, bpm: 76,
    R: 'E5h D5 | C5 B4 | A4 G4 | A4 B4 | C5+E5 B4+D5 | A4+C5 G4+B4 | F4+A4 E4+G4 | F4+A4 G4+B4 | E5q C5 D5 B4 | C5 A4 B4 G4 | A4 F4 G4 E4 | A4 F4 B4 G4 | C5w',
    L: 'C4h G3 | A3 E3 | F3 C3 | F3 G3 | C4 G3 | A3 E3 | F3 C3 | F3 G3 | C4 G3 | A3 E3 | F3 C3 | F3 G3 | C3w' },
  { id: 'green', title: 'Greensleeves', by: 'Traditional English', level: 4, bpm: 120, time: '3/4',
    R: 'rh A4q | C5h D5q | E5q. F5e E5q | D5h B4q | G4q. A4e B4q | C5h A4q | A4q. G#4e A4q | B4h G#4q | E4h A4q | C5h D5q | E5q. F5e E5q | D5h B4q | G4q. A4e B4q | C5q. B4e A4q | G#4q. F#4e G#4q | A4h. | A4 | G5 | G5q. F#5e E5q | D5h B4q | G4q. A4e B4q | C5h A4q | A4q. G#4e A4q | B4h G#4q | E4h. | G5 | G5q. F#5e E5q | D5h B4q | G4q. A4e B4q | C5q. B4e A4q | G#4q. F#4e G#4q | A4h. | A4',
    L: 'rh. | A3h. | A3 | G3 | G3 | A3 | A3 | E3 | E3 | A3 | A3 | G3 | G3 | A3 | E3 | A3 | A3 | C3 | C3 | G3 | G3 | A3 | A3 | E3 | E3 | C3 | C3 | G3 | G3 | A3 | E3 | A3 | A3' },
  { id: 'minuet', title: 'Minuet in G', by: 'Petzold, from Bach’s notebook', level: 4, bpm: 108, time: '3/4', sig: 1,
    R: 'D5q G4e A4 B4 C5 | D5q G4 G4 | E5 C5e D5 E5 F#5 | G5q G4 G4 | C5 D5e C5 B4 A4 | B4q C5e B4 A4 G4 | F#4q G4e A4 B4 G4 | A4h. | D5q G4e A4 B4 C5 | D5q G4 G4 | E5 C5e D5 E5 F#5 | G5q G4 G4 | C5 D5e C5 B4 A4 | B4q C5e B4 A4 G4 | A4q B4e A4 G4 F#4 | G4h.',
    L: 'G3h A3q | B3h. | C4 | B3 | A3 | G3 | D4q B3 G3 | D4 D3e C4 B3 A3 | B3h A3q | G3 B3 G3 | C4h. | B3q C4e B3 A3 G3 | A3h F#3q | G3h B3q | C4 D4 D3 | G3h G2q' },
  { id: 'elise', title: 'Für Elise, opening', by: 'Beethoven', level: 5, bpm: 60, time: '3/8', rf: '54 545243 1 124 5 124 5 1 54 545243 1 124 5 143 2', lf: '521 521 521 521 521 5',
    R: 'rq E5s D#5 | E5 D#5 E5 B4 D5 C5 | A4e rs C4 E4 A4 | B4e rs E4 G#4 B4 | C5e rs E4 E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4e rs C4 E4 A4 | B4e rs E4 C5 B4 | A4q.',
    L: 'rq. | rq. | A2s E3 A3 re. | E2s E3 G#3 re. | A2s E3 A3 re. | rq. | A2s E3 A3 re. | E2s E3 G#3 re. | A2q.' },
];

// ---------- Course ----------
// Step kinds: card {h,p,keys|notes}; exercise {ex:{R,L,...},h}; song {song,hands,timed}
const C5 = ['C4', 'C3'];
const ex = (h, R, L, more) => ({ h, ex: { title: h, bpm: 84, pos: C5, R, L, ...more } });
const COURSE = [
  { name: 'First notes', about: 'Find your way around and play a tune with three fingers.', lessons: [
    { id: 'l1', title: 'Find middle C', steps: [
      { h: 'Black keys come in twos and threes', p: 'That pattern repeats all the way along the piano. It is your map: every other note is found from it.', keys: ['C#4', 'D#4', 'F#4', 'G#4', 'A#4'] },
      { h: 'C sits just left of the two black keys', p: 'The C nearest the middle of the piano is middle C. Put your right thumb there. Thumbs are finger 1.', keys: ['C4'] },
      ex('Play middle C with your thumb', 'C4h C4 | C4 C4 | C4q C4 C4 C4 | C4w'),
      { h: 'This is how middle C is written', p: 'It hangs below the five lines on a short line of its own. Solid notes with a stem last one beat, hollow ones last longer.', notes: 'C4q C4 C4h' },
      ex('Read it and play it', 'C4q C4 C4h | C4q C4 C4h | C4h C4 | C4w') ] },
    { id: 'l2', title: 'C, D and E', steps: [
      { h: 'Three neighbours: C, D, E', p: 'Thumb on C, second finger on D, third finger on E. Let each finger rest on its own key.', keys: ['C4', 'D4', 'E4'] },
      ex('Step up and step down', 'C4q D4 E4h | E4q D4 C4h | C4q D4 E4 D4 | C4w'),
      { h: 'Higher on the page is higher on the piano', p: 'D hangs under the bottom line. E sits right on it.', notes: 'C4q D4 E4h' },
      ex('Skip over D', 'C4q E4 C4h | E4q C4 E4h | C4q D4 E4 C4 | D4h C4') ] },
    { id: 'l3', title: 'Your first song', steps: [
      { h: 'Hollow notes are long', p: 'A solid note is one beat. A hollow note with a stem is two. A hollow note with no stem is four.', notes: 'E4q E4h C4w' },
      ex('Hold the long ones', 'E4h D4 | C4w | C4q C4 D4 D4 | E4h C4'),
      { song: 'buns', hands: 'R' }, { song: 'buns', hands: 'R', timed: true } ] },
  ] },
  { name: 'Five fingers', about: 'All five fingers of your right hand, and playing in time.', lessons: [
    { id: 'l4', title: 'Add F and G', steps: [
      { h: 'F and G finish the hand', p: 'Fourth finger on F, little finger on G. Your hand now covers five keys without moving.', keys: ['C4', 'D4', 'E4', 'F4', 'G4'] },
      ex('All five in a row', 'C4q D4 E4 F4 | G4h G4 | G4q F4 E4 D4 | C4w'),
      { h: 'F is in a space, G is on a line', p: 'F fills the first space. G sits on the second line, the one the clef curls around.', notes: 'E4q F4 G4h' },
      ex('F and G on their own', 'F4q F4 G4h | G4q F4 G4h | E4q F4 G4 E4 | F4h G4') ] },
    { id: 'l5', title: 'Mary Had a Little Lamb', steps: [
      ex('The jump to G', 'E4q G4 G4h | E4q G4 G4h | E4q D4 C4 D4 | E4 G4 G4h'),
      { song: 'mary', hands: 'R' }, { song: 'mary', hands: 'R', timed: true } ] },
    { id: 'l6', title: 'Keeping a steady beat', steps: [
      { h: 'Now the music keeps moving', p: 'In time mode counts you in with four clicks, then the notes scroll by. Play each one as it reaches the line. If you miss one, let it go and catch the next.', notes: 'C4q D4 E4 F4' },
      { ...ex('Four steady beats', 'C4q C4 C4 C4 | D4 D4 D4 D4 | E4 E4 E4 E4 | C4w'), timed: true },
      { ...ex('Mix long and short', 'C4q D4 E4h | F4q E4 D4h | G4q F4 E4 D4 | C4w'), timed: true },
      { song: 'aulait', hands: 'R', timed: true } ] },
    { id: 'l7', title: 'Ode to Joy', steps: [
      ex('Walk up, walk down', 'E4q F4 G4 G4 | F4 E4 D4 C4 | C4 D4 E4 E4 | D4h C4'),
      { song: 'ode1', hands: 'R' }, { song: 'ode1', hands: 'R', timed: true } ] },
  ] },
  { name: 'Left hand', about: 'Meet the bass clef, then put two hands together.', lessons: [
    { id: 'l8', title: 'The bass clef', steps: [
      { h: 'Left hand, one octave lower', p: 'Little finger on the C below middle C, thumb on G. Finger numbers mirror the right hand: thumb is still 1, little finger is 5.', keys: ['C3', 'D3', 'E3', 'F3', 'G3'] },
      { h: 'Low notes have their own clef', p: 'The two dots of the bass clef sit either side of the F line. Low C is in the second space from the bottom.', notesL: 'C3q D3 E3 F3' },
      ex('Little finger to thumb', null, 'C3q D3 E3h | E3q F3 G3h | G3q F3 E3 D3 | C3w'),
      ex('C and G', null, 'C3h G3 | C3 G3 | C3q G3 C3 G3 | C3w') ] },
    { id: 'l9', title: 'Hands take turns', steps: [
      ex('Left answers right', 'C4q D4 E4h | rw | E4q D4 C4h | rw', 'rw | C3q D3 E3h | rw | E3q D3 C3h'),
      ex('Quicker changes', 'C4h rh | E4h rh | G4q F4 rh | C4w', 'rh C3 | rh E3 | rh G3q F3 | rw') ] },
    { id: 'l10', title: 'Hands together', steps: [
      { h: 'Notes stacked in a line sound together', p: 'When a left-hand note sits directly under a right-hand note, press both at once.', notes: 'C4q D4 E4h', notesL: 'C3w' },
      ex('Hold the left, move the right', 'C4q D4 E4 D4 | C4 D4 E4h | D4q E4 F4 E4 | D4w', 'C3w | C3 | G3 | G3'),
      { song: 'mary', hands: 'L' }, { song: 'mary', hands: 'B' } ] },
    { id: 'l11', title: 'Ode to Joy with both hands', steps: [
      { song: 'ode1', hands: 'L' }, { song: 'ode1', hands: 'B' }, { song: 'ode1', hands: 'B', timed: true } ] },
  ] },
  { name: 'Quicker notes', about: 'Eighth notes, dotted rhythms and moving your hand.', lessons: [
    { id: 'l12', title: 'Eighth notes', steps: [
      { h: 'Two eighths fit in one beat', p: 'They are joined by a beam. Count “one and two and”.', notes: 'C4q D4e E4 F4q G4' },
      ex('One and two and', 'C4q C4e C4 D4q D4e D4 | E4e E4 E4 E4 D4h | C4e D4 E4 F4 G4q G4 | E4e D4 C4 D4 C4h'),
      { ...ex('The same, in time', 'C4q C4e C4 D4q D4e D4 | E4e E4 E4 E4 D4h | C4e D4 E4 F4 G4q G4 | E4e D4 C4 D4 C4h'), timed: true } ] },
    { id: 'l13', title: 'The dotted beat', steps: [
      { h: 'A dot adds half again', p: 'A dotted quarter lasts one and a half beats, so the next eighth falls on the “and”.', notes: 'C4q. D4e E4h' },
      ex('Long, short', 'C4q. D4e E4h | E4q. D4e C4h | F4q. F4e F4q E4 | D4q. C4e C4h'),
      { song: 'bells', hands: 'R' }, { song: 'bells', hands: 'B' } ] },
    { id: 'l14', title: 'Reach for A', steps: [
      { h: 'Stretch your little finger to A', p: 'Open your hand and let the little finger move one key past G. Then come back.', keys: ['C4', 'F4', 'G4', 'A4'] },
      ex('Out and back', 'G4q A4 G4h | F4q A4 G4h | G4q A4 G4 F4 | E4h C4'),
      { song: 'twinkle', hands: 'R' }, { song: 'twinkle', hands: 'B' } ] },
    { id: 'l15', title: 'Three beats in a bar', steps: [
      { h: 'Waltz time', p: 'The 3 at the front means three beats in each bar. Lean on the first one.', notes: 'C4h E4q G4h.', time: '3/4' },
      ex('One two three', 'C4h E4q | G4h. | F4h D4q | C4h.', 'C3h. | C3 | G3 | C3', { time: '3/4' }),
      { song: 'grace', hands: 'R' }, { song: 'grace', hands: 'B' } ] },
  ] },
  { name: 'Chords', about: 'Three notes at once: the sound behind most songs.', lessons: [
    { id: 'l16', title: 'C and G chords', steps: [
      { h: 'C major: C, E and G', p: 'Left hand, fingers 5, 3 and 1. Drop the weight of your arm so all three land together.', keys: ['C3', 'E3', 'G3'] },
      ex('Build the C chord', null, 'C3q E3 G3h | C3+E3+G3w | C3+E3+G3h C3+E3+G3 | C3+E3+G3w', { pos: null }),
      { h: 'G major, close by', p: 'Keep your thumb on G and move the other two down: B and D.', keys: ['B2', 'D3', 'G3'] },
      ex('C to G and back', null, chords('C3w | G3 | C3h G3 | C3w'), { pos: null }) ] },
    { id: 'l17', title: 'F and A minor', steps: [
      { h: 'F major shares the C', p: 'Little finger stays on C. The others move up to F and A.', keys: ['C3', 'F3', 'A3'] },
      ex('C and F', null, chords('C3w | F3 | C3h F3 | C3w'), { pos: null }),
      { h: 'A minor is one note away', p: 'From C major, only the thumb moves: G goes up to A. Hear how the mood changes.', keys: ['C3', 'E3', 'A3'] },
      ex('Four chords, a thousand songs', null, chords('C3w | G3 | A3 | F3 | C3 | G3 | F3 | C3'), { pos: null }) ] },
    { id: 'l18', title: 'Tune on top, chords below', steps: [
      ex('One chord per bar', 'E4q D4 C4 D4 | E4 D4 C4h | D4q E4 F4 D4 | C4w', chords('C3w | F3 | G3 | C3'), { pos: null }),
      { song: 'saints2', hands: 'L' }, { song: 'saints2', hands: 'B' } ] },
    { id: 'l19', title: 'Ode to Joy, full theme', steps: [
      { song: 'ode2', hands: 'R' }, { song: 'ode2', hands: 'L' }, { song: 'ode2', hands: 'B' } ] },
  ] },
  { name: 'New keys and classics', about: 'Sharps, flats, and pieces people know.', lessons: [
    { id: 'l20', title: 'F major and B flat', steps: [
      { h: 'A flat is one key lower', p: 'B flat is the black key just left of B. A flat sign at the front of the line means every B in the song is flat.', keys: ['F4', 'G4', 'A4', 'Bb4', 'C5'] },
      ex('Walk through B flat', 'F4q G4 A4 Bb4 | C5h C5 | C5q Bb4 A4 G4 | F4w', 'F3w | F3 | C3 | F3', { sig: -1, pos: ['F4', 'F3'] }),
      { song: 'birthday', hands: 'R' }, { song: 'birthday', hands: 'B' } ] },
    { id: 'l21', title: 'G major and F sharp', steps: [
      { h: 'A sharp is one key higher', p: 'F sharp is the black key just right of F. A sharp on the F line means every F is sharp.', keys: ['G4', 'A4', 'B4', 'C5', 'D5', 'F#4'] },
      ex('Around G', 'G4q A4 B4 C5 | D5h G4 | A4q G4 F#4 A4 | G4w', 'G3w | G3 | D3 | G3', { sig: 1, pos: null }),
      { song: 'minuet', hands: 'R' }, { song: 'minuet', hands: 'L' }, { song: 'minuet', hands: 'B' } ] },
    { id: 'l22', title: 'Pachelbel’s Canon', steps: [
      { song: 'canon', hands: 'L' }, { song: 'canon', hands: 'R' }, { song: 'canon', hands: 'B' } ] },
    { id: 'l23', title: 'Für Elise', steps: [
      { h: 'E and D sharp, rocking', p: 'Use fingers 5 and 4 for the opening, lightly. The left hand rolls up in three notes and hands over to the right.', keys: ['E5', 'D#5'] },
      ex('The opening turn', 'E5s D#5 E5 D#5 E5e | E5s D#5 E5 B4 D5 C5 | A4q.', null, { time: '3/8', bpm: 48, pos: null }),
      { song: 'elise', hands: 'R' }, { song: 'elise', hands: 'L' }, { song: 'elise', hands: 'B' } ] },
  ] },
];

// ---------- Score parsing ----------
const LEN = { w: 4, h: 2, q: 1, e: .5, s: .25 }, LET = 'CDEFGAB', SEMI = [0, 2, 4, 5, 7, 9, 11];
function pitch(name) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw Error('Bad note ' + name);
  const i = LET.indexOf(m[1]), alter = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return { midi: 12 * (+m[3] + 1) + SEMI[i] + alter, step: 7 * m[3] + i, alter, letter: m[1], label: m[1] + (alter > 0 ? '♯' : alter < 0 ? '♭' : '') };
}
const midiOf = n => pitch(n).midi;
const labelOf = m => ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][m % 12];
function parseHand(text, hand, barLen, pos, strict) {
  const out = []; let beat = 0, len = 'q';
  text.split('|').forEach((bar, bi) => {
    const start = beat;
    for (const tok of bar.trim().split(/\s+/)) {
      const m = /^(r|[A-G][#b]?\d(?:\+[A-G][#b]?\d)*)([whqes]\.?)?$/.exec(tok);
      if (!m) throw Error('Bad token ' + tok);
      if (m[2]) len = m[2];
      const dur = LEN[len[0]] * (len[1] ? 1.5 : 1), notes = m[1] === 'r' ? [] : m[1].split('+').map(pitch);
      if (pos && notes.length === 1) {
        const f = hand === 'R' ? notes[0].step - pos.step + 1 : 5 - (notes[0].step - pos.step);
        if (f >= 1 && f <= 5) notes[0].finger = f;
      }
      out.push({ hand, beat, dur, kind: len[0], dot: !!len[1], notes, bar: bi });
      beat += dur;
    }
    if (strict && Math.abs(beat - start - barLen) > 1e-6) throw Error(`Bar ${bi + 1} of ${hand} has ${beat - start} beats, not ${barLen}`);
  });
  return { items: out, beats: beat };
}
function compile(src, strict = true) {
  const time = src.time || '4/4', [n, d] = time.split('/').map(Number), barLen = n * 4 / d;
  const p = src.pos ? src.pos.map(pitch) : [], sc = { ...src, time, barLen, hands: {} };
  sc.beats = 0; sc.items = [];
  for (const h of ['R', 'L']) if (src[h]) {
    const r = parseHand(src[h], h, barLen, p[h === 'R' ? 0 : 1], strict);
    sc.hands[h] = r.items; sc.items.push(...r.items); sc.beats = Math.max(sc.beats, r.beats);
  }
  // accidentals: shown when a note differs from the key signature or from earlier in the bar
  for (const h in sc.hands) {
    let bar = -1, seen;
    for (const it of sc.hands[h]) {
      if (it.bar !== bar) { bar = it.bar; seen = {}; }
      for (const nt of it.notes) {
        const key = sc.sig === 1 && nt.letter === 'F' ? 1 : sc.sig === -1 && nt.letter === 'B' ? -1 : 0;
        if (nt.alter !== (seen[nt.step] ?? key)) nt.acc = ['flat', 'natural', 'sharp'][nt.alter + 1];
        seen[nt.step] = nt.alter;
      }
    }
    // beams: neighbouring short notes inside one beat (or one bar of 3/8)
    const unit = barLen === 1.5 ? 1.5 : 1; let g = null;
    for (const it of sc.hands[h]) {
      const slot = Math.floor(it.beat / unit + 1e-6);
      if (it.notes.length && it.dur < 1) {
        if (g && g.slot === slot) g.items.push(it); else g = { slot, items: [it] };
        it.beam = g;
      } else g = null;
    }
  }
  for (const h in sc.hands) fingerHand(sc.hands[h], h, src[h === 'R' ? 'rf' : 'lf']);
  sc.minDur = Math.min(...sc.items.filter(i => i.notes.length).map(i => i.dur));
  return sc;
}
// ---------- Fingering ----------
// Every note gets a finger. Hand-set ones (five-finger positions, or an rf/lf list) are kept; the rest are chosen
// by the least awkward path: comfortable stretches, few hand shifts, thumbs off black keys.
// For fingers a < b of the right hand going up: [least possible, comfortable from, relaxed from, relaxed to, comfortable to, most possible] semitones.
const REACH = { 12: [-5, -3, 1, 4, 8, 10], 13: [-4, -2, 3, 5, 10, 12], 14: [-3, -1, 5, 7, 12, 14], 15: [-1, 1, 7, 11, 13, 15], 23: [1, 1, 1, 2, 3, 5], 24: [1, 1, 3, 4, 5, 7], 25: [2, 2, 5, 6, 8, 10], 34: [1, 1, 1, 2, 2, 4], 35: [1, 1, 3, 4, 5, 7], 45: [1, 1, 1, 2, 3, 5] };
const blackKey = m => [1, 3, 6, 8, 10].includes(Math.abs(m) % 12);
function moveCost(p, a, q, b, free) { // from pitch p with finger a to pitch q with finger b; free: there was time to move
  if (p === q) return a === b ? 0 : 6;
  if (a === b) return free ? 5 : 11;
  const lo = Math.min(a, b), hi = Math.max(a, b), d = a < b ? q - p : p - q, r = REACH[lo * 10 + hi];
  let c = 0;
  if (d < r[0] || d > r[5]) c += 14; else if (d < r[1] || d > r[4]) c += 7;
  c += d < r[2] ? (r[2] - d) * (lo === 1 ? 1 : 2) : d > r[3] ? (d - r[3]) * (lo === 1 ? 1 : 2) : 0;
  if (d < 0) c += 1.5 + (blackKey(a === 1 ? p : b === 1 ? q : 1) ? 2 : 0); // thumb passing under
  if (lo === 3 && hi === 4 && blackKey(p) !== blackKey(q)) c += .5;
  return free ? Math.min(c, 6) * .6 : c;
}
function fingerHand(items, hand, set) {
  const side = hand === 'R' ? 1 : -1, list = items.filter(i => i.notes.length); let third = -1, wasLow = 0;
  if (set) [...set.replace(/\s/g, '')].forEach((f, i) => { if (list[i]) list[i].notes[0].finger = +f; });
  const runs = []; let run = null;
  for (const it of list) {
    if (it.notes.length === 1) { if (!run) runs.push(run = []); run.push(it); third = -1; continue; }
    run = null; const ns = [...it.notes].sort((a, b) => (a.midi - b.midi) * side); // from the thumb side outward
    if (ns.length >= 3) { const far = Math.abs(ns[ns.length - 1].midi - ns[ns.length - 2].midi) >= 5; ns.forEach((n, i) => n.finger = i === 0 ? 1 : i === ns.length - 1 ? 5 : far ? 2 : 3); continue; }
    const gap = Math.abs(ns[1].midi - ns[0].midi);
    if (gap > 4) { ns[0].finger = 1; ns[1].finger = gap > 6 ? 5 : 4; continue; }
    const step = Math.sign((ns[0].midi - wasLow) * side); wasLow = ns[0].midi; // thirds in a row walk down the hand: 3-5, 2-4, 1-3
    third = third < 0 ? 2 : (third + (step > 0 ? 1 : step < 0 ? 2 : 0)) % 3; ns[0].finger = third + 1; ns[1].finger = third + 3;
  }
  for (const r of runs) {
    const best = r.map(() => []), from = r.map(() => []);
    r.forEach((it, i) => {
      const n = it.notes[0], free = i && it.beat - r[i - 1].beat - r[i - 1].dur > .4;
      for (let f = 1; f <= 5; f++) {
        if (n.finger && n.finger !== f) { best[i][f] = 1e9; continue; }
        const own = (f === 1 && blackKey(n.midi) ? 3 : 0) + (f === 5 && blackKey(n.midi) ? 1 : 0) + (f === 4 ? .4 : 0);
        if (!i) { best[0][f] = own; continue; }
        let b = 1e12, w = 1; for (let g = 1; g <= 5; g++) { const c = best[i - 1][g] + moveCost(r[i - 1].notes[0].midi * side, g, n.midi * side, f, free); if (c < b) { b = c; w = g; } }
        best[i][f] = b + own; from[i][f] = w;
      }
    });
    let f = 1; const end = best[r.length - 1]; for (let g = 2; g <= 5; g++) if (end[g] < end[f]) f = g;
    for (let i = r.length - 1; i >= 0; i--) { r[i].notes[0].finger = f; f = from[i][f]; }
  }
}
// Events are what must be pressed at one moment, for the chosen hands.
function eventsFor(sc, hands) {
  const map = new Map();
  for (const it of sc.items) if (it.notes.length && (hands === 'B' || it.hand === hands)) {
    const k = it.beat.toFixed(3);
    if (!map.has(k)) map.set(k, { beat: it.beat, notes: [] });
    for (const nt of it.notes) map.get(k).notes.push({ nt, it, midi: nt.midi, state: '' });
  }
  return [...map.values()].sort((a, b) => a.beat - b.beat);
}
