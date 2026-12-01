import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1.5 });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 400)));
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => sessionStorage.setItem('dv3d', '1'));
await p.click('#btn-new');
await new Promise(r => setTimeout(r, 300));
await p.type('#founder-name', 'يوسف');
await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 60000 });
await new Promise(r => setTimeout(r, 6000));
console.log('scene:', await p.evaluate(() => {
  const host = document.querySelector('#scene-art');
  return host ? JSON.stringify({ stage: host.dataset.stage, canvas: !!host.querySelector('canvas') }) : 'no host';
}));
await p.screenshot({ path: '/tmp/v4-game-3d.png' });
// لقطة ثانية بعد تقديم شهر لتحديث شاشة الإحصاءات
const btn = await p.$('#btn-next-month');
if (btn) { await btn.click(); await new Promise(r => setTimeout(r, 4000)); await p.screenshot({ path: '/tmp/v4-game-3d-m2.png' }); }
await b.close();
console.log('ok');
