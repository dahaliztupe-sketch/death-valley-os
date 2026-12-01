import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.goto('http://127.0.0.1:8901/test/viewer.html', { waitUntil: 'domcontentloaded' });
const r = await p.evaluate(async () => {
  const out = {};
  try { const t = await import('three'); out.three = t.REVISION; } catch (e) { out.threeErr = String(e).slice(0, 200); }
  try { await import('three/addons/postprocessing/EffectComposer.js'); out.composer = 'ok'; } catch (e) { out.composerErr = String(e).slice(0, 200); }
  return out;
});
console.log(JSON.stringify(r, null, 1));
await b.close();
