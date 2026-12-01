import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1.5 });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 400)));
p.on('console', m => { if (m.type() !== 'log') console.log('[c]', m.type(), m.text().slice(0, 150)); });
await p.goto('http://127.0.0.1:8901/index.html?force3d=1', { waitUntil: 'domcontentloaded' });
await p.click('#btn-new');
await new Promise(r => setTimeout(r, 300));
await p.type('#founder-name', 'يوسف');
await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await new Promise(r => setTimeout(r, 6000));
console.log('url:', p.url());
console.log('env:', await p.evaluate(() => JSON.stringify({
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  coarse: matchMedia('(pointer: coarse)').matches,
  mem: navigator.deviceMemory, cpu: navigator.hardwareConcurrency,
  search: location.search,
})));
console.log('scene:', await p.evaluate(() => {
  const host = document.querySelector('#scene-art');
  return host ? JSON.stringify({ stage: host.dataset.stage, html: host.innerHTML.slice(0, 60) }) : 'no host';
}));
await b.close();
