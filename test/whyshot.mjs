import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 540, height: 960, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
p.on('console', m => { if (m.type() === 'error') console.log('[c]', m.text().slice(0, 200)); });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
const wait = ms => new Promise(r => setTimeout(r, ms));
const shot = async n => { await p.screenshot({ path: `/downloads/card-${n}.png` }); };
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dvos_cloud_sync', '0'); });
await wait(2000);
await p.click('#btn-new'); await wait(400);
await p.type('#founder-name', 'يوسف'); await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 60000 });
if (await p.$('#onboarding:not(.hidden)')) { await wait(500); await p.click('#onboard-close'); await wait(600); }
await wait(800); await shot('1-decision');
await p.click('.card .opt-c'); await wait(1500); await shot('8-why'); await b.close(); console.log('done');
