import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 500)));
p.on('console', m => { if (m.type() === 'error') console.log('[console]', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => { localStorage.clear(); });
await p.click('#btn-new');
await new Promise(r => setTimeout(r, 300));
await p.type('#founder-name', 'يوسف');
await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 120000 });
await new Promise(r => setTimeout(r, 3000));
const info = await p.evaluate(() => ({
  ob: !!document.querySelector('#onboarding'),
  hidden: document.querySelector('#onboarding')?.className,
  onboarded: localStorage.getItem('dvos_onboarded'),
  save: !!localStorage.getItem('dvos_save_v1'),
  month: JSON.parse(localStorage.getItem('dvos_save_v1') || '{}').month,
  log: (JSON.parse(localStorage.getItem('dvos_save_v1') || '{}').decisionsLog || []).length,
}));
console.log(JSON.stringify(info));
await b.close();
