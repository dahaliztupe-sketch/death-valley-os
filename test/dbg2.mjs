import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 810 });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 500)));
p.on('console', m => { const t = m.type(); if (t === 'error' || t === 'warning') console.log('[console.' + t + ']', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => sessionStorage.setItem('dv3d', '1'));
await p.click('#btn-new');
await new Promise(r => setTimeout(r, 300));
await p.type('#founder-name', 'يوسف');
await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await new Promise(r => setTimeout(r, 25000));
console.log(await p.evaluate(() => {
  const bs = document.querySelector('#boot-screen');
  return JSON.stringify({ boot: !!bs, bootText: bs ? bs.textContent.slice(0, 120) : null, errs: window.__lastErr || null });
}));
await b.close();
