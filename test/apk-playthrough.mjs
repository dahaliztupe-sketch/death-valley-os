import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
const errors = [];
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
p.on('pageerror', e => errors.push('pageerror: ' + e.message));
const shot = (n) => p.screenshot({ path: `/tmp/apk-${n}.png` });
const clickText = (re) => p.evaluate((src) => {
  const r = new RegExp(src);
  const btns = [...document.querySelectorAll('button')].filter(b => b.offsetParent && r.test(b.textContent));
  if (!btns.length) return null;
  btns[0].click(); return btns[0].textContent.trim();
}, re.source);

await p.goto('http://127.0.0.1:8124/', { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 1200));
console.log('1 modal visible:', await p.evaluate(() => !document.querySelector('#setup-modal').classList.contains('hidden')));
await p.type('#founder-name', 'عبدالرحمن'); await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForNavigation({ waitUntil: 'networkidle0', timeout: 15000 }).catch(() => {});
await new Promise(r => setTimeout(r, 4500));
console.log('2 url:', p.url());
// تخطي بطاقة الترحيب
console.log('3 welcome skipped:', await clickText(/ابدأ/));
await new Promise(r => setTimeout(r, 2500));
await shot('3-month1');
// القرار الأول: اختيار بطاقة ثم تنفيذ
console.log('4 choice picked:', await p.evaluate(() => {
  const c = [...document.querySelectorAll('button, [role=button], .choice, .opt')].filter(b => b.offsetParent && /أطلق الميزة/.test(b.textContent));
  if (!c.length) return null;
  c[0].click(); return c[0].textContent.trim().slice(0, 30);
}));
await new Promise(r => setTimeout(r, 800));
console.log('4 confirmed:', await clickText(/^نفّذ|أكّد|تأكيد/));
await new Promise(r => setTimeout(r, 5000));
await shot('4-after-decision');
// بطاقات العواقب/المتابعة حتى يتقدم الشهر
for (let i = 0; i < 4; i++) {
  const t = await clickText(/تابع|استمر|التالي|حسنًا|فهمت|أكمل/);
  console.log('5 continue', i, ':', t);
  if (!t) break;
  await new Promise(r => setTimeout(r, 2500));
}
await shot('5-month2');
console.log('6 month now:', await p.evaluate(() => document.querySelector('#hud-month .hud-value')?.textContent));
// إعادة دخول التطبيق: العائد يجب أن يذهب لغرفة القيادة مباشرة
await p.goto('http://127.0.0.1:8124/', { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 3000));
console.log('7 reentry:', p.url());
await shot('7-reentry');
console.log('console errors:', errors.length ? '\n  ' + errors.join('\n  ') : 'none');
await b.close();
