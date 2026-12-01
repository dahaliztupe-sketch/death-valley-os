import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 810 });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 400)));
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.click('#btn-new');
await new Promise(r => setTimeout(r, 300));
await p.type('#founder-name', 'يوسف');
await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 60000 });
await p.click('[data-tab="market"]');
await new Promise(r => setTimeout(r, 1000));
console.log(await p.evaluate(() => {
  const m = document.querySelector('#tab-market');
  return JSON.stringify({
    active: m.className,
    cards: m.querySelectorAll('.emp-card').length,
    imgs: m.querySelectorAll('.face img').length,
    htmlLen: m.innerHTML.length,
    firstCard: m.querySelector('.emp-card') ? m.querySelector('.emp-card').innerHTML.slice(0, 300) : null,
    overlays: [...document.querySelectorAll('.modal, .overlay, .backdrop, .chat-card')].map(e => e.className),
  }, null, 1);
}));
await b.close();
