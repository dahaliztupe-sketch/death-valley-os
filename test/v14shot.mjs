import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 400)));
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => localStorage.clear());
await p.click('#btn-new');
await new Promise(r => setTimeout(r, 300));
await p.type('#founder-name', 'يوسف');
await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 100000 });
await p.waitForFunction(() => {
  const ob = document.querySelector('#onboarding');
  return ob && !ob.classList.contains('hidden');
}, { timeout: 30000 });
await new Promise(r => setTimeout(r, 800));
await p.screenshot({ path: '/tmp/v14-onboarding.png' });
await p.click('#onboard-close');
await new Promise(r => setTimeout(r, 2000));
// نفّذ قرارًا أول لإنشاء الحفظ
await p.type('.term-input', 'اعمل بلا نوم طوال الشهر');
await p.click('.term-send');
await new Promise(r => setTimeout(r, 9000));
await p.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('dvos_save_v1'));
  s.month = 10; s.mrr = 3000; s.highestValuation = 3000000;
  s.pendingCrisis = {
    id: 'buyout-offer',
    headline: 'عملاق تقني يعرض شراء شركتك بالكامل',
    narrative: '«مدار» يعرض 4,200,000$ مقابل شركتك كاملة: فريقك ينتقل بعقود مضمونة، وأنت تخرج براتب تنفيذي وعامين التزام. الرقم أعلى من تقييمك الحالي بـ 40%. توقّع وتخرج من الوادي، أو ترفض وتقاتل مشترٍ صار خصمًا؟',
    choices: [{ label: 'وقّع البيع واخرج فائزًا' }, { label: 'ارفض وقاتل وحدك' }],
  };
  localStorage.setItem('dvos_save_v1', JSON.stringify(s));
  location.reload();
});
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 100000 });
await new Promise(r => setTimeout(r, 2500));
await p.screenshot({ path: '/tmp/v14-buyout.png' });
console.log('ok');
await b.close();
