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
await p.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('dvos_save_v1'));
  s.month = 20; s.mrr = 4000;
  s.stats.tones = { honor: 3, smart: 1, bold: 1 };
  s.pendingCrisis = {
    id: 'own-data-breach',
    headline: 'ثغرة في نظامك: بيانات عملائك مكشوفة منذ أسبوع',
    narrative: 'باحث أمني كتب لك بأدب: قاعدة بياناتك مفتوحة منذ أسبوع. لم يستغلها أحد على حد علمه، لكنه سينشر بعد 72 ساعة. أنت الآن بين محام يقول «لا تعلن شيئًا» وفريق يقول «قل الحقيقة». ماذا تفعل؟',
    choices: [
      { label: 'تفاوض مع الباحث: أغلق الثغرة سرًا وأعطه مكافأة' },
      { label: 'أجّل الإعلان حتى يكتمل التحقيق الداخلي' },
      { label: 'اعلن بنفسك للجميع: ما حدث وما أصلحناه وما سنفعله' },
      { label: 'اتصل بأكبر عشرة عملاء بنفسك قبل أن ينشر أحد' },
    ],
  };
  localStorage.setItem('dvos_save_v1', JSON.stringify(s));
  location.reload();
});
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 100000 });
await new Promise(r => setTimeout(r, 2500));
await p.screenshot({ path: '/tmp/v16-breach.png' });
await p.evaluate(() => { document.querySelectorAll('.crisis-btn')[3].click(); });
await new Promise(r => setTimeout(r, 7000));
await p.screenshot({ path: '/tmp/v16-breach-after.png' });
await p.evaluate(() => { const b = [...document.querySelectorAll('[data-tab],button,a')].find(x => /الفريق/.test(x.textContent) && x.offsetParent); if (b) b.click(); });
await new Promise(r => setTimeout(r, 1500));
await p.screenshot({ path: '/tmp/v16-team.png' });
console.log('ok');
await b.close();
