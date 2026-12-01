// لقطات بأسلوب المتجر بمقاس هاتف (1080x1920) من اللعبة الفعلية.
import puppeteer from 'puppeteer';
const OUT = 'assets/store';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 540, height: 960, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
const wait = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => localStorage.clear());
await wait(2500);
await p.screenshot({ path: `${OUT}/01-landing.png` });
await p.click('#btn-new'); await wait(400);
await p.type('#founder-name', 'يوسف'); await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 100000 });
const ob = await p.$('#onboarding:not(.hidden)');
if (ob) { await wait(800); await p.screenshot({ path: `${OUT}/02-onboarding.png` }); await p.click('#onboard-close'); await wait(800); }
await wait(1200);
await p.click('.term-input'); await p.type('.term-input', 'اعمل بلا نوم طوال الشهر'); await p.click('.term-send');
await wait(9000);
await p.screenshot({ path: `${OUT}/00-terminal.png` });
await p.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('dvos_save_v1'));
  s.month = 20; s.mrr = 4000; s.cash = 10200; s.stats.tones = { honor: 3, smart: 1, bold: 1 };
  s.flags['seen:own-data-breach'] = 1; s.flags['seen:new-taxes'] = 1; s.flags['seen:funding-winter'] = 2;
  s.booksCollected = ['lean-startup', 'hard-thing'];
  s.pendingCrisis = { id: 'own-data-breach', headline: 'ثغرة في نظامك: بيانات عملائك مكشوفة منذ أسبوع',
    narrative: 'باحث أمني كتب لك بأدب: قاعدة بياناتك مفتوحة منذ أسبوع. لم يستغلها أحد على حد علمه، لكنه سينشر بعد 72 ساعة. ماذا تفعل؟',
    choices: [{ label: 'تفاوض مع الباحث: أغلق الثغرة سرًا وأعطه مكافأة' }, { label: 'أجّل الإعلان حتى يكتمل التحقيق' }, { label: 'اعلن بنفسك للجميع' }, { label: 'اتصل بأكبر عشرة عملاء بنفسك' }] };
  localStorage.setItem('dvos_save_v1', JSON.stringify(s));
  location.reload();
});
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 100000 });
await wait(2500);
await p.screenshot({ path: `${OUT}/03-crisis.png` });
const tab = async (name, file, extra = 1500) => {
  await p.evaluate((n) => document.querySelector(`.tab-btn[data-tab="${n}"]`).click(), name);
  await wait(extra);
  await p.screenshot({ path: `${OUT}/${file}` });
};
await tab('team', '04-leadership.png');
await tab('company', '05-archive.png', 2500);
await p.evaluate(() => { const c = document.querySelector('.codex'); if (c) c.scrollIntoView({ block: 'center' }); });
await wait(800);
await p.screenshot({ path: `${OUT}/05-archive.png` });
console.log('ok');
await b.close();
