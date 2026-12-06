import "./style.css";
// Living fishtank, after David Foster Wallace's "This Is Water".
// Unaware: only the fish exist. Aware: the water appears. Sound is synthesized (WebAudio), no assets.
const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

app.innerHTML = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <filter id="f-wobble" color-interpolation-filters="sRGB" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence id="turb" type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
    <filter id="f-soft" color-interpolation-filters="sRGB" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence id="turb2" type="fractalNoise" baseFrequency="0.01" numOctaves="3" seed="3"/><feDisplacementMap in="SourceGraphic" scale="16"/><feGaussianBlur stdDeviation="0.8"/></filter>
    <filter id="f-poster" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="discrete" tableValues="0 .25 .5 .75 1"/><feFuncG type="discrete" tableValues="0 .25 .5 .75 1"/><feFuncB type="discrete" tableValues="0 .25 .5 .75 1"/></feComponentTransfer></filter>
  </defs></svg>
  <canvas id="c"></canvas>
  <canvas id="ov"></canvas>
  <p id="cap" aria-live="polite"></p>
  <p id="pa" aria-live="polite"></p>
  <div id="ui">
    <button id="aware" type="button"></button>
    <button id="snd" type="button" aria-pressed="false">sound: off</button>
    <button id="sty" type="button"></button>
  </div>`;
const cv = document.querySelector<HTMLCanvasElement>('#c')!;
const ctx = cv.getContext('2d')!;
const ov = document.querySelector<HTMLCanvasElement>('#ov')!; // crisp text layer, never filtered
const octx = ov.getContext('2d')!;
const styBtn = document.querySelector<HTMLButtonElement>('#sty')!;
const capEl = document.querySelector<HTMLElement>('#cap')!;
const awareBtn = document.querySelector<HTMLButtonElement>('#aware')!;
const paEl = document.querySelector<HTMLElement>('#pa')!;
const sndBtn = document.querySelector<HTMLButtonElement>('#snd')!;

// ---- art styles: render scale + CSS/SVG filter on the art canvas. Text stays crisp on #ov. ----
interface Style { name: string; scale: number; filter: string; cls: string; boil?: boolean; }
const STYLES: Style[] = [
  { name: 'storybook', scale: 1, filter: 'none', cls: '' },
  { name: 'pixel', scale: 0.3, filter: 'url(#f-poster) saturate(1.3)', cls: 'pix' },
  { name: 'ink sketch', scale: 1, filter: 'url(#f-wobble) grayscale(1) contrast(1.25) sepia(0.45) brightness(1.15)', cls: 'paper', boil: true },
  { name: 'riso poster', scale: 0.6, filter: 'url(#f-poster) saturate(1.5) contrast(1.1)', cls: 'riso' },
  { name: 'watercolor', scale: 1, filter: 'url(#f-soft) saturate(0.85) brightness(1.08) contrast(0.92)', cls: 'paper', boil: true },
];
let styleI = 0;
let W = 0, H = 0;
const resize = () => {
  const d = Math.min(devicePixelRatio || 1, 2), ad = d * STYLES[styleI]!.scale;
  W = innerWidth; H = innerHeight;
  cv.width = Math.max(1, Math.round(W * ad)); cv.height = Math.max(1, Math.round(H * ad)); ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ov.width = W * d; ov.height = H * d; octx.setTransform(d, 0, 0, d, 0, 0);
};
function setStyle(i: number) {
  styleI = (i + STYLES.length) % STYLES.length; const st = STYLES[styleI]!;
  cv.style.filter = st.filter; app!.className = st.cls; styBtn.textContent = `style: ${st.name}`; resize();
}
setInterval(() => { if (STYLES[styleI]!.boil) { // lines that "boil", like hand-drawn animation
  const n = String(Math.floor(Math.random() * 40)); document.querySelector('#turb')!.setAttribute('seed', n); document.querySelector('#turb2')!.setAttribute('seed', n); } }, 140);
addEventListener('resize', resize);

// ---- state ----
let aware = false;
let level = 0; // 0 = unaware, 1 = aware, eased
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const THOUGHTS = [
  'this line is so slow.', 'why is it always me.', 'my food. my corner.', 'i am the center of the tank.',
  'idiot fish. get out of my way.', 'what am i even doing here.', 'nobody understands how tired i am.',
];
const WATER = [
  'This is water.', 'What the hell is water?', 'The most obvious realities are the hardest to see.',
  'You get to decide what to pay attention to.', 'Everyone else in the tank is fighting a hard battle too.',
  'It is about the real value of a real education... it is about being conscious and aware.',
  'This is water. This is water.',
];
let capI = 0, capT = 0;
const setCap = (s: string) => { capEl.style.opacity = '0'; setTimeout(() => { capEl.textContent = s; capEl.style.opacity = '1'; }, 400); };

// ---- fish ----
const BATTLES = ['is having a rough Tuesday. maybe be nice.','just learned to swim in a circle. very proud.','is trying their best at this.','didn\'t sleep well, but showed up anyway.','is on the way to see a friend.','is humming a song nobody else can hear.','has a tiny worry. it will pass.','is quietly rooting for you.','just wants a snack and a good nap.'];
let mx = -999, my = -999;
addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; });
addEventListener('pointerdown', (e) => { mx = e.clientX; my = e.clientY; });
interface Fish { x: number; y: number; vx: number; vy: number; id: number; work: number; play: number; ch: number; s: number; hue: number; ph: number; }
const fish: Fish[] = Array.from({ length: 9 }, (_, id) => ({ id, ch: id < 7 ? id : -1, work: id % 3, play: id % 4,
  x: rnd(0, 1) * innerWidth, y: rnd(0.2, 0.8) * innerHeight, vx: rnd(-1, 1) || 0.5, vy: 0,
  s: rnd(0.7, 1.5), hue: rnd(10, 50) + (Math.random() < 0.3 ? 170 : 0), ph: rnd(0, 6.28),
}));
interface Bub { x: number; y: number; r: number; v: number; w: number; }
const bubs: Bub[] = [];
// ---- food: junk when busy, salad when aware ----
interface Food { x: number; y: number; e: string; junk: boolean; age: number; }
const foods: Food[] = [];
const JUNK = ['🍕', '🍔', '🌭', '🍟', '🍩', '🍗'], GOOD = ['🥗', '🥦', '🥕', '🍎', '🥑', '🍓', '🥬'];
interface Pop { x: number; y: number; s: string; a: number; }
const pops: Pop[] = [];
const MINE = ['MINE!', 'mine mine mine', 'move!', 'gimme!!'], THANKS = ['thank you', 'mmm', 'so good', 'enough for all'];
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)]!;

// ---- the seahorse dad and the baby in his pouch ----
const SH_BUSY: [string, string][] = [
  ["Just when I think you couldn't possibly be any dumber...", '...you go and do something like this, and totally redeem yourself!'],
  ["So you're telling me there's a chance. Yeah!", "it's one in a million, dad."],
  ["We got no food! We got no jobs! Our pet's heads are fallin' off!!", 'ew.'],
  ["According to the map, we've only gone four inches!", "it's a tank, dad."],
  ["I'm going to hang by the bar. Put out the vibe.", 'dad, there is no bar.'],
  ["She'll invite us right in for tea and strumpets.", "that's crumpets, dad."],
  ["Life is a fragile thing, Har. One minute you're chewin' on a burger...", '...the next minute you\'re dead meat.'],
  ['No way! We landed on the moon!', "it's the ceiling, dad."],
  ['Hey, you wanna hear the most annoying sound in the world?', 'AAAAAAHHHH'],
  ['I expected the Rocky Mountains to be a little rockier than this.', "that's the gravel, dad."],
  ['You sold my dead bird to a blind kid?', 'he seemed happy.'],
  ["That's as good as money, sir. Those are I.O.U.s.", 'those are bubbles, dad.'],
  ['Yesterday was one of the greatest days of my life!', 'it was a Tuesday.'],
  ['How was your day?', 'Not bad. Fell off the jetway again.'],
  ["I can't believe we swam around all day, and there's not a single job in this tank!", 'Yeah! Unless you wanna work 40 hours a week.'],
  ["I'll give you three-to-one odds. Five to one. Ten to one?", "you're on!"],
  ["That's a lovely accent you have. New Jersey?", 'Austria.'],
  ["You'll have to excuse my friend. He's a little slow.", 'The town is back that way.'],
  ['Pull over!', "No, it's a cardigan, but thanks for noticing."],
  ['I found a rock. I named it Gary.', "dad, that's the tank wall."],
  ["I asked the glass for directions. It didn't say anything.", 'rude.'],
];
const SH_AWARE: [string, string][] = [
  ['Is the water wet? Or is wet the water?', "dad. it's both. it's everything."],
  ['I forgot what I was thinking, so I thought about that.', 'that counts, dad.'],
  ['Choose what to look at! I chose... that rock.', 'great rock, dad.'],
  ["So you're telling me the other fish have problems too?", 'yeah dad. be nice.'],
  ['I waited in line for hours! It was a bubble.', 'still. breathe.'],
  ['I thought the glass was the ocean. It is a very clear wall!', 'now you see it.'],
  ['Whoa. The current has been carrying me this whole time.', 'thanks, current.'],
  ['I just noticed my own fins! They were always there!', 'good eye, dad.'],
  ['Every bubble is going somewhere. Same as me.', 'deep, dad.'],
  ['That fish looked at me funny. Maybe they had a long day.', "that's the whole speech, dad."],
  ['I like it a lot. Not the line. The water.', 'i like it too.'],
  ['Why is everything so blue?', "because we're in it, dad."],
];
let shX = 0, shY = 0, boopT = -99, bitT = -99, nextBit = 25, lastBeat = -1; // bit = the sing-along

interface Mote { x: number; y: number; z: number; }
const motes: Mote[] = Array.from({ length: 90 }, () => ({ x: rnd(0, 1), y: rnd(0, 1), z: rnd(0.2, 1) }));

// the current: a slow drifting field the fish are carried by (the water they never notice)
const flow = (x: number, y: number, t: number) => Math.sin(y * 0.006 + t * 0.4) * 0.35 + Math.sin((x + y) * 0.003 - t * 0.25) * 0.2;

// uniforms when busy, costumes when aware. Drawn in the fish's local space (facing right, head at x~20).
function uniform(kind: number, bow: boolean) {
  ctx.lineWidth = 1.5;
  if (kind === 0) { // top hat
    ctx.save(); ctx.translate(13, -14); ctx.rotate(-0.15); ctx.fillStyle = '#16161c';
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 2.8, 0, 0, 6.29); ctx.fill(); ctx.fillRect(-7, -15, 14, 15); ctx.fillStyle = '#b3202a'; ctx.fillRect(-7, -4, 14, 3); ctx.restore();
  } else if (kind === 1) { // monocle + chain
    ctx.strokeStyle = '#d9b44a'; ctx.beginPath(); ctx.arc(21, -3, 6, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(21, 3); ctx.quadraticCurveTo(24, 12, 16, 15); ctx.stroke();
  } else { // sunglasses
    ctx.fillStyle = '#0b0b10'; ctx.beginPath(); ctx.roundRect(15, -7, 14, 7, 3); ctx.fill();
    ctx.strokeStyle = '#0b0b10'; ctx.beginPath(); ctx.moveTo(15, -4); ctx.lineTo(4, -6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(18, -6, 4, 1.6);
  }
  if (bow) { ctx.fillStyle = '#b3202a'; ctx.beginPath(); ctx.moveTo(14, 12); ctx.lineTo(7, 7); ctx.lineTo(7, 17); ctx.closePath(); ctx.moveTo(14, 12); ctx.lineTo(21, 7); ctx.lineTo(21, 17); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(14, 12, 2.4, 0, 6.29); ctx.fill(); }
}
function costume(kind: number, t: number) {
  if (kind === 0) { // party hat
    ctx.fillStyle = '#e95fa5'; ctx.beginPath(); ctx.moveTo(6, -13); ctx.lineTo(21, -13); ctx.lineTo(14, -34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(9, -19); ctx.lineTo(19, -22); ctx.moveTo(8, -14); ctx.lineTo(18, -17); ctx.stroke();
    ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.arc(14, -35, 3, 0, 6.29); ctx.fill();
  } else if (kind === 1) { // crown
    ctx.fillStyle = '#f2c33a'; ctx.beginPath(); ctx.moveTo(5, -13); ctx.lineTo(4, -26); ctx.lineTo(10, -19); ctx.lineTo(14, -28); ctx.lineTo(18, -19); ctx.lineTo(24, -26); ctx.lineTo(23, -13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d6303a'; ctx.beginPath(); ctx.arc(14, -17, 2, 0, 6.29); ctx.fill();
  } else if (kind === 2) { // propeller beanie
    ctx.fillStyle = '#3b8be0'; ctx.beginPath(); ctx.arc(14, -13, 11, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8e8f0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, -24); ctx.lineTo(14, -28); ctx.stroke();
    const w = Math.cos(t * 18) * 9; ctx.fillStyle = '#e8453c'; ctx.beginPath(); ctx.ellipse(14, -29, Math.abs(w) + 1, 1.8, 0, 0, 6.29); ctx.fill();
  } else { // flower
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#ff9ec4'; ctx.beginPath(); ctx.arc(11 + Math.cos(i * 1.257) * 4, -16 + Math.sin(i * 1.257) * 4, 3.2, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(11, -16, 2.4, 0, 6.29); ctx.fill();
  }
}

// ---- characters: each has a "bleh" disguise (busy) and a "yay" true self (aware) ----
interface Char { hue: number; morph?: boolean; noBody?: boolean; says: [string, string]; blehBack?: (t: number) => void; bleh: (t: number) => void; yayBack?: (t: number) => void; yay: (t: number) => void; }
let curDir = 1; // which way the current fish faces, so text on it can be un-mirrored
const E = (x: number, y: number, rx: number, ry: number, col: string, rot = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 6.29); ctx.fill(); };
const T = (col: string, ...p: number[]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(p[0]!, p[1]!); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!); ctx.closePath(); ctx.fill(); };
const L = (col: string, w: number, ...p: number[]) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0]!, p[1]!); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!); ctx.stroke(); };
const bodyPath = () => { ctx.beginPath(); ctx.moveTo(30, 1); ctx.bezierCurveTo(24, -15, -4, -17, -22, -4); ctx.lineTo(-22, 4); ctx.bezierCurveTo(-4, 17, 22, 15, 30, 1); };
// a swimming four-legged animal: legs paddle, tail wags. Head and details are added by each animal.
function paddle(t: number, body: string, leg: string, tail: string) {
  const wag = Math.sin(t * 10) * 0.5;
  ctx.strokeStyle = tail; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.quadraticCurveTo(-34, -8 + wag * 8, -37, -17 + wag * 10); ctx.stroke();
  for (const x of [-14, -4, 6, 14]) E(x, 12 + Math.sin(t * 7 + x) * 2, 2.8, 6, leg);
  E(-4, 2, 24, 11, body);
}
const CH: Char[] = [
  { hue: 215, says: ['just a regular fish.', 'up, up, and... swim!'], // Clark Kent -> Superman
    bleh: () => { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.roundRect(13, -12, 17, 14, 4); ctx.fill(); ctx.strokeStyle = '#0a0a0a'; ctx.lineWidth = 2.8; ctx.stroke(); L('#0a0a0a', 2.6, 13, -6, 2, -8); ctx.strokeStyle = '#0a0a0a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(18, -18, 4, 3.4, 5.6); ctx.stroke(); },
    yayBack: (t) => { const fl = Math.sin(t * 8) * 4; ctx.fillStyle = '#d1232b'; ctx.beginPath(); ctx.moveTo(10, -12); ctx.quadraticCurveTo(-10, -22 + fl, -42, -10 + fl * 1.5); ctx.lineTo(-37, 14 + fl); ctx.quadraticCurveTo(-12, 16, 8, 10); ctx.closePath(); ctx.fill(); },
    yay: () => { ctx.save(); bodyPath(); ctx.clip(); ctx.fillStyle = '#1f4fbf'; ctx.fillRect(-24, -20, 38, 40); ctx.fillStyle = '#c8232c'; ctx.fillRect(-24, 9, 38, 4); ctx.restore();
      T('#ffd23f', -1, -7, 7, 0, -1, 7, -9, 0); ctx.fillStyle = '#c8232c'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('S', -1, 0.5); } },
  { hue: 32, morph: true, says: ['woof? no. definitely a fish.', 'WOOF!'], // dogfish -> dog
    bleh: () => { E(-6, -6, 6, 5, '#6b3f1f'); E(6, 6, 7, 5, '#6b3f1f'); E(-14, 4, 4, 3.5, '#6b3f1f'); E(11, -6, 4.5, 10, '#5a3418', 0.2); E(29.5, 0, 2.8, 2.4, '#111'); },
    yay: (t) => { paddle(t, '#d9a35f', '#c79a5a', '#d9a35f'); E(-10, -3, 6, 5, '#6b3f1f'); E(4, 6, 6, 4, '#6b3f1f'); E(22, -6, 11, 10, '#d9a35f'); E(31, -2, 7, 5, '#ebc58b'); E(37, -4, 2.5, 2, '#111');
      E(33, 3 + Math.abs(Math.sin(t * 6)) * 1.5, 2, 3, '#ff7a94'); E(25, -9, 2.2, 2.2, '#111'); E(25.7, -9.7, 0.7, 0.7, '#fff'); E(15, -5, 5, 10, '#5a3418', 0.35); } },
  { hue: 28, morph: true, says: ['meow? no. blub.', 'meow.'], // catfish -> cat
    bleh: () => { T('#c4742c', 14, -13, 16, -25, 23, -14); T('#a85f22', 5, -13, 5, -24, 12, -14); for (const x of [-4, 4, 12]) L('rgba(60,30,10,0.5)', 2.5, x, -14, x + 2, -6);
      E(30, 0, 2, 1.6, '#ff8fa3'); for (const y of [-3, 2, 7]) L('rgba(255,255,255,0.85)', 1.2, 28, 2, 41, y); },
    yay: (t) => { const wag = Math.sin(t * 4); ctx.strokeStyle = '#d98a3d'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-24, -2); ctx.bezierCurveTo(-42, -6, -34, -26, -26, -30 + wag * 4); ctx.stroke();
      for (const x of [-14, -4, 6, 14]) E(x, 12 + Math.sin(t * 7 + x) * 2, 2.8, 6, '#c4742c'); E(-4, 2, 24, 11, '#e39a4a'); for (const x of [-14, -6, 2, 10]) L('#7a4217', 2.5, x, -8, x + 1, -2);
      E(21, -6, 10, 9.5, '#e39a4a'); T('#e39a4a', 14, -12, 15, -25, 22, -14); T('#e39a4a', 21, -14, 28, -24, 29, -10); T('#ff9db0', 16, -14, 16, -21, 20, -15);
      E(24, -8, 2.6, 3, '#8be36a'); E(24, -8, 0.8, 2.6, '#111'); E(30, -3, 1.8, 1.4, '#ff8fa3'); for (const y of [-5, -1, 3]) L('rgba(255,255,255,0.9)', 1.1, 28, -2, 40, y); } },
  { hue: 38, morph: true, says: ["rawr. (i'm a fish.)", 'ROAR!'], // lionfish -> lion
    blehBack: undefined,
    bleh: () => { for (let i = 0; i < 8; i++) { const a = -1.9 + i * 0.5; L('#b5561d', 3.5, 12 + Math.cos(a) * 11, Math.sin(a) * 11, 12 + Math.cos(a) * 25, Math.sin(a) * 25); } },
    yay: (t) => { paddle(t, '#d8a04a', '#c58f3d', '#d8a04a'); E(-38, -17 + Math.sin(t * 10) * 4, 4, 4.5, '#8a3d12');
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; L('#8a3d12', 5, 21 + Math.cos(a) * 12, -4 + Math.sin(a) * 12, 21 + Math.cos(a) * 20, -4 + Math.sin(a) * 20); }
      E(21, -4, 15, 15, '#a8501c'); E(22, -3, 10, 10, '#e6b866'); E(14, -17, 3, 3, '#a8501c'); E(29, -16, 3, 3, '#a8501c'); E(26, -6, 1.8, 1.8, '#111'); E(18, -6, 1.8, 1.8, '#111');
      E(26, 1, 5.5, 4, '#f1d29a'); T('#5a2a10', 24, -2, 29, -2, 26.5, 1.2); L('#5a2a10', 1.2, 26.5, 1.2, 26.5, 4); } },
  { hue: 55, says: ["i'm not an angel.", 'bless.'], // angelfish -> angel
    bleh: () => { ctx.strokeStyle = 'rgba(190,170,90,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(16, -20, 8, 2.5, 0, 0, 6.29); ctx.stroke(); },
    yayBack: (t) => { ctx.save(); ctx.translate(2, -8); ctx.rotate(-0.4 - Math.sin(t * 6) * 0.35); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.strokeStyle = 'rgba(150,200,255,0.8)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-4, -34, -28, -40); ctx.quadraticCurveTo(-20, -26, -32, -20); ctx.quadraticCurveTo(-18, -15, -27, -5); ctx.quadraticCurveTo(-10, -2, 0, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); },
    yay: () => { ctx.save(); ctx.shadowColor = '#ffe27a'; ctx.shadowBlur = 10; ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(16, -21, 9, 3, 0, 0, 6.29); ctx.stroke(); ctx.restore();
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(24, 2, 4, 0.3, 2.2); ctx.stroke(); } },
  { hue: 18, says: ['not a clown.', 'honk honk!'], // clownfish -> clown
    bleh: () => { ctx.save(); bodyPath(); ctx.clip(); for (const x of [8, -8]) { ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, -20, 6, 40); ctx.strokeStyle = '#222'; ctx.lineWidth = 0.9; ctx.strokeRect(x - 3, -20, 6, 40); } ctx.restore(); E(30, 1, 2.6, 2.6, '#e32b2b'); },
    yay: (t) => { ['#ff4d6d', '#ffd23f', '#3bceac', '#4d9de0', '#9b5de5'].forEach((c, i) => E([3, 7, 14, 21, 26][i]!, [-12, -19, -22, -19, -12][i]! + Math.sin(t * 5 + i) * 0.8, 6.5, 6.5, c));
      E(31, 1, 4.5, 4.5, '#e32b2b'); E(30, 0, 1.3, 1.3, '#fff'); ctx.strokeStyle = '#c0182b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(21, 3, 7, 0.4, 2.5); ctx.stroke();
      T('#2f6fe0', 13, 14, 4, 8, 4, 20); T('#2f6fe0', 13, 14, 22, 8, 22, 20); E(13, 14, 2.6, 2.6, '#2f6fe0'); E(8, 14, 0.9, 0.9, '#fff'); E(18, 14, 0.9, 0.9, '#fff'); } },
  { hue: 45, morph: true, noBody: true, says: ["i'm just trash.", 'squeek'], // plastic bag -> balloon fish
    bleh: (t) => {
      const fl = Math.sin(t * 3) * 2.5; ctx.save(); ctx.rotate(Math.sin(t * 1.3) * 0.18);
      ctx.strokeStyle = 'rgba(235,240,245,0.75)'; ctx.lineWidth = 2; for (const x of [-7, 7]) { ctx.beginPath(); ctx.ellipse(x, -23, 4.5, 7, 0, 0, 6.29); ctx.stroke(); }
      ctx.fillStyle = 'rgba(232,238,245,0.55)'; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-14, -19);
      ctx.bezierCurveTo(-25, -4, -27, 10, -20, 22); ctx.quadraticCurveTo(-15, 27 + fl, -10, 22 - fl); ctx.quadraticCurveTo(-5, 18 + fl, 0, 23 + fl); ctx.quadraticCurveTo(5, 28 - fl, 10, 22 + fl); ctx.quadraticCurveTo(15, 18 - fl, 20, 22);
      ctx.bezierCurveTo(27, 10, 25, -4, 14, -19); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1; for (const x of [-9, 0, 8]) { ctx.beginPath(); ctx.moveTo(x * 0.6, -16); ctx.quadraticCurveTo(x * 1.3, 2, x * 1.1, 20); ctx.stroke(); }
      E(-8, -6, 4, 9, 'rgba(255,255,255,0.4)', 0.2);
      ctx.save(); if (curDir < 0) ctx.scale(-1, 1); ctx.fillStyle = 'rgba(205,35,40,0.8)'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('THANK', 0, 4); ctx.fillText('YOU', 0, 12); ctx.restore();
      ctx.restore(); },
    yay: (t) => { // a clown's twisted balloon animal: one red balloon, bubbles pinched at the twists. Not a real fish.
      ctx.save(); ctx.rotate(Math.sin(t * 2) * 0.05);
      const H0 = 4, lobe = (x: number, y: number, rx: number, ry: number, ph: number, rot = 0) => {
        const q = 1 + Math.sin(t * 3 + ph) * 0.045; // rubbery squash and stretch
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(q, 1 / q);
        const g = ctx.createRadialGradient(-rx * 0.35, -ry * 0.45, 1, 0, 0, Math.max(rx, ry) * 1.15);
        g.addColorStop(0, `hsl(${H0},100%,80%)`); g.addColorStop(0.5, `hsl(${H0},95%,58%)`); g.addColorStop(1, `hsl(${H0},85%,40%)`);
        ctx.fillStyle = g; ctx.strokeStyle = 'rgba(60,0,10,0.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.29); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-rx * 0.35, -ry * 0.5, rx * 0.34, ry * 0.16, -0.3, 0, 6.29); ctx.fill(); ctx.restore();
      };
      const twist = (x: number, y: number, a: number) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); L('rgba(70,0,12,0.55)', 1.4, -3.5, -2, 3.5, 2); L('rgba(70,0,12,0.55)', 1.4, -3.5, 2, 3.5, -2); ctx.restore(); }; // the little X where the balloon is twisted
      lobe(-34, -7, 9.5, 4.6, 4, -0.7); lobe(-34, 7, 9.5, 4.6, 5, 0.7); // tail loops
      lobe(3, -15, 8, 4.4, 3, 0); lobe(3, 15, 8, 4.4, 2, 0); // fins
      lobe(-18, 0, 11.5, 7.5, 1); lobe(3, 0, 13, 10, 0); lobe(25, 0, 11, 8, 2); // rear, belly, head bubbles
      twist(-29, 0, 0); twist(-8, 0, 0); twist(14, 0, 0); twist(3, -11, 1.57); twist(3, 11, 1.57);
      E(36, 0, 2.6, 2.6, 'hsl(4,80%,30%)'); L('hsl(4,80%,30%)', 2, 37, 0, 40, -2); // the tied nozzle knot, where it was inflated
      ctx.restore(); } },
];
fish.forEach((f) => { const c = CH[f.ch]; if (c) { f.hue = c.hue; f.s = rnd(1.05, 1.4); } });

function drawFish(f: Fish, t: number, a: number) {
  const dir = f.vx >= 0 ? 1 : -1, wag = Math.sin(t * 6 + f.ph) * 0.25, fl = Math.sin(t * 5 + f.ph) * 3;
  curDir = dir; ctx.save();
  ctx.translate(f.x, f.y); ctx.scale(dir * f.s, f.s); ctx.rotate(f.vy * 0.15); ctx.globalAlpha = a;
  const ch = CH[f.ch], bodyA = ch?.noBody ? 0 : ch?.morph ? 1 - level : 1;
  if (ch?.yayBack && level > 0.01) { ctx.globalAlpha = a * level; ch.yayBack(t); }
  if (ch?.blehBack && level < 0.99) { ctx.globalAlpha = a * (1 - level); ch.blehBack(t); }
  ctx.globalAlpha = a * bodyA;
  // unaware: saturated, sharp, self-important. aware: they dim and become part of the scene.
  const sat = 85 - level * 35, lig = 56 - level * 10, h = f.hue;
  const body = ctx.createLinearGradient(0, -15, 0, 15);
  body.addColorStop(0, `hsl(${h},${sat}%,${lig - 14}%)`); body.addColorStop(0.55, `hsl(${h},${sat}%,${lig}%)`); body.addColorStop(1, `hsl(${h + 10},${sat - 15}%,${lig + 24}%)`);
  const fin = `hsla(${h - 8},${sat}%,${lig - 8}%,0.85)`;
  // tail
  ctx.fillStyle = fin; ctx.beginPath(); ctx.moveTo(-18, 0);
  ctx.bezierCurveTo(-28, -4, -36, -16 + wag * 20, -46, -14 + wag * 26); ctx.bezierCurveTo(-40, -4, -40, 4, -46, 14 + wag * 26);
  ctx.bezierCurveTo(-36, 16 + wag * 20, -28, 4, -18, 0); ctx.fill();
  // dorsal + belly fins
  ctx.beginPath(); ctx.moveTo(10, -12); ctx.quadraticCurveTo(0, -27 + fl * 0.5, -17, -8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(4, 12); ctx.quadraticCurveTo(-2, 21, -10, 10); ctx.closePath(); ctx.fill();
  // body
  ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(30, 1);
  ctx.bezierCurveTo(24, -15, -4, -17, -22, -4); ctx.lineTo(-22, 4); ctx.bezierCurveTo(-4, 17, 22, 15, 30, 1); ctx.fill();
  // stripes + scale sheen
  ctx.strokeStyle = `hsla(${h},${sat}%,${lig - 22}%,0.35)`; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  for (const x of [-8, 2]) { ctx.beginPath(); ctx.moveTo(x, -12); ctx.quadraticCurveTo(x - 4, 0, x, 12); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, -9); ctx.quadraticCurveTo(6, -14, 22, -6); ctx.stroke();
  // gill + side fin
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(13, 1, 9, -1, 1); ctx.stroke();
  ctx.fillStyle = fin; ctx.beginPath(); ctx.ellipse(4, 4, 9, 4, 0.5 + fl * 0.05, 0, 6.29); ctx.fill();
  // eye
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(20, -3, 4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#10101c'; ctx.beginPath(); ctx.arc(21, -3, 2.3, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(21.8, -3.9, 0.8, 0, 6.29); ctx.fill();
  if (ch) {
    if (level < 0.99) { ctx.globalAlpha = a * (1 - level); ch.bleh(t); }
    if (level > 0.01) { ctx.globalAlpha = a * level; ch.yay(t); }
  } else {
    if (level < 0.99) { ctx.globalAlpha = a * (1 - level); uniform(f.work, f.id % 2 === 1); }
    if (level > 0.01) { ctx.globalAlpha = a * level; costume(f.play, t); }
  }
  ctx.restore();
}

// ---- set dressing: sand, pebbles, rocks, plants, surface ----
interface Peb { x: number; y: number; r: number; h: number; l: number; }
const PEBS: Peb[] = Array.from({ length: 70 }, () => ({ x: rnd(0, 1), y: rnd(0, 1), r: rnd(2, 6), h: rnd(20, 50), l: rnd(0, 18) }));
const ROCKS: Peb[] = Array.from({ length: 4 }, (_, i) => ({ x: (i + rnd(0.2, 0.8)) / 4, y: 0.2, r: rnd(18, 34), h: rnd(200, 230), l: 0 }));
interface Plant { x: number; h: number; w: number; hue: number; back: boolean; ph: number; }
const PLANTS: Plant[] = Array.from({ length: 16 }, (_, i) => ({ x: (i + rnd(0.1, 0.9)) / 16, h: rnd(70, 190), w: rnd(5, 9), hue: rnd(95, 150), back: i % 2 === 0, ph: rnd(0, 6.28) }));
const floorTop = () => H - 55;

function drawFloor(t: number) {
  const top = floorTop();
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, top);
  for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, top + Math.sin(x * 0.013) * 6 + Math.sin(x * 0.04) * 2);
  ctx.lineTo(W, H); ctx.closePath();
  const g = ctx.createLinearGradient(0, top - 8, 0, H);
  g.addColorStop(0, `hsl(40,${16 + level * 24}%,${30 + level * 12}%)`); g.addColorStop(1, `hsl(35,${12 + level * 14}%,${13 + level * 6}%)`);
  ctx.fillStyle = g; ctx.fill();
  for (const r of ROCKS) {
    const x = r.x * W, y = top + 14, rg = ctx.createRadialGradient(x - r.r * 0.3, y - r.r * 0.5, 2, x, y, r.r * 1.3);
    rg.addColorStop(0, `hsl(${r.h},${8 + level * 14}%,${46 + level * 6}%)`); rg.addColorStop(1, `hsl(${r.h},${8 + level * 14}%,${16 + level * 4}%)`);
    ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(x, y, r.r * 1.4, r.r * 0.8, 0, Math.PI, 0); ctx.fill();
  }
  for (const p of PEBS) {
    const x = p.x * W, y = top + 10 + p.y * (H - top - 16);
    ctx.fillStyle = `hsl(${p.h},${10 + level * 20}%,${34 + p.l}%)`; ctx.beginPath(); ctx.ellipse(x, y, p.r * 1.3, p.r, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(x - p.r * 0.35, y - p.r * 0.35, p.r * 0.45, p.r * 0.3, 0, 0, 6.29); ctx.fill();
  }
  if (level > 0.01) { // caustics: the light, dancing on the sand
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(190,240,255,${0.16 * level})`; ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const x = ((i + 0.5) / 16) * W + Math.sin(t * 0.6 + i) * 30;
      ctx.beginPath(); ctx.ellipse(x, top + 18 + Math.sin(t + i * 2) * 6, 28 + Math.sin(t * 0.8 + i) * 10, 6, 0, 0, 6.29); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPlants(back: boolean, t: number) {
  const amp = 3 + level * 16; // unaware: stiff and still. aware: swaying in the current.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const p of PLANTS) {
    if (p.back !== back) continue;
    const bx = p.x * W, by = floorTop() + 8, n = 9;
    ctx.strokeStyle = `hsl(${p.hue},${22 + level * 38}%,${(back ? 18 : 26) + level * 10}%)`; ctx.lineWidth = p.w;
    ctx.beginPath(); ctx.moveTo(bx, by);
    for (let j = 1; j <= n; j++) ctx.lineTo(bx + Math.sin(t * 0.9 + p.ph + j * 0.5) * amp * (j / n), by - j * (p.h / n));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = p.w * 0.3; ctx.stroke();
  }
}

// ---- treasure chest: click it (or wait) and it burps bubbles ----
let openT = -99, idleT = 14, burpRate = 0.15, burpDur = 2.2; // each burp gets its own strength and length
const chestPos = () => ({ x: W * 0.8, y: floorTop() + 18, k: Math.max(0.8, Math.min(1.3, H / 600)) * 0.95 });
const cbubs: Bub[] = [];
function openChest(t: number) {
  openT = t; burpRate = rnd(0.04, 0.3); burpDur = rnd(1.2, 2.6); const c = chestPos();
  pops.push({ x: c.x, y: c.y - 95 * c.k, s: aware ? '*blub blub*' : '*BURRRP*', a: 1.4 });
  if (aware) { blip(520, 0.35, 'sine', 0.05, 1.6); setTimeout(() => blip(780, 0.35, 'sine', 0.04, 1.5), 180); setTimeout(() => blip(1040, 0.45, 'sine', 0.03, 1.4), 360); }
  else { blip(320, 0.35, 'sawtooth', 0.03, 0.6); setTimeout(() => blip(120, 0.4, 'sawtooth', 0.09, 0.45), 380); }
}
function drawChest(t: number) {
  const c = chestPos(), k = t - openT, lid = k < burpDur ? Math.sin((k / burpDur) * Math.PI) : 0;
  if (lid > 0.15 && Math.random() < burpRate * lid) { const u = Math.random(), r = u < 0.1 ? rnd(8, 12) : u < 0.35 ? rnd(4, 6) : rnd(1.5, 3.5); cbubs.push({ x: c.x + rnd(-22, 22) * c.k, y: c.y - 40 * c.k, r, v: rnd(0.8, 2.4) * (r > 7 ? 0.7 : 1), w: rnd(0, 6) }); } // mostly fizz, a big one about 1 in 10
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.k, c.k);
  const wood = ctx.createLinearGradient(0, -36, 0, 0);
  wood.addColorStop(0, `hsl(25,${45 - level * 15}%,${36 - level * 6}%)`); wood.addColorStop(1, `hsl(22,${45 - level * 15}%,${22 - level * 4}%)`);
  const metal = `hsl(45,${70 - level * 30}%,${52 - level * 10}%)`;
  ctx.fillStyle = wood; ctx.beginPath(); ctx.roundRect(-45, -36, 90, 36, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; for (const y of [-24, -12]) { ctx.beginPath(); ctx.moveTo(-45, y); ctx.lineTo(45, y); ctx.stroke(); }
  ctx.fillStyle = metal; for (const x of [-34, 26]) ctx.fillRect(x, -36, 8, 36);
  if (lid > 0.02) { // inside: dark, then treasure, then glow
    ctx.fillStyle = '#1a0f08'; ctx.beginPath(); ctx.ellipse(0, -36, 43, 6 + lid * 4, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = aware ? '#e8f6ff' : '#f1c232'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(-30 + i * 7.5, -37 - Math.sin(i * 1.7) * 3 * lid, 5, 3, 0, 0, 6.29); ctx.fill(); }
    const gl = ctx.createRadialGradient(0, -40, 2, 0, -40, 70); const gc = aware ? '190,240,255' : '255,220,120';
    gl.addColorStop(0, `rgba(${gc},${0.55 * lid})`); gl.addColorStop(1, `rgba(${gc},0)`); ctx.fillStyle = gl; ctx.fillRect(-80, -110, 160, 120);
  }
  ctx.save(); ctx.translate(-45, -36); ctx.rotate(-lid * 0.75); // lid, hinged on the left
  ctx.fillStyle = wood; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.quadraticCurveTo(45, -44, 90, -8); ctx.lineTo(90, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = metal; for (const x of [11, 71]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, -14 - Math.sin((x / 90) * Math.PI) * 14); ctx.lineTo(x + 8, -14 - Math.sin(((x + 8) / 90) * Math.PI) * 14); ctx.lineTo(x + 8, 0); ctx.fill(); }
  ctx.fillRect(38, -4, 14, 10); ctx.restore(); // lock
  ctx.restore();
  for (let i = cbubs.length - 1; i >= 0; i--) { // burped bubbles, visible in both moods
    const b = cbubs[i]!; b.y -= b.v; b.x += Math.sin(t * 3 + b.w) * 0.5; b.r += 0.01;
    if (b.y < -20) { cbubs.splice(i, 1); continue; }
    ctx.fillStyle = 'rgba(220,245,255,0.18)'; ctx.strokeStyle = 'rgba(230,248,255,0.75)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, Math.max(1, b.r * 0.22), 0, 6.29); ctx.fill();
  }
}

function drawSurface(t: number) {
  ctx.beginPath(); ctx.moveTo(0, 0);
  for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, 14 + Math.sin(x * 0.02 + t * 1.5) * 4 + Math.sin(x * 0.05 - t) * 2);
  ctx.lineTo(W, 0); ctx.closePath(); ctx.fillStyle = `rgba(210,245,255,${0.22 * level})`; ctx.fill();
  ctx.strokeStyle = `rgba(255,255,255,${0.55 * level})`; ctx.lineWidth = 2; ctx.stroke();
}

function drawSeahorse(x: number, y: number, dir: number, sc: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * sc, sc); ctx.rotate(Math.sin(t * 1.2) * 0.06); ctx.lineCap = 'round';
  const col = `hsl(320,${70 - level * 30}%,${62 - level * 12}%)`, lt = `hsl(335,${75 - level * 30}%,${80 - level * 12}%)`;
  ctx.strokeStyle = col; ctx.fillStyle = col;
  ctx.fillStyle = `hsla(335,${75 - level * 30}%,${72 - level * 12}%,0.6)`; ctx.beginPath(); ctx.moveTo(-8, -4); // dorsal fin, fluttering
  for (let i = 0; i <= 4; i++) ctx.lineTo(-22 - Math.sin(t * 9 + i) * 3, 4 + i * 6); ctx.lineTo(-8, 28); ctx.closePath(); ctx.fill(); ctx.fillStyle = col;
  ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(0, -30); ctx.bezierCurveTo(-14, -10, -10, 20, 6, 36); ctx.stroke(); // body
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(6, 36); ctx.bezierCurveTo(16, 48, 10, 62, -2, 58); ctx.bezierCurveTo(-10, 56, -8, 48, -2, 48); ctx.stroke(); // tail
  ctx.beginPath(); ctx.ellipse(2, -38, 13, 11, 0.2, 0, 6.29); ctx.fill(); // head
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(10, -36); ctx.lineTo(28, -34); ctx.stroke(); // snout
  ctx.strokeStyle = `hsla(320,${60 - level * 25}%,${42 - level * 8}%,0.5)`; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-8, 8 + i * 7); ctx.lineTo(-1 + i, 10 + i * 7); ctx.stroke(); }
  ctx.fillStyle = lt; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-16 + Math.sin(i) * 1.5, -22 + i * 11, 3.5, 0, 6.29); ctx.fill(); } // crest
  ctx.beginPath(); ctx.ellipse(6, 2, 15, 16, 0, 0, 6.29); ctx.fill(); // pouch
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(6, -3, 8, 9, 0, 0, 6.29); ctx.fill(); // baby
  ctx.lineWidth = 4; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(10, -3); ctx.lineTo(18, -2); ctx.stroke();
  ctx.fillStyle = '#12121c'; ctx.beginPath(); ctx.arc(8, -6, 1.8, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(5, -41, 3, 0, 6.29); ctx.fill(); // eyes
  ctx.restore();
}
function speech(text: string, x: number, y: number) {
  const ctx = octx; ctx.save(); ctx.font = '15px Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 22, cx = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, x));
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(cx - w / 2, y - 15, w, 30, 14); ctx.fill();
  ctx.fillStyle = '#1b2230'; ctx.fillText(text, cx, y + 1); ctx.restore();
}

function frame(ms: number) {
  const t = ms / 1000; octx.clearRect(0, 0, W, H);
  level += ((aware ? 1 : 0) - level) * 0.02;
  // background: unaware = flat murky dusk. aware = luminous depth gradient.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * level);
  g.addColorStop(0, `rgb(${mix(34, 20)},${mix(40, 120)},${mix(52, 170)})`);
  g.addColorStop(1, `rgb(${mix(26, 4)},${mix(30, 28)},${mix(40, 70)})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  if (level > 0.01) {
    // light shafts
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const x = ((i + 0.5) / 7) * W + Math.sin(t * 0.3 + i) * 60, w = 40 + 30 * Math.sin(t * 0.5 + i * 2);
      const lg = ctx.createLinearGradient(x, 0, x - 120, H);
      lg.addColorStop(0, `rgba(140,220,255,${0.16 * level})`); lg.addColorStop(1, 'rgba(140,220,255,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x - w, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x - 100 + w, H); ctx.lineTo(x - 100 - w, H); ctx.fill();
    }
    ctx.restore();
    // current streamlines
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {
      let x = 0, y = ((i + 0.5) / 26) * H;
      ctx.strokeStyle = `rgba(190,235,255,${0.13 * level})`; ctx.beginPath(); ctx.moveTo(x, y);
      for (; x < W; x += 20) { y += flow(x, y, t) * 6; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // drifting motes
    for (const m of motes) {
      m.x = (m.x + (0.00008 + flow(m.x * W, m.y * H, t) * 0.0001) * m.z + 1) % 1; m.y = (m.y + Math.sin(t * 0.3 + m.x * 9) * 0.00015 + 1) % 1;
      ctx.fillStyle = `rgba(220,245,255,${0.5 * level * m.z})`; ctx.fillRect(m.x * W, m.y * H, 1.5 * m.z + 0.5, 1.5 * m.z + 0.5);
    }
    // bubbles
    if (Math.random() < 0.05 + level * 0.06) bubs.push({ x: rnd(0, W), y: H + 10, r: rnd(2, 7), v: rnd(0.5, 1.6), w: rnd(0, 6) });
    for (let i = bubs.length - 1; i >= 0; i--) {
      const b = bubs[i]!; b.y -= b.v; b.x += Math.sin(t * 2 + b.w) * 0.3;
      if (b.y < -10) { bubs.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(220,245,255,${0.12 * level})`; ctx.strokeStyle = `rgba(220,245,255,${0.6 * level})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.29); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${0.8 * level})`; ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, Math.max(0.8, b.r * 0.22), 0, 6.29); ctx.fill();
    }
  }

  drawFloor(t); drawPlants(true, t);
  if (t > idleT) { openChest(t); idleT = t + rnd(28, 48); }
  drawChest(t);

  // food sinks; junk sinks faster
  ctx.save(); ctx.font = '26px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = foods.length - 1; i >= 0; i--) {
    const o = foods[i]!; o.age += 1 / 60;
    if (o.age > 25) { foods.splice(i, 1); continue; }
    if (o.y < H - 68) { o.y += o.junk ? 1.1 : 0.7; o.x += Math.sin(t * 2 + o.age) * 0.3 + flow(o.x, o.y, t) * level * 0.8; }
    ctx.globalAlpha = Math.min(1, (25 - o.age) / 3); ctx.fillText(o.e, o.x, o.y);
  }
  ctx.restore();

  // fish: swim, carried a little by the current
  for (const f of fish) {
    f.vx += (Math.sign(f.vx) * 1.1 - f.vx) * 0.01;
    f.vy += (flow(f.x, f.y, t) * level * 1.5 - f.vy) * 0.03 + Math.sin(t * 0.7 + f.ph) * 0.004;
    let tgt: Food | null = null, td = 1e9;
    for (const o of foods) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < td) { td = d; tgt = o; } }
    if (tgt && td < 320) { // only nearby fish notice; junk = hurried, salad = calm
      f.vx += (Math.sign(tgt.x - f.x) * (tgt.junk ? 2 : 1.3) - f.vx) * 0.06; f.vy += (Math.max(-1.2, Math.min(1.2, (tgt.y - f.y) * 0.02)) - f.vy) * 0.05;
      if (td < 24 * f.s) {
        foods.splice(foods.indexOf(tgt), 1); blip(tgt.junk ? 180 : 520, 0.07, tgt.junk ? 'square' : 'sine', 0.06);
        if (Math.random() < 0.5) pops.push({ x: f.x, y: f.y - 20, s: pick(tgt.junk ? MINE : THANKS), a: 1 });
      }
    }
    // personal space: fish (and the seahorse) push each other apart, even when chasing the same food
    for (const g of fish) {
      if (g === f) continue;
      const dx = f.x - g.x, dy = f.y - g.y, d = Math.hypot(dx / 2.2, dy) || 0.01, minD = 20 * (f.s + g.s);
      if (d < minD) { const k = Math.min(3, (minD - d) * 0.15) / d; f.x += (dx / 2.2) * k * 2.2; f.y += dy * k; }
    }
    { const dx = f.x - shX, dy = f.y - shY, d = Math.hypot(dx / 1.5, dy) || 0.01, minD = 55 + 20 * f.s; if (d < minD) { const k = Math.min(3, (minD - d) * 0.15) / d; f.x += (dx / 1.5) * k * 1.5; f.y += dy * k; } }
    f.x += f.vx * (1.3 - level * 0.5) + flow(f.x, f.y, t) * level * 0.8; f.y += f.vy;
    if (f.x > W + 60) { f.x = -60; } else if (f.x < -60) { f.x = W + 60; }
    f.y = Math.max(40, Math.min(H - 68, f.y));
    drawFish(f, t, 1 - level * 0.25);
  }

  // seahorse dad + baby
  const sc = Math.max(0.8, Math.min(1.4, H / 600));
  shX = W * 0.5 + Math.sin(t * 0.1) * W * 0.3; shY = H * 0.5 + Math.sin(t * 0.45) * 26;
  drawSeahorse(shX, shY, Math.cos(t * 0.1) >= 0 ? 1 : -1, sc, t);
  if (t > nextBit && t - boopT > 2) { // the sing-along: dad and baby go back and forth, a fish stuck between them
    bitT = t; nextBit = t + rnd(55, 90); lastBeat = -1;
    let nf: Fish | null = null, nd = 1e9; for (const f of fish) { const d = Math.hypot(f.x - shX, f.y - shY); if (d < nd) { nd = d; nf = f; } }
    if (nf) pops.push({ x: nf.x, y: nf.y - 40 * nf.s, s: aware ? '(i was just passing through)' : '(this is not my song)', a: 1.8 });
  }
  const pairs = aware ? SH_AWARE : SH_BUSY, pr = pairs[Math.floor(t / 8) % pairs.length]!, boop = t - boopT < 1.3;
  if (boop) { speech('boop!', shX, shY - 80 * sc); speech('eek!', shX + 70, shY - 10); }
  else if (t - bitT < 4) { // mock - YAH - mock - YAH (aware: wa - TER - wa - TER)
    const b = Math.floor((t - bitT) / 0.5), dad = b % 2 === 0;
    if (b !== lastBeat) { lastBeat = b; blip(dad ? 300 : 520, 0.18, 'triangle', 0.08, dad ? 1 : 1.3); }
    speech(dad ? (aware ? 'wa' : 'mock') : (aware ? 'TER!' : 'YAH!'), dad ? shX : shX + 60, dad ? shY - 80 * sc : shY - 10);
  }
  else if (t % 8 < 4) speech(pr[0], shX, shY - 80 * sc);
  else speech(pr[1], shX + 60, shY - 10);
  octx.font = '16px Georgia,serif'; octx.textAlign = 'center';
  for (let i = pops.length - 1; i >= 0; i--) {
    const q = pops[i]!; q.y -= 0.6; q.a -= 0.012; if (q.a <= 0) { pops.splice(i, 1); continue; }
    octx.fillStyle = `rgba(255,255,255,${q.a})`; octx.fillText(q.s, q.x, q.y);
  }

  drawPlants(false, t);
  if (level > 0.01) drawSurface(t);

  // third layer: compassion. Look closely at any fish and you see what it is carrying.
  let near: Fish | null = null, nd = 70;
  if (level > 0.6) for (const f of fish) { const d = Math.hypot(f.x - mx, f.y - my); if (d < nd) { nd = d; near = f; } }
  if (near) {
    const f = near, pulse = 1 + Math.sin(t * 3) * 0.08;
    ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(f.x, f.y, 42 * f.s * pulse, 0, 6.29); ctx.stroke();
    const g2 = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 90); g2.addColorStop(0, 'rgba(255,240,200,0.25)'); g2.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g2; ctx.fillRect(f.x - 90, f.y - 90, 180, 180);
    octx.font = 'italic 17px Georgia,serif'; octx.textAlign = 'center'; octx.fillStyle = '#fff6dc'; octx.shadowColor = '#000'; octx.shadowBlur = 8;
    const tx = Math.max(150, Math.min(W - 150, f.x)); octx.fillText('this one ' + BATTLES[f.id % BATTLES.length]!, tx, f.y - 50 * f.s); octx.shadowBlur = 0;
    f.vx *= 0.9; // you slow down when you really look
  }

  // glass: the container, only visible when you notice it
  if (level > 0.01) {
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * level})`; ctx.lineWidth = 10; ctx.strokeRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,10,30,${0.35 * level})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  } else {
    // unaware: tunnel vision, a dull vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.7);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  // captions: fish thoughts vs. the water
  if (t - capT > (aware ? 7 : 5)) { capT = t; const L = aware ? WATER : THOUGHTS; setCap(L[capI++ % L.length]!); }
  capEl.classList.toggle('aware', aware);
  requestAnimationFrame(frame);
}

// ---- sound: dry and small when unaware; open, deep water when aware ----
let ac: AudioContext | null = null, lp: BiquadFilterNode, water: GainNode, master: GainNode, muz: GainNode, lush: GainNode, noiseBuf: AudioBuffer;
let soundOn = false, bubTimer = 0;
function initAudio() {
  ac = new AudioContext();
  const n = ac.sampleRate * 4, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } // brown noise
  const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
  lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
  water = ac.createGain(); water.gain.value = 0.25; master = ac.createGain(); master.gain.value = 0;
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 60; lfo.connect(lg).connect(lp.frequency); lfo.start();
  src.connect(lp).connect(water).connect(master).connect(ac.destination); src.start();
  startMusic();
  const bubble = () => {
    if (ac && soundOn) {
      const o = ac.createOscillator(), g = ac.createGain(), f = rnd(500, 1400), t0 = ac.currentTime;
      o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 2.2, t0 + 0.08);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.03 * (0.1 + level * 0.6), t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      o.connect(g).connect(master); o.start(t0); o.stop(t0 + 0.15);
    }
    bubTimer = window.setTimeout(bubble, rnd(250, 1400) / (0.4 + level * 1.6));
  };
  bubble();
}
function applyAudio() {
  if (!ac) return;
  const t = ac.currentTime;
  master.gain.setTargetAtTime(soundOn ? 0.9 : 0, t, 0.3);
  lp.frequency.setTargetAtTime(aware ? 550 : 160, t, 0.8); // muffled -> open
  water.gain.setTargetAtTime(aware ? 0.4 : 0.25, t, 0.8);
  muz.gain.setTargetAtTime(aware ? 0 : 1, t, 1.2); lush.gain.setTargetAtTime(aware ? 1 : 0, t, 1.2); // same tune, two ways of hearing it
}
void bubTimer;

// ---- music: one tune. Busy = tinny supermarket muzak. Aware = the same notes, open and warm. ----
const MEL = [329.63, 392, 440, 392, 329.63, 293.66, 261.63, 293.66, 329.63, 392, 440, 523.25, 440, 392, 329.63, 0];
const CHORDS = [[130.81, 164.81, 196, 246.94], [110, 130.81, 164.81, 196], [87.31, 130.81, 174.61, 220], [130.81, 146.83, 196, 164.81]]; // Cmaj7 Am7 Fmaj7 Cadd9: all friendly to the melody
function startMusic() {
  const a = ac!, STEP = 0.3;
  noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  muz = a.createGain(); lush = a.createGain(); lush.gain.value = 0;
  const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
  const tin = a.createBiquadFilter(); tin.type = 'lowpass'; tin.frequency.value = 2600;
  muz.connect(hp).connect(tin).connect(master);
  const ir = a.createBuffer(2, a.sampleRate * 3, a.sampleRate); // reverb: decaying noise
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.5); }
  const verb = a.createConvolver(); verb.buffer = ir; const wet = a.createGain(); wet.gain.value = 0.3;
  lush.connect(master); lush.connect(verb).connect(wet).connect(master);
  const tone = (f: number, t0: number, dur: number, type: OscillatorType, v: number, att: number, dest: AudioNode, det = 0) => {
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + att); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
  };
  let nextT = a.currentTime + 0.1, step = 0;
  const sched = (n: number, t0: number) => {
    const f = MEL[n % 16]!;
    if (f) { tone(f, t0, 0.2, 'square', 0.035, 0.005, muz); tone(f, t0, 1.3, 'sine', 0.05, 0.03, lush); }
    if (n % 2 === 1) { const s2 = a.createBufferSource(), g = a.createGain(), h = a.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 6000; s2.buffer = noiseBuf; // tick
      g.gain.setValueAtTime(0.03, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04); s2.connect(h).connect(g).connect(muz); s2.start(t0, rnd(0, 1), 0.05); }
    if (n % 8 === 0) { const lp2 = a.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 700; lp2.connect(lush);
      for (const cf of CHORDS[(n / 8) % 4]!) { tone(cf * 2, t0, 2.8, 'sine', 0.018, 1.2, lp2, -3); tone(cf * 2, t0, 2.8, 'sine', 0.018, 1.2, lp2, 3); } }
  };
  setInterval(() => { while (nextT < a.currentTime + 0.4) { sched(step++, nextT); nextT += STEP; } }, 80);
}

// ---- PA announcements: fuzzy and tired when busy, clear and kind when aware ----
const NASAL = (t: string) => '\u0001' + t; // marks a line for the high, nasal voice
const PA_BUSY = [
  NASAL('Cleanup on aisle nine.'), 'Attention customers: there is a child who is lost at the customer service counter. Please get here before the butcher.',
  NASAL('Cleanup on aisle nine. Aisle nine.'), 'Would the owner of a blue fish please report to the front of the tank.',
  'Aisle seven is out of patience. Aisle nine is out of everything.', 'Please keep your carts to the right of the current.',
  NASAL('Cleanup on aisle nine. Again.'), 'Attention customers: the line is now longer.',
];
const PA_AWARE = [
  'Attention customers: there is no cleanup on aisle nine. It is water. It was always water.', 'Attention: the person in front of you may be having a hard day. Please be kind.',
  'Reminder: you decide what to pay attention to.', 'Aisle nine has been cleaned up. By you, noticing it.', 'This is a courtesy announcement. This is water.',
];
let paI = 0;
function announce() {
  const L = aware ? PA_AWARE : PA_BUSY, raw = L[paI++ % L.length]!, nasal = raw.startsWith('\u0001'), text = nasal ? raw.slice(1) : raw;
  paEl.textContent = '📢 ' + text; paEl.className = 'show' + (aware ? ' clear' : ''); setTimeout(() => paEl.classList.remove('show'), 4500 + text.length * 70);
  if (ac && soundOn) {
    const t0 = ac.currentTime;
    blip(aware ? 880 : 784, 0.5, 'sine', aware ? 0.05 : 0.08); setTimeout(() => blip(aware ? 1108 : 622, 0.7, 'sine', aware ? 0.05 : 0.08), 380);
    setTimeout(() => {
      if (!soundOn) return;
      const dur = 1 + text.length * 0.075;
      if (!aware) { // radio static under the voice
        const n = ac!.createBufferSource(), g = ac!.createGain(), bp = ac!.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.6;
        n.buffer = noiseBuf; n.loop = true; const s0 = ac!.currentTime;
        for (let i = 0; i < dur * 30; i++) g.gain.setValueAtTime(Math.random() * 0.05 * (Math.random() < 0.2 ? 2.5 : 1), s0 + i / 30);
        g.gain.setValueAtTime(0, s0 + dur); n.connect(bp).connect(g).connect(master); n.start(s0); n.stop(s0 + dur);
      }
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().find((x) => /^en/i.test(x.lang));
        if (v) u.voice = v; u.rate = aware ? 0.85 : nasal ? 1.1 : 0.95; u.pitch = aware ? 1 : nasal ? 1.8 : 0.75; u.volume = aware ? 0.8 : 0.55; speechSynthesis.speak(u);
      }
    }, 1000);
    void t0;
  }
  setTimeout(announce, rnd(22000, 38000));
}
setTimeout(announce, 9000);
function blip(f: number, d: number, type: OscillatorType, v: number, slide = 1) {
  if (!ac || !soundOn) return;
  const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime; o.type = type;
  o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * slide, t0 + d);
  g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(master); o.start(t0); o.stop(t0 + d + 0.02);
}

// ---- controls ----
const label = () => { awareBtn.textContent = aware ? 'go back to default settings' : 'what the hell is water?'; };
const toggle = () => { aware = !aware; capT = -99; label(); applyAudio(); };
awareBtn.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); toggle(); } });
sndBtn.addEventListener('click', () => {
  if (!ac) initAudio();
  void ac!.resume(); soundOn = !soundOn;
  if (!soundOn && 'speechSynthesis' in window) speechSynthesis.cancel();
  sndBtn.textContent = `sound: ${soundOn ? 'on' : 'off'}`; sndBtn.setAttribute('aria-pressed', String(soundOn)); applyAudio();
});
if (location.hash.includes("aware")) { aware = true; level = 1; }
cv.addEventListener('pointerdown', (e) => {
  if (Math.hypot(e.clientX - shX, e.clientY - shY) < 60) { boopT = performance.now() / 1000; blip(900, 0.15, 'triangle', 0.12, 2.2); return; }
  for (const f of fish) { // click a fish to change its outfit
    if (Math.hypot(e.clientX - f.x, e.clientY - f.y) < 36 * f.s) {
      f.work = (f.work + 1) % 3; f.play = (f.play + 1) % 4; const c = CH[f.ch]; pops.push({ x: f.x, y: f.y - 40 * f.s, s: c ? c.says[aware ? 1 : 0] : aware ? 'lovely!' : 'ooh, fancy', a: 1.6 });
      blip(aware ? 880 : 660, 0.12, 'triangle', 0.07, 1.5); return;
    }
  }
  const ch = chestPos();
  if (Math.hypot(e.clientX - ch.x, e.clientY - (ch.y - 25 * ch.k)) < 60 * ch.k) { if (performance.now() / 1000 - openT > 1.5) openChest(performance.now() / 1000); return; }
  if (foods.length < 40) foods.push({ x: e.clientX, y: e.clientY, e: pick(aware ? GOOD : JUNK), junk: !aware, age: 0 });
});
styBtn.addEventListener('click', () => setStyle(styleI + 1));
addEventListener('keydown', (e) => { if (e.key === 's' || e.key === 'S') setStyle(styleI + 1); });
setStyle(Math.max(0, STYLES.findIndex((x) => location.hash.includes(x.name.replace(' ', '-')))));
label(); requestAnimationFrame(frame);
