// لعب حقيقي داخل WebView الجهاز نفسه عبر Chrome DevTools Protocol.
// السبب: لوحة مفاتيح Maestro لا تُودع النص في WebView قديم (تأليف IME بلا commit)،
// وزر الرجوع/التمريرة السفلية تخرج من التطبيق على أندرويد 10+.
// هذا السكربت يقود الصفحة مباشرة داخل WebView الحقيقي: نفس المحرّك، نفس القياسات.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import puppeteer from 'puppeteer';

const APP_ID = 'com.dahaliztupe.deathvalleyos';
const SHOTS = process.env.SHOTS_DIR || 'e2e-shots';
const PORT = 9222;
mkdirSync(SHOTS, { recursive: true });

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const ok = (name, cond, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
  if (!cond) fails.push(name);
};

function launchApp() {
  adb('shell', 'am', 'force-stop', APP_ID);
  adb('shell', 'monkey', '-p', APP_ID, '-c', 'android.intent.category.LAUNCHER', '1');
}

const getJson = (path) => new Promise((resolve, reject) => {
  http.get(`http://127.0.0.1:${PORT}${path}`, (r) => {
    let d = '';
    r.on('data', (c) => (d += c));
    r.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
  }).on('error', reject);
});

async function attach() {
  // مقبس WebView القابل للتنقيح يظهر بعد إقلاع الصفحة
  let sock = '';
  for (let i = 0; i < 45 && !sock; i++) {
    try {
      const out = adb('shell', 'cat', '/proc/net/unix');
      const m = out.match(/webview_devtools_remote_\d+/);
      if (m) sock = m[0];
    } catch {}
    if (!sock) await sleep(1000);
  }
  if (!sock) throw new Error('لم يظهر مقبس webview_devtools_remote');
  adb('forward', `tcp:${PORT}`, `localabstract:${sock}`);
  for (let i = 0; i < 30; i++) {
    try {
      const list = await getJson('/json');
      const t = list.find((x) => x.type === 'page' && /localhost/.test(x.url || '')) || list.find((x) => x.type === 'page');
      if (t && t.webSocketDebuggerUrl) {
        const b = await puppeteer.connect({ browserWSEndpoint: t.webSocketDebuggerUrl, defaultViewport: null });
        const pages = await b.pages();
        const p = pages.find((x) => /localhost/.test(x.url())) || pages[0];
        if (p) return { browser: b, page: p };
        await b.disconnect();
      }
    } catch {}
    await sleep(1000);
  }
  throw new Error('تعذّر الاتصال بـ CDP');
}

const visible = (p, sel) => p.evaluate((s) => {
  const e = document.querySelector(s);
  if (!e) return false;
  const r = e.getBoundingClientRect();
  const st = getComputedStyle(e);
  return !e.closest('.hidden') && st.visibility !== 'hidden' && st.display !== 'none' && r.width > 1 && r.height > 1;
}, sel);

const clickText = (p, src) => p.evaluate((s) => {
  const r = new RegExp(s);
  const b = [...document.querySelectorAll('button, [role=button], .choice, .opt, .bg-option')]
    .filter((x) => x.offsetParent && r.test(x.textContent));
  if (!b.length) return null;
  b[0].click();
  return b[0].textContent.trim().slice(0, 40);
}, src);

const shot = async (p, name) => { await p.screenshot({ path: `${SHOTS}/${name}.png` }); };

launchApp();
let { browser, page } = await attach();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

// 1) الغلاف ثم نافذة التأسيس على زيارة أولى
await page.waitForFunction(() => {
  const c = document.querySelector('#setup-modal .modal-card');
  if (!c) return false;
  const r = c.getBoundingClientRect();
  return r.width > 1 && r.height > 1;
}, { timeout: 60000 });
await sleep(1500);
ok('1 نافذة التأسيس ظاهرة', await visible(page, '#setup-modal .modal-card'), page.url());
await shot(page, '01-setup');

// 2) الكتابة داخل الحقول (محرّك الجهاز الحقيقي)
await page.click('#founder-name');
await page.type('#founder-name', 'عبدالرحمن', { delay: 40 });
await page.click('#company-name');
await page.type('#company-name', 'نقطة', { delay: 40 });
const vals = await page.evaluate(() => ({
  f: document.querySelector('#founder-name').value,
  c: document.querySelector('#company-name').value,
}));
ok('2 الحقول استلمت النص', vals.f === 'عبدالرحمن' && vals.c === 'نقطة', JSON.stringify(vals));
await shot(page, '02-setup-filled');

// 3) زر البدء: يجب أن يكون داخل الشاشة بلا تمرير على القياسات الصغيرة
const box = await page.evaluate(() => {
  const r = document.querySelector('#btn-start').getBoundingClientRect();
  return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), vh: innerHeight, vw: innerWidth };
});
ok('3 زر البدء داخل الشاشة', box.bottom <= box.vh && box.top >= 0, JSON.stringify(box));
await page.evaluate(() => document.querySelector('#btn-start').click());
await page.waitForFunction(() => /game\.html/.test(location.pathname), { timeout: 30000 }).catch(() => {});
await sleep(5000);
ok('4 دخلنا اللعبة', /game\.html/.test(page.url()), page.url());
await shot(page, '04-after-start');

// 5) بطاقة الترحيب
const welcome = await page.evaluate(() => document.body.innerText.includes('أول مرة في الوادي'));
ok('5 بطاقة الترحيب', welcome);
console.log('  skipped:', await clickText(page, '^ابدأ$|ابدأ'));
await sleep(2500);
await shot(page, '05-month1');

// 6) قرار الشهر الأول ثم تنفيذه
const choice = await clickText(page, 'أطلق الميزة');
ok('6 بطاقة قرار موجودة', !!choice, choice || '');
await sleep(1000);
const conf = await clickText(page, '^نفّذ|أكّد|تأكيد');
ok('6b تأكيد القرار', !!conf, conf || '');
await sleep(6000);
await shot(page, '06-after-decision');

// 7) بطاقات العواقب حتى يتقدم الشهر
for (let i = 0; i < 5; i++) {
  const t = await clickText(page, 'تابع|استمر|التالي|حسنًا|فهمت|أكمل');
  console.log('7 continue', i, ':', t);
  if (!t) break;
  await sleep(2500);
}
const month = await page.evaluate(() => document.querySelector('#hud-month .hud-value')?.textContent?.trim() || '');
ok('7 تقدّم الشهر إلى 2', month === '2', 'month=' + month);
await shot(page, '07-month2');

// 8) إعادة الدخول: العائد يذهب لصفحة اللعب مباشرة
browser.disconnect();
launchApp();
({ browser, page } = await attach());
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await sleep(6000);
const reentry = page.url();
const setupAgain = await visible(page, '#setup-modal .modal-card');
ok('8 إعادة الدخول بلا نافذة تأسيس', !setupAgain, reentry);
await shot(page, '08-reentry');

ok('9 بلا أخطاء console', errors.length === 0, errors.slice(0, 3).join(' | '));

try { writeFileSync(`${SHOTS}/device-screen.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'])); } catch {}
browser.disconnect();
console.log(fails.length ? `\nFAILED: ${fails.join(', ')}` : '\nALL PASS');
process.exit(fails.length ? 1 : 0);
