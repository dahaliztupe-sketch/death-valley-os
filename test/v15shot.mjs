import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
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
const ob = await p.$('#onboarding:not(.hidden)');
if (ob) { await p.click('#onboard-close'); await new Promise(r => setTimeout(r, 1000)); }
await new Promise(r => setTimeout(r, 1500));
// تفاعل لبدء الصوت والأجواء ثم تحقق من عدم وجود أخطاء
await p.click('.term-input');
await p.type('.term-input', 'اعمل بلا نوم طوال الشهر');
await p.click('.term-send');
await new Promise(r => setTimeout(r, 9000));
// ازرع أزمة العاصفة الأخيرة بثلاثة خيارات
await p.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('dvos_save_v1'));
  s.month = 19; s.mrr = 4000;
  s.pendingCrisis = {
    id: 'final-storm',
    headline: 'العاصفة الأخيرة: السوق كله يهتز قبل خط النهاية',
    narrative: 'على بعد أشهر من سنتك الثانية، اجتمع عليك كل شيء: موجة تسريحات في القطاع، عميلان كبيران يراجعان عقديهما، ومنافس يتقاتل على البقاء مثلك تمامًا. الوادي يقاتل أعنف ما يقاتل عندما يشعر أنك أوشكت على النجاة. كيف تعبر العاصفة الأخيرة؟',
    choices: [
      { label: 'ثبّت السفينة: لا قرارات كبيرة حتى تمر' },
      { label: 'هاجم وسط الفوضى: وظّف من سُرّحوا واخطف العملاء القلقين' },
      { label: 'فاوض منافسك المنهك على هدنة متبادلة' },
    ],
  };
  localStorage.setItem('dvos_save_v1', JSON.stringify(s));
  location.reload();
});
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 100000 });
await new Promise(r => setTimeout(r, 2500));
await p.screenshot({ path: '/tmp/v15-storm.png' });
// اختر الخيار الثالث
await p.evaluate(() => { document.querySelectorAll('.crisis-btn')[2].click(); });
await new Promise(r => setTimeout(r, 6000));
await p.screenshot({ path: '/tmp/v15-storm-after.png' });
console.log('ok');
await b.close();
