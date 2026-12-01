// موسيقى إلكترونية هادئة مولّدة بالكامل بـ Web Audio (بلا ملفات، بلا ترخيص خارجي).
// تتحول إلى توتر في الأزمات: تسارع، نغمة صغيرة أخفض، وتشويه خفيف.
const KEY = 'dv_music';
let ctx = null, master = null, timer = null, step = 0, nextT = 0, tension = 0, target = 0, on = true;
try { on = localStorage.getItem(KEY) !== '0'; } catch {}
// ثلاث مقامات: هادئ (لا ماجور خماسي)، متوتر (لا صغير مع درجة نصف مخفضة)
const CALM = [57, 60, 64, 67, 69, 72, 76];
const TENSE = [57, 60, 63, 66, 69, 72, 75];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export function musicOn() { return on; }
export function setTension(v) { target = Math.max(0, Math.min(1, v)); }
export function startMusic(audioCtx) {
  if (!on || timer || !audioCtx) return;
  ctx = audioCtx;
  master = ctx.createGain(); master.gain.value = 0.0001;
  master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 3);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
  master.connect(lp).connect(ctx.destination);
  master._lp = lp;
  nextT = ctx.currentTime + 0.2; step = 0;
  timer = setInterval(tick, 120);
}
export function stopMusic() {
  if (timer) { clearInterval(timer); timer = null; }
  if (master) { try { master.gain.cancelScheduledValues(0); master.disconnect(); } catch {} master = null; }
}
export function toggleMusic(audioCtx) {
  on = !on;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {}
  if (on) startMusic(audioCtx || ctx); else stopMusic();
  return on;
}
function note(m, t, dur, type, peak, detune = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = hz(m); o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function tick() {
  if (!ctx || !master) return;
  tension += (target - tension) * 0.08;
  if (master._lp) master._lp.frequency.value = 1500 + tension * 1500;
  const spb = 0.25 - tension * 0.09; // طول الخطوة: أسرع تحت الضغط
  while (nextT < ctx.currentTime + 0.4) {
    const scale = tension > 0.5 ? TENSE : CALM;
    const s = step % 16, bar = Math.floor(step / 16) % 4;
    const root = [0, 5, 3, 4][bar] % 7;
    if (s % 2 === 0 || tension > 0.5) { // أربيج
      const idx = (root + [0, 2, 4, 2, 5, 4, 2, 1][(s >> (tension > 0.5 ? 0 : 1)) % 8]) % 7;
      note(scale[idx] - (tension > 0.5 ? 12 : 0) + 12, nextT, spb * 1.6, tension > 0.5 ? 'sawtooth' : 'triangle', 0.035 + tension * 0.02, (s % 3) * 4);
    }
    if (s === 0) { // طبقة عميقة
      note(scale[root] - 24, nextT, spb * 15, 'sine', 0.09);
      note(scale[(root + 2) % 7] - 12, nextT, spb * 15, 'sine', 0.035, 6);
    }
    if (tension > 0.4 && s % 4 === 0) note(33, nextT, spb * 1.2, 'sine', 0.08 + tension * 0.06); // نبضة
    nextT += spb; step++;
  }
}
