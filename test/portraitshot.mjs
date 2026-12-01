import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 400)));
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
// بدون 3D: البورتريهات في الواجهة لا تحتاج المشهد
await p.click('#btn-new');
await new Promise(r => setTimeout(r, 300));
await p.type('#founder-name', 'يوسف');
await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 240000 });
await new Promise(r => setTimeout(r, 2000));
// المرشحون يتولدون من الشهر الثاني — نفّذ قرارًا لتقديم شهر
await p.type('.term-input', 'اعمل بلا نوم طوال الشهر');
await p.click('.term-send');
await new Promise(r => setTimeout(r, 6000));
await p.click('[data-tab="market"]');
await new Promise(r => setTimeout(r, 1200));
await p.screenshot({ path: '/tmp/v9-market.png' });
// وظّف أول مرشحين متاحين ثم اعرض تاب الفريق
const hired = await p.evaluate(() => {
  const btns = [...document.querySelectorAll('#tab-market .mini-btn')].filter(b => !b.disabled);
  let n = 0;
  for (const b of btns.slice(0, 3)) { b.click(); n++; }
  return n;
});
await new Promise(r => setTimeout(r, 800));
await p.click('[data-tab="team"]');
await new Promise(r => setTimeout(r, 800));
await p.screenshot({ path: '/tmp/v9-team.png' });
console.log('hired:', hired);
await b.close();
console.log('ok');
