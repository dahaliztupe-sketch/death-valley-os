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

function pkgPid() {
  try { return adb('shell', 'pidof', APP_ID).trim().split('\n')[0].trim(); } catch { return ''; }
}

function launchApp() {
  adb('shell', 'am', 'force-stop', APP_ID);
  let comp = '';
  try {
    const out = adb('shell', 'cmd', 'package', 'resolve-activity', '--brief', APP_ID).trim();
    comp = out.split('\n').pop().trim();
  } catch {}
  if (!comp || !comp.includes('/')) comp = APP_ID + '/.MainActivity';
  console.log('launch:', comp);
  adb('shell', 'am', 'start', '-W', '-n', comp);
  return comp;
}

const getJson = (path) => new Promise((resolve, reject) => {
  const req = http.get(`http://127.0.0.1:${PORT}${path}`, (r) => {
    let d = '';
    r.on('data', (c) => (d += c));
    r.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(new Error('رد غير JSON: ' + d.slice(0, 120))); } });
  });
  req.on('error', reject);
  req.setTimeout(5000, () => req.destroy(new Error('مهلة /json')));
});

async function attach() {
  // انتظر عملية التطبيق ثم صِل إلى مقبس التنقيح الخاص بها
  let pid = '';
  for (let i = 0; i < 60 && !pid; i++) { pid = pkgPid(); if (!pid) await sleep(1000); }
  if (!pid) throw new Error('التطبيق لم يعمل (لا pid)');
  console.log('pid:', pid);
  const sock = `webview_devtools_remote_${pid}`;
  try { adb('forward', '--remove-all'); } catch {}
  const fwd = adb('forward', `tcp:${PORT}`, `localabstract:${sock}`).trim();
  console.log('forward:', fwd || '(ok)', '|', adb('forward', '--list').trim());

  let lastErr = '';
  for (let i = 0; i < 45; i++) {
    try {
      const list = await getJson('/json');
      const t = list.find((x) => x.type === 'page' && /localhost/.test(x.url || '')) || list.find((x) => x.type === 'page');
      if (t && t.webSocketDebuggerUrl) {
        const b = await puppeteer.connect({ browserWSEndpoint: t.webSocketDebuggerUrl, defaultViewport: null });
        const pages = await b.pages();
        const p = pages.find((x) => /localhost/.test(x.url())) || pages[0];
        if (p) { console.log('attached:', p.url()); return { browser: b, page: p }; }
        await b.disconnect();
        lastErr = 'لا صفحة في الهدف';
      } else {
        lastErr = 'أهداف: ' + JSON.stringify(list).slice(0, 200);
      }
    } catch (e) {
      lastErr = e.message;
    }
    if (i % 10 === 9) console.log(`محاولة ${i + 1}: ${lastErr}`);
    await sleep(1000);
  }
  // تشخيص أخير قبل الفشل
  try {
    const unix = adb('shell', 'cat', '/proc/net/unix');
    console.log('مقابس devtools:', (unix.match(/webview_devtools_remote\S*/g) || []).join(',') || '(لا شيء)');
    console.log('تفعيل التنقيح:', adb('shell', 'getprop', 'debug.webview.debug').trim());
  } catch {}
  throw new Error('تعذّر الاتصال بـ CDP — آخر خطأ: ' + lastErr);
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
// سجلّات التشخيص دائمًا في الحزمة
try { writeFileSync(`${SHOTS}/summary.txt`, (fails.length ? 'FAILED: ' + fails.join(', ') : 'ALL PASS') + '\n'); } catch {}
if (fails.length) {
  try { writeFileSync(`${SHOTS}/logcat.txt`, adb('logcat', '-d', '-t', '400')); } catch {}
  try { writeFileSync(`${SHOTS}/console-errors.txt`, errors.join('\n')); } catch {}
}
console.log(fails.length ? `\nFAILED: ${fails.join(', ')}` : '\nALL PASS');
process.exit(fails.length ? 1 : 0);
