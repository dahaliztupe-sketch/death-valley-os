// مؤثرات صوتية مولّدة بـ Web Audio — بلا ملفات خارجية.
// المتصفحات تمنع الصوت قبل أول تفاعل، لذا تُهيأ عند أول نقرة.

let ctx = null;
let enabled = true;
let sfxBus = null, ambBus = null, sfxVol = 1, ambVol = 1;
// ناقلا صوت منفصلان (مؤثرات / أجواء) لضبط مستوى كل منهما من الإعدادات.
function bus(kind) {
  if (!ctx) return null;
  if (kind === 'amb') { if (!ambBus) { ambBus = ctx.createGain(); ambBus.gain.value = ambVol; ambBus.connect(ctx.destination); } return ambBus; }
  if (!sfxBus) { sfxBus = ctx.createGain(); sfxBus.gain.value = sfxVol; sfxBus.connect(ctx.destination); } return sfxBus;
}
export function setSfxVolume(v) { sfxVol = v; if (sfxBus) sfxBus.gain.value = v; }
export function setAmbientVolume(v) { ambVol = v; if (ambBus) ambBus.gain.value = v; }

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { ctx = null; }
}

export function getCtx() { return ctx; }

export function toggleAudio() {
  enabled = !enabled;
  if (!enabled) stopAmbient(); else startAmbient();
  return enabled;
}

function env(node, t0, a, peak, d, end = 0.0001) {
  node.gain.setValueAtTime(0.0001, t0);
  node.gain.linearRampToValueAtTime(peak, t0 + a);
  node.gain.exponentialRampToValueAtTime(end, t0 + a + d);
}

function osc(type, freq, t0, dur, peak = 0.15, freqEnd = null) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  env(g, t0, 0.005, peak, dur);
  o.connect(g).connect(bus('sfx'));
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(t0, dur, peak = 0.12, filterFreq = 2000) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = filterFreq;
  const g = ctx.createGain();
  env(g, t0, 0.004, peak, dur);
  src.connect(f).connect(g).connect(bus('sfx'));
  src.start(t0);
}

function ready() { return ctx && enabled && ctx.state !== 'suspended'; }

// أجواء صوتية إجرائية متدرجة حسب مرحلة اللعبة: رياح وادي، ثم همهمة عميقة، ثم توتر ونبض.
// بلا ملفات ولا تراخيص: كل شيء يُولَّد بـ Web Audio.
const PHASES = [
  { name: 'early', from: 1,  cutoff: 320, wind: 0.035, gust: 0.07, drone: 0,     beat: 0,   pulse: 0 },
  { name: 'mid',   from: 9,  cutoff: 420, wind: 0.04,  gust: 0.11, drone: 0.014, beat: 0.4, pulse: 0 },
  { name: 'late',  from: 18, cutoff: 560, wind: 0.05,  gust: 0.17, drone: 0.022, beat: 3.1, pulse: 0.012 },
];
let ambient = null;
let currentMonth = 1;
function phaseFor(month) {
  let p = PHASES[0];
  for (const ph of PHASES) if (month >= ph.from) p = ph;
  return p;
}
export function ambientPhaseName() { return phaseFor(currentMonth).name; }
function applyPhase(immediate) {
  if (!ambient) return;
  const p = phaseFor(currentMonth);
  const t = ctx.currentTime, k = immediate ? 0.01 : 2.5;
  ambient.filter.frequency.setTargetAtTime(p.cutoff, t, k);
  ambient.gain.gain.setTargetAtTime(p.wind, t, k);
  ambient.lfo.frequency.setTargetAtTime(p.gust, t, k);
  ambient.lfoGain.gain.setTargetAtTime(p.wind * 0.55, t, k);
  ambient.droneGain.gain.setTargetAtTime(p.drone, t, k);
  ambient.droneB.frequency.setTargetAtTime(55 + p.beat, t, k);
  ambient.pulseGain.gain.setTargetAtTime(p.pulse, t, k);
}
export function setAmbientPhase(month) {
  currentMonth = month || 1;
  applyPhase(false);
}
export function startAmbient() {
  if (!ctx || ambient) return;
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { // ضوضاء بنية: أهدأ وأخفت من الضوضاء البيضاء
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 320; filter.Q.value = 0.4;
  const g = ctx.createGain();
  g.gain.value = 0.035;
  const lfo = ctx.createOscillator(); // هبّات الريح
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(bus('amb'));
  // همهمة عميقة: نغمتان متقاربتان تصنعان خفقانًا بطيئًا (يشتد مع تقدم اللعبة)
  const droneGain = ctx.createGain(); droneGain.gain.value = 0;
  const droneA = ctx.createOscillator(); droneA.type = 'sine'; droneA.frequency.value = 55;
  const droneB = ctx.createOscillator(); droneB.type = 'sine'; droneB.frequency.value = 55;
  droneA.connect(droneGain); droneB.connect(droneGain); droneGain.connect(bus('amb'));
  // نبض خافت للمرحلة الأخيرة: كأن الوادي يتنفس
  const pulseGain = ctx.createGain(); pulseGain.gain.value = 0;
  const pulseOsc = ctx.createOscillator(); pulseOsc.type = 'sine'; pulseOsc.frequency.value = 41;
  const pulseLfo = ctx.createOscillator(); pulseLfo.frequency.value = 1.1;
  const pulseLfoGain = ctx.createGain(); pulseLfoGain.gain.value = 0.5;
  pulseLfo.connect(pulseLfoGain).connect(pulseGain.gain);
  pulseOsc.connect(pulseGain).connect(bus('amb'));
  for (const n of [src, lfo, droneA, droneB, pulseOsc, pulseLfo]) n.start();
  ambient = { src, lfo, lfoGain, gain: g, filter, droneGain, droneB, pulseGain, nodes: [src, lfo, droneA, droneB, pulseOsc, pulseLfo] };
  applyPhase(true);
}
export function stopAmbient() {
  if (!ambient) return;
  for (const n of ambient.nodes) { try { n.stop(); } catch {} }
  ambient = null;
}

export const sfx = {
  click() { if (!ready()) return; const t = ctx.currentTime; osc('square', 2400, t, 0.03, 0.08); osc('square', 900, t + 0.02, 0.04, 0.06); },
  keyTick() { if (!ready()) return; osc('square', 3200, ctx.currentTime, 0.015, 0.03); },
  typeTick() { if (!ready()) return; osc('square', 1800 + Math.random() * 500, ctx.currentTime, 0.012, 0.025); },
  staticBurst() { if (!ready()) return; noise(ctx.currentTime, 0.22, 0.1, 3500); },
  chime() { if (!ready()) return; const t = ctx.currentTime; osc('sine', 660, t, 0.18, 0.1); osc('sine', 990, t + 0.09, 0.25, 0.1); },
  applause() {
    if (!ready()) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 14; i++) noise(t + i * 0.035 + Math.random() * 0.02, 0.05, 0.05, 1200 + Math.random() * 1800);
  },
  alarm() {
    if (!ready()) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) { osc('sawtooth', 620, t + i * 0.28, 0.14, 0.09, 480); }
  },
  crash() {
    if (!ready()) return;
    const t = ctx.currentTime;
    noise(t, 0.7, 0.22, 400);
    osc('sine', 220, t, 0.8, 0.2, 38);
    osc('sawtooth', 110, t + 0.05, 0.6, 0.1, 30);
  },
  deal() {
    if (!ready()) return;
    const t = ctx.currentTime;
    [523, 659, 784, 1047].forEach((f, i) => osc('triangle', f, t + i * 0.09, 0.22, 0.09));
  },
};
