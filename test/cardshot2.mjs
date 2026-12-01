import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 540, height: 960, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
p.on('framenavigated', f => { if (f === p.mainFrame()) console.log('NAV', f.url()); }); p.on('console', m => { if (m.type() === 'error') console.log('[c]', m.text().slice(0, 200)); });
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
await p.click('.card .big-btn'); await wait(1200); await shot('2-beat');
for (let i = 0; i < 400; i++) { const t = await p.evaluate(() => { const c = document.querySelector('#card-screen .card'); return c ? (c.querySelector('.card-kicker')?.textContent || '') + '|' + (c.querySelectorAll('.opt-list').length ? 'DECISION' : 'beat') + (c.querySelector('.choice-row') ? '|CRISIS' : '') : 'none'; }); console.log(i, t); if (t.includes('CRISIS')) { await p.click('.card .big-btn'); await wait(300); continue; } if (await p.$('#postmortem:not(.hidden)')) { await shot('5-end'); break; } if (t.includes('DECISION')) { await p.click('.card .big-btn'); await wait(450); continue; } await p.click('.card .big-btn'); await wait(300); if (i === 1) await shot('2b-beat'); }
await p.click('.card-bar .bar-btn:last-child').catch(() => {}); await wait(600); await shot('4-drawer');
await b.close(); console.log('done');
