import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 540, height: 960, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dvos_cloud_sync', '0'); });
await wait(1200);
await p.click('#btn-new'); await wait(300);
await p.type('#founder-name', 'يوسف'); await p.type('#company-name', 'نقطة');
const t0 = Date.now();
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen') && (document.querySelector('#card-screen .opt-list') && !document.querySelector('#onboarding:not(.hidden)') || document.querySelector('#onboarding:not(.hidden)')), { timeout: 60000, polling: 50 });
const t1 = Date.now() - t0;
console.log('ms from start click to first decision card:', t1, '| tip shown:', await p.evaluate(() => !!document.querySelector('.ftue-tip')));
if (await p.$('#onboarding:not(.hidden)')) { await p.screenshot({ path: '/downloads/v27-ob.png' }); const t2=Date.now(); await p.click('#onboard-close'); await wait(500); console.log('onboarding tapped'); }
await wait(300); await p.screenshot({ path: '/downloads/v27-ftue.png' });
await b.close();
