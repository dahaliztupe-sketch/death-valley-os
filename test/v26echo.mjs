import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 540, height: 960, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
const wait = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dvos_cloud_sync', '0'); });
await wait(1500);
await p.click('#btn-new'); await wait(400);
await p.type('#founder-name', 'يوسف'); await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 60000 });
if (await p.$('#onboarding:not(.hidden)')) { await wait(500); await p.click('#onboard-close'); await wait(600); }
let found = false;
for (let i = 0; i < 120 && !found; i++) {
  const t = await p.evaluate(() => document.querySelector('#card-screen .card')?.innerText || '');
  if (t.includes('صدى قرارك')) { found = true; await wait(500); await p.screenshot({ path: '/downloads/v26-echo.png' }); console.log('ECHO at step', i); break; }
  await p.click('.card .big-btn').catch(() => {}); await wait(450);
}
console.log('found', found);
await b.close();
