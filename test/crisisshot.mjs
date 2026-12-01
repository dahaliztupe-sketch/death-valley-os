import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 400)));
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.click('#btn-new');
await new Promise(r => setTimeout(r, 300));
await p.type('#founder-name', 'يوسف');
await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 240000 });
await new Promise(r => setTimeout(r, 2000));
// نفّذ قرارًا أول لإنشاء الحفظ
await p.type('.term-input', 'اعمل بلا نوم طوال الشهر');
await p.click('.term-send');
await new Promise(r => setTimeout(r, 7000));
// ازرع أزمة معلقة في الحفظ ثم أعد التحميل لعرض زري الخيار
await p.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('dvos_save_v1'));
  s.pendingCrisis = {
    id: 'server-outage',
    headline: 'انقطاع عالمي كبير في خدمات الحوسبة السحابية',
    choices: [{ label: 'اعتذر وعوّض المتضررين' }, { label: 'بيان تقني يشرح أن الخطأ ليس خطأك' }],
  };
  localStorage.setItem('dvos_save_v1', JSON.stringify(s));
  location.reload();
});
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 240000 });
await new Promise(r => setTimeout(r, 2500));
await p.screenshot({ path: '/tmp/v12-crisis.png' });
// اختر الخيار الأول واعرض النتيجة
await p.evaluate(() => { document.querySelector('.crisis-btn').click(); });
await new Promise(r => setTimeout(r, 6000));
await p.screenshot({ path: '/tmp/v12-crisis-after.png' });
console.log('ok');
await b.close();
