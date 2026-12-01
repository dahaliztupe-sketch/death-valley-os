import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 540, height: 960, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
p.on('console', m => { if (m.type()==='error') console.log('[c]', m.text().slice(0,200)); }); p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
p.on('framenavigated', f => { if (f === p.mainFrame()) console.log('NAV', f.url()); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const shot = async n => { await p.screenshot({ path: `/downloads/card-${n}.png` }); };
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dvos_cloud_sync', '0'); });
await wait(1500);
await p.click('#btn-new'); await wait(400);
await p.type('#founder-name', 'يوسف'); await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 60000 });
if (await p.$('#onboarding:not(.hidden)')) { await wait(500); await p.click('#onboard-close'); await wait(600); }
await wait(500);
for (let i=0;i<6;i++){ if(await p.evaluate(()=>!!localStorage.getItem('dvos_save_v1'))) break; await p.click('.card .big-btn').catch(()=>{}); await wait(800);} 
const keys = await p.evaluate(() => Object.keys(localStorage)); console.log(keys);
await p.evaluate(() => { for (const k of Object.keys(localStorage)) { try { const o = JSON.parse(localStorage[k]); if (o && typeof o.cash === 'number') { o.cash = -60000; localStorage[k] = JSON.stringify(o); console.log('patched', k); } } catch {} } });
await p.reload({ waitUntil: 'domcontentloaded' }); await wait(2500);
await shot('6-before-end');
for (let i = 0; i < 60; i++) {
  if (await p.$('#postmortem:not(.hidden)')) { console.log('POSTMORTEM at', i); await wait(800); await shot('5-end'); break; }
  const t = await p.evaluate(() => { const c = document.querySelector('#card-screen .card'); return c ? (c.querySelector('.opt-list') ? 'D' : c.querySelector('.choice-row') ? 'C' : 'B') : 'none'; });
  await p.click('.card .big-btn').catch(e => console.log('clickfail', t)); await wait(500);
}
console.log(await p.evaluate(()=>({pm:document.querySelector('#postmortem')?.className, len:document.querySelector('#postmortem')?.innerHTML.length, root:document.querySelector('#card-screen')?.innerHTML.length, st:JSON.parse(localStorage.dvos_save_v1).gameOver}))); await shot('7-after'); console.log('done'); await b.close();
