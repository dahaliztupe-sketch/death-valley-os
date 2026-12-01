import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
p.on('requestfailed', r => console.log('[reqfail]', r.url().slice(0, 100), r.failure()?.errorText));
const r = await p.evaluate(async () => {
  try {
    const m = await import('https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js');
    return { ok: true, rev: m.REVISION };
  } catch (e) { return { ok: false, err: String(e).slice(0, 200) }; }
});
console.log('cdn import:', JSON.stringify(r));
const webgl = await p.evaluate(() => {
  const c = document.createElement('canvas');
  return !!c.getContext('webgl2');
});
console.log('webgl2:', webgl);
await b.close();
