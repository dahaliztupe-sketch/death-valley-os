// مؤثرات صوتية مولّدة بـ Web Audio — بلا ملفات خارجية.
// المتصفحات تمنع الصوت قبل أول تفاعل، لذا تُهيأ عند أول نقرة.

let ctx = null;
let enabled = true;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { ctx = null; }
}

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
  o.connect(g).connect(ctx.destination);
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
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0);
}

function ready() { return ctx && enabled && ctx.state !== 'suspended'; }

// أجواء صوتية: رياح وادي مولّدة إجرائيًا (ضوضاء مصفاة + تموّج بطيء) — بلا ملفات ولا تراخيص.
let ambient = null;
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
  // تموّج بطيء يحاكي هبّات الريح
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(); lfo.start();
  ambient = { src, lfo, gain: g };
}
export function stopAmbient() {
  if (!ambient) return;
  try { ambient.src.stop(); ambient.lfo.stop(); } catch {}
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
