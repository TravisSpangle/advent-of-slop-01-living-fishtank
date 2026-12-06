import "./style.css";
// Living fishtank, after David Foster Wallace's "This Is Water".
// Unaware: only the fish exist. Aware: the water appears. Sound is synthesized (WebAudio), no assets.
const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

app.innerHTML = `
  <canvas id="c"></canvas>
  <p id="cap" aria-live="polite"></p>
  <div id="ui">
    <button id="aware" type="button"></button>
    <button id="snd" type="button" aria-pressed="false">sound: off</button>
  </div>`;
const cv = document.querySelector<HTMLCanvasElement>('#c')!;
const ctx = cv.getContext('2d')!;
const capEl = document.querySelector<HTMLElement>('#cap')!;
const awareBtn = document.querySelector<HTMLButtonElement>('#aware')!;
const sndBtn = document.querySelector<HTMLButtonElement>('#snd')!;

let W = 0, H = 0;
const resize = () => {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
};
addEventListener('resize', resize); resize();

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
interface Fish { x: number; y: number; vx: number; vy: number; id: number; s: number; hue: number; ph: number; }
const fish: Fish[] = Array.from({ length: 9 }, (_, id) => ({ id,
  x: rnd(0, 1) * innerWidth, y: rnd(0.2, 0.8) * innerHeight, vx: rnd(-1, 1) || 0.5, vy: 0,
  s: rnd(0.7, 1.5), hue: rnd(10, 50) + (Math.random() < 0.3 ? 170 : 0), ph: rnd(0, 6.28),
}));
interface Bub { x: number; y: number; r: number; v: number; w: number; }
const bubs: Bub[] = [];
interface Mote { x: number; y: number; z: number; }
const motes: Mote[] = Array.from({ length: 90 }, () => ({ x: rnd(0, 1), y: rnd(0, 1), z: rnd(0.2, 1) }));

// the current: a slow drifting field the fish are carried by (the water they never notice)
const flow = (x: number, y: number, t: number) => Math.sin(y * 0.006 + t * 0.4) * 0.35 + Math.sin((x + y) * 0.003 - t * 0.25) * 0.2;

function drawFish(f: Fish, t: number, a: number) {
  const dir = f.vx >= 0 ? 1 : -1;
  const wag = Math.sin(t * 6 + f.ph) * 0.25;
  ctx.save();
  ctx.translate(f.x, f.y); ctx.scale(dir * f.s, f.s); ctx.rotate(f.vy * 0.15);
  // unaware: saturated, sharp, self-important. aware: they dim and become part of the scene.
  const sat = 85 - level * 35, lig = 58 - level * 12;
  ctx.fillStyle = `hsla(${f.hue},${sat}%,${lig}%,${a})`;
  ctx.beginPath(); ctx.ellipse(0, 0, 26, 12, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-40, -11 + wag * 20); ctx.lineTo(-40, 11 + wag * 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = `rgba(10,10,20,${a})`; ctx.beginPath(); ctx.arc(14, -3, 2.2, 0, 6.29); ctx.fill();
  ctx.restore();
}

function frame(ms: number) {
  const t = ms / 1000;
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
      ctx.strokeStyle = `rgba(220,245,255,${0.6 * level})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.29); ctx.stroke();
    }
  }

  // fish: swim, carried a little by the current
  for (const f of fish) {
    f.vx += (Math.sign(f.vx) * 1.1 - f.vx) * 0.01;
    f.vy += (flow(f.x, f.y, t) * level * 1.5 - f.vy) * 0.03 + Math.sin(t * 0.7 + f.ph) * 0.004;
    f.x += f.vx * (1.3 - level * 0.5) + flow(f.x, f.y, t) * level * 0.8; f.y += f.vy;
    if (f.x > W + 60) { f.x = -60; } else if (f.x < -60) { f.x = W + 60; }
    f.y = Math.max(40, Math.min(H - 40, f.y));
    drawFish(f, t, 1 - level * 0.25);
  }

  // third layer: compassion. Look closely at any fish and you see what it is carrying.
  let near: Fish | null = null, nd = 70;
  if (level > 0.6) for (const f of fish) { const d = Math.hypot(f.x - mx, f.y - my); if (d < nd) { nd = d; near = f; } }
  if (near) {
    const f = near, pulse = 1 + Math.sin(t * 3) * 0.08;
    ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(f.x, f.y, 42 * f.s * pulse, 0, 6.29); ctx.stroke();
    const g2 = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 90); g2.addColorStop(0, 'rgba(255,240,200,0.25)'); g2.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g2; ctx.fillRect(f.x - 90, f.y - 90, 180, 180);
    ctx.font = 'italic 17px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff6dc'; ctx.shadowColor = '#000'; ctx.shadowBlur = 8;
    const tx = Math.max(150, Math.min(W - 150, f.x)); ctx.fillText('this one ' + BATTLES[f.id % BATTLES.length]!, tx, f.y - 50 * f.s); ctx.shadowBlur = 0;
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
let ac: AudioContext | null = null, lp: BiquadFilterNode, water: GainNode, master: GainNode;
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
  const bubble = () => {
    if (ac && soundOn) {
      const o = ac.createOscillator(), g = ac.createGain(), f = rnd(500, 1400), t0 = ac.currentTime;
      o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 2.2, t0 + 0.08);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.06 * (0.1 + level), t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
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
  lp.frequency.setTargetAtTime(aware ? 900 : 160, t, 0.8); // muffled -> open
  water.gain.setTargetAtTime(aware ? 1.0 : 0.25, t, 0.8);
}
void bubTimer;

// ---- controls ----
const label = () => { awareBtn.textContent = aware ? 'go back to default settings' : 'what the hell is water?'; };
const toggle = () => { aware = !aware; capT = -99; label(); applyAudio(); };
awareBtn.addEventListener('click', toggle);
addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); toggle(); } });
sndBtn.addEventListener('click', () => {
  if (!ac) initAudio();
  void ac!.resume(); soundOn = !soundOn;
  sndBtn.textContent = `sound: ${soundOn ? 'on' : 'off'}`; sndBtn.setAttribute('aria-pressed', String(soundOn)); applyAudio();
});
if (location.hash === "#aware") { aware = true; level = 1; }
label(); requestAnimationFrame(frame);
