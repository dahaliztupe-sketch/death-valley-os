// Waveform sanity check: runs the real music module in headless Chrome, taps the output, and checks level, clipping, silence, DC offset, NaN and mood contrast.
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url'; import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(root + '/'); const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn('python3', ['-m', 'http.server', '8779'], { cwd: root, stdio: 'ignore' }); await sleep(900);
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'], headless: 'new' });
const p = await b.newPage(); await p.goto('http://localhost:8779/index.html', { waitUntil: 'domcontentloaded' });
const res = await p.evaluate(async () => {
  const m = await import('/js/lib/music.js');
  const ctx = new AudioContext(); await ctx.resume();
  const an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0; an.connect(ctx.destination);
  const proxy = new Proxy(ctx, { get(t, k) { if (k === 'destination') return an; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  const out = {};
  const sample = async (ms) => {
    const buf = new Float32Array(an.fftSize), fb = new Float32Array(an.frequencyBinCount); let peak = 0, sq = 0, n = 0, dc = 0, nan = 0, cs = 0, cw = 0, frames = 0;
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      an.getFloatTimeDomainData(buf); an.getFloatFrequencyData(fb);
      for (const v of buf) { if (!Number.isFinite(v)) nan++; else { peak = Math.max(peak, Math.abs(v)); sq += v * v; dc += v; n++; } }
      for (let i = 1; i < fb.length; i++) { const mag = Math.pow(10, fb[i] / 20); cs += i * mag; cw += mag; }
      frames++; await new Promise(r => setTimeout(r, 60));
    }
    return { peak: +peak.toFixed(3), rms: +Math.sqrt(sq / n).toFixed(4), dc: +(dc / n).toFixed(4), nan, centroidBin: +(cs / (cw || 1)).toFixed(1), frames };
  };
  m.startMusic(proxy); await new Promise(r => setTimeout(r, 3500));
  for (const [name, dark, act, tension] of [['calm-act1', false, 1, 0], ['calm-act3', false, 3, 0], ['tense', false, 2, 1], ['dark', true, 2, 0.2]]) {
    m.setDark(dark); m.setAct(act); m.setTension(tension); await new Promise(r => setTimeout(r, 2500));
    out[name] = await sample(5000);
  }
  m.setDark(false); m.setTension(0);
  for (const k of ['ok', 'sad', 'dark']) { m.stinger(k); await new Promise(r => setTimeout(r, 150)); out['stinger-' + k] = await sample(1800); }
  m.stopMusic(); return out;
});
await b.close(); srv.kill();
let ok = true; const fail = (m) => { ok = false; console.log('FAIL', m); };
for (const [k, v] of Object.entries(res)) {
  console.log(k.padEnd(14), JSON.stringify(v));
  if (v.nan) fail(k + ' has NaN samples');
  if (v.peak > 0.9) fail(k + ' near clipping');
  if (v.rms < 0.002) fail(k + ' is silent');
  if (v.rms > 0.25) fail(k + ' too loud');
  if (Math.abs(v.dc) > 0.02) fail(k + ' DC offset');
}
if (!(res['dark'].centroidBin < res['tense'].centroidBin)) fail('dark mood should be darker (lower spectral centroid) than tense');
if (!(res['calm-act3'].rms >= res['calm-act1'].rms * 0.9)) fail('act 3 should not be quieter than act 1');
console.log(ok ? 'audio-wave OK' : 'audio-wave FAILED'); process.exit(ok ? 0 : 1);
