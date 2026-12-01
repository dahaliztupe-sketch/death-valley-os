import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 810 });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 400)));
await p.goto('http://127.0.0.1:8901/game.html', { waitUntil: 'domcontentloaded' });
const r = await p.evaluate(() => ({
  coarse: matchMedia('(pointer: coarse)').matches,
  small: Math.min(window.innerWidth, window.innerHeight) < 760,
  mem: navigator.deviceMemory,
  cpu: navigator.hardwareConcurrency,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
}));
console.log('env:', JSON.stringify(r));
const init = await p.evaluate(async () => {
  const { initScene3D } = await import('/js/scene3d.js');
  const host = document.querySelector('#scene-art');
  try {
    const ok = await initScene3D(host, {});
    return { ok, canv: !!document.querySelector('#scene-art canvas') };
  } catch (e) { return { threw: String(e && e.stack || e).slice(0, 300) }; }
});
console.log('manual init:', JSON.stringify(init));
await new Promise(r2 => setTimeout(r2, 2500));
await p.screenshot({ path: '/tmp/dbg-game-3d.png' });
await b.close();
