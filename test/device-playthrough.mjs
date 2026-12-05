// لعب حقيقي داخل WebView الجهاز نفسه عبر Chrome DevTools Protocol مباشرة.
// لا Maestro (لوحة مفاتيحه لا تُودع النص في WebView قديم، وزر الرجوع يخرج من التطبيق)
// ولا طبقة المتصفح في puppeteer (تستدعي Target.getBrowserContexts غير المدعوم في WebView).
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { CDP, getJson, sleep } from './lib/cdp.mjs';
import { buildDriver } from './lib/driver.mjs';
import { makeGuard, FrozenError } from './lib/guard.mjs';

const APP_ID = 'com.dahaliztupe.deathvalleyos';
const SHOTS = process.env.SHOTS_DIR || 'e2e-shots';
const PORT = 9222;
mkdirSync(SHOTS, { recursive: true });

// أوامر adb بمهلة: بدونها يعلّق adb معلّقًا إلى الأبد على محاكٍ مجمّد
const ADB_TIMEOUT = 60000;
const guard = makeGuard({ budgetMs: Number(process.env.E2E_BUDGET_MS || 12 * 60 * 1000) });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: ADB_TIMEOUT });
const shot = (name) => {
  try { writeFileSync(`${SHOTS}/${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64 * 1024 * 1024, timeout: 30000 })); }
  catch (e) { console.log('screenshot failed:', name, e.message); }
};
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
  try { comp = adb('shell', 'cmd', 'package', 'resolve-activity', '--brief', APP_ID).trim().split('\n').pop().trim(); } catch {}
  if (!comp || !comp.includes('/')) comp = APP_ID + '/.MainActivity';
  adb('shell', 'am', 'start', '-W', '-n', comp);
  return comp;
}

const errors = [];
const envNotes = [];
async function attach() {
  let pid = '';
  for (let i = 0; i < 60 && !pid; i++) { pid = pkgPid(); if (!pid) await sleep(1000); }
  if (!pid) throw new Error('التطبيق لم يعمل (لا pid)');
  console.log('pid:', pid);
  const sock = `webview_devtools_remote_${pid}`;
  try { adb('forward', '--remove-all'); } catch {}
  adb('forward', `tcp:${PORT}`, `localabstract:${sock}`);
  let lastErr = '';
  for (let i = 0; i < 45; i++) {
    try {
      const list = await getJson('/json', PORT);
      const t = list.find((x) => x.type === 'page' && /localhost/.test(x.url || '')) || list.find((x) => x.type === 'page');
      if (t && t.webSocketDebuggerUrl) {
        const c = new CDP(t.webSocketDebuggerUrl, SHOTS);
        await c.ready();
        await c.send('Page.enable');
        await c.send('Runtime.enable');
        // فحص حياة: بعد إعادة التشغيل قد يبقى هدف قديم ميت في القائمة — لا نُعلّق عليه
        const alive = await Promise.race([
          c.eval('location.href').catch(() => null),
          new Promise((r) => setTimeout(() => r(null), 8000)),
        ]);
        if (!alive) { c.close(); lastErr = 'هدف ميت (لا يستجيب)'; await sleep(1500); continue; }
        await c.send('Log.enable').catch(() => {});
        c.on('Runtime.exceptionThrown', (p) => errors.push('exception: ' + (p.exceptionDetails?.text || '') + ' ' + (p.exceptionDetails?.exception?.description || '')));
        c.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') errors.push('console: ' + (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ')); });
        c.on('Log.entryAdded', (p) => {
          const t = p.entry?.text || '';
          // المتصفح يمنع الاهتزاز لأن النقر برمجي لا لمسي — ليس عيبًا في اللعبة
          if (/navigator\.vibrate/.test(t)) return;
          // داخل WebView لا يُسجَّل عامل الخدمة (موجود في الموقع الحي: مُفعّل ويتحكم بالصفحة)،
          // والأصول في التطبيق محلية أصلًا — يُسجَّل كمعلومة بيئة لا كخطأ لعبة
          if (/fetching the script/i.test(t)) { envNotes.push(t); return; }
          if (p.entry?.level === 'error') errors.push('log: ' + t);
        });
        console.log('attached:', t.url);
        return c;
      }
      lastErr = 'لا هدف صفحة';
    } catch (e) { lastErr = e.message; }
    if (i % 10 === 9) console.log(`محاولة ${i + 1}: ${lastErr}`);
    await sleep(1000);
  }
  throw new Error('تعذّر الاتصال بـ CDP — آخر خطأ: ' + lastErr);
}

const isTimeout = (e) => /^مهلة /.test(String(e && e.message));
const safeEval = async (expr, label = '') => {
  guard.checkBudget();
  try { const v = await cdp.eval(expr); guard.ok(); return v; }
  catch (e) {
    if (isTimeout(e)) guard.timeout(label || expr.slice(0, 40));
    console.log('تعليق محتمل:', label || expr.slice(0, 60), '—', e.message);
    shot('hang-' + (label || 'eval').replace(/\s+/g, '-').slice(0, 24));
    await sleep(3000);
    try { const v = await cdp.eval(expr); guard.ok(); return v; }
    catch (e2) {
      if (isTimeout(e2)) guard.timeout(label || expr.slice(0, 40));
      try { writeFileSync(`${SHOTS}/hang-logcat.txt`, adb('logcat', '-d', '-t', '300')); } catch {}
      console.log('فشل بعد إعادة المحاولة:', e2.message);
      return null;
    }
  }
};

// تجمّد/تجاوز ميزانية: نكتب الأدلة ونخرج برمز مسمّى فتعيد السكربت الخارجي محاولة نظيفة
process.on('uncaughtException', (e) => {
  if (!(e instanceof FrozenError)) { console.error(e); process.exit(1); }
  console.log('\nFROZEN:', e.kind, '—', e.message);
  try { writeFileSync(`${SHOTS}/summary.txt`, 'FROZEN(' + e.kind + '): ' + e.message + '\n'); } catch {}
  shot('frozen');
  try { writeFileSync(`${SHOTS}/frozen-logcat.txt`, adb('logcat', '-d', '-t', '400')); } catch {}
  process.exit(e.exitCode);
});

const clickText = (c, src) => safeEval(`(() => {
  const r = new RegExp(${JSON.stringify(src)});
  const b = [...document.querySelectorAll('button, [role=button], .choice, .opt, .bg-option')]
    .filter((x) => x.offsetParent && r.test(x.textContent));
  if (!b.length) return null;
  b[0].click();
  return b[0].textContent.trim().slice(0, 40);
})()`);

console.log('launch:', launchApp());
let cdp = await attach();

// 1) نافذة التأسيس على زيارة أولى
await cdp.waitFor(`(() => { const c = document.querySelector('#setup-modal .modal-card');
  if (!c) return false; const r = c.getBoundingClientRect(); return r.width > 1 && r.height > 1; })()`, 60000, 'نافذة التأسيس');
await sleep(1200);
ok('1 نافذة التأسيس ظاهرة', true);
shot('01-setup');

// 2) الكتابة في الحقول داخل محرّك الجهاز
// WebView قبل Chrome 68 لا يعرف Input.insertText — نسقط إلى ضبط القيمة مع أحداث input/change
const jsSet = (sel, text) => cdp.eval(`(() => {
  const el = document.querySelector('${sel}');
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  set.call(el, ${JSON.stringify(text)});
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return el.value;
})()`);

const typeInto = async (sel, text) => {
  const id = sel.replace('#', '');
  for (let attempt = 0; attempt < 2; attempt++) {
    await cdp.eval(`document.querySelector('${sel}').focus()`);
    await sleep(400);
    const focused = await cdp.eval(`document.activeElement && document.activeElement.id`);
    if (focused !== id) { await cdp.eval(`document.querySelector('${sel}').focus()`); await sleep(500); }
    try {
      await cdp.send('Input.insertText', { text });
    } catch (e) {
      console.log('insertText غير مدعوم، أستخدم مسار JS:', e.message);
    }
    await sleep(300);
    const got = await cdp.eval(`document.querySelector('${sel}').value`);
    if (got === text) return;
    console.log(`تحقّق: ${sel} = ${JSON.stringify(got)} — أُعيد الضبط بمسار JS`);
    await jsSet(sel, text);
    if ((await cdp.eval(`document.querySelector('${sel}').value`)) === text) return;
  }
};
await typeInto('#founder-name', 'عبدالرحمن');
await typeInto('#company-name', 'نقطة');
await sleep(500);
let vals = await cdp.eval(`({ f: document.querySelector('#founder-name').value, c: document.querySelector('#company-name').value })`);
// الحقول قد تتلوّث إن لم ينتقل التركيز بينهما (سباق في لوحة المفاتيح) — نُعيد ضبط الاثنين معًا ونتحقق
if (vals.f !== 'عبدالرحمن' || vals.c !== 'نقطة') {
  console.log('تصحيح الحقلين:', JSON.stringify(vals));
  await jsSet('#founder-name', '');
  await jsSet('#company-name', '');
  await jsSet('#founder-name', 'عبدالرحمن');
  await jsSet('#company-name', 'نقطة');
  await sleep(300);
  vals = await cdp.eval(`({ f: document.querySelector('#founder-name').value, c: document.querySelector('#company-name').value })`);
}
ok('2 الحقول استلمت النص', vals.f === 'عبدالرحمن' && vals.c === 'نقطة', JSON.stringify(vals));
shot('02-setup-filled');

// 3) زر البدء: يجب أن يكون قابلًا للوصول داخل النافذة (لوحة المفاتيح تُصغّر الارتفاع)
await cdp.eval(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);
await sleep(1000);
const box = await cdp.eval(`(() => { const r = document.querySelector('#btn-start').getBoundingClientRect();
  return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), vh: innerHeight }; })()`);
if (box.bottom > box.vh || box.top < 0) {
  // التمرير يستهدف الزر نفسه: الحاوية القابلة للتمرير تختلف بين الأجهزة،
  // وفشل api34 في التشغيل #47 كان لأن تمرير .modal-card لم يحرّك شيئًا.
  await cdp.eval(`(() => { const b = document.querySelector('#btn-start'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'end', inline: 'nearest' }); return true; })()`);
  await sleep(800);
}
const box2 = await cdp.eval(`(() => { const r = document.querySelector('#btn-start').getBoundingClientRect();
  return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), vh: innerHeight }; })()`);
ok('3 زر البدء قابل للوصول', box2.bottom <= box2.vh && box2.top >= 0 && box2.h < 90, JSON.stringify(box2));
shot('03-before-start');

// 4) البدء ثم الدخول للعبة
await cdp.eval(`document.querySelector('#btn-start').click()`);
await cdp.waitFor(`/game\\.html/.test(location.pathname)`, 30000, 'game.html').catch(() => {});
await sleep(5000);
const url1 = await cdp.eval('location.href');
ok('4 دخلنا اللعبة', /game\.html/.test(url1), url1);
shot('04-after-start');

// 5) بطاقة الترحيب
// بطاقة الترحيب تظهر بعد تحميل المحرّك — ننتظرها بدل قراءة فورية بعد مدة ثابتة
const welcome = await cdp.waitFor(`document.body.innerText.includes('أول مرة في الوادي')`, 25000, 'بطاقة الترحيب').then(() => true).catch(() => false);
ok('5 بطاقة الترحيب', welcome);
console.log('  skipped:', await clickText(cdp, '^ابدأ$|^ابدأ'));
await sleep(2500);
shot('05-month1');

// 6) قرار الشهر الأول ثم تنفيذه
const choice = await clickText(cdp, 'أطلق الميزة');
ok('6 بطاقة قرار موجودة', !!choice, choice || '');
await sleep(1000);
const conf = await clickText(cdp, '^نفّذ|أكّد|تأكيد');
ok('6b تأكيد القرار', !!conf, conf || '');
await sleep(6000);
shot('06-after-decision');

// 7) العواقب حتى يتقدم الشهر
for (let i = 0; i < 5; i++) {
  const t = await clickText(cdp, 'تابع|استمر|التالي|حسنًا|فهمت|أكمل');
  console.log('7 continue', i, ':', t);
  if (!t) break;
  await sleep(2500);
}
const month = await safeEval(`(() => { const e = document.querySelector('#hud-month .hud-value') || document.querySelector('#hud-month'); return e ? e.textContent : ''; })()`);
ok('7 تقدّم الشهر إلى 2', String(month).trim() === '2', 'month=' + String(month).trim());
shot('07-month2');

// 7ب) مواصلة اللعب أشهرًا أطول: نفس محرّك اللعبة، بلا تدخل خارجي
const TARGET = Number(process.env.MONTHS || 6);
// STRATEGY=bad يختار آخر خيار كل شهر (الأخطر عادة) لبلوغ نهاية اللعبة واختبار شاشة ما بعد الشركة
const BAD = process.env.STRATEGY === 'bad';
const monthNum = async () => Number(String(await safeEval(`(() => { const e = document.querySelector('#hud-month .hud-value') || document.querySelector('#hud-month'); return e ? e.textContent : ''; })()`)).replace(/[^0-9]/g, '')) || 0;
// نهاية اللعبة تُعرف من شاشة ما بعد الشركة الظاهرة فعلًا، لا من كلمة في النص
const gameOver = async () => !!(await safeEval(`(() => {
  const pm = document.querySelector('#postmortem');
  if (!pm || pm.classList.contains('hidden')) return false;
  const r = pm.getBoundingClientRect();
  return r.height > 40 && r.width > 40;
})()`));
let stall = 0;
const monthsSeen = [];
for (let iter = 0; iter < TARGET * 14; iter++) {
  if (await gameOver()) { console.log('بلغنا نهاية اللعبة'); break; }
  const m = await monthNum();
  if (m && monthsSeen[monthsSeen.length - 1] !== m) { monthsSeen.push(m); console.log('month:', m); }
  if (m >= TARGET) break;
  const action = await safeEval(buildDriver(BAD));
  if (action === null) { console.log('  خطأ في سكربت التحكم — لا يُحسب تقدّمًا'); stall++; }
  else if (action) { stall = 0; if (!/^decide|^continue/.test(action) || iter % 5 === 0) console.log('  action:', action); }
  else if (action === '') stall++;
  if (stall >= 12) {
    console.log('توقّف التقدّم: لا زر قابل للنقر 12 مرة متتالية');
    const dbg = await safeEval(`(() => { const b = Array.prototype.slice.call(document.querySelectorAll('button')).filter(function (e) { return e.offsetParent; }).map(function (e) { return e.textContent.replace(/\\s+/g, ' ').trim().slice(0, 22); }); return JSON.stringify(b.slice(0, 14)); })()`);
    console.log('  أزرار الشاشة عند التوقّف:', String(dbg));
    shot('07b-stall');
    break;
  }
  await sleep(action ? 2500 : 1500);
}
const reachedMonth = await monthNum();
const ended = await gameOver();
ok('7ب تقدّم إلى الشهر ' + TARGET + ' أو نهاية اللعبة', reachedMonth >= TARGET || ended, 'month=' + reachedMonth + (ended ? ' (نهاية)' : ''));
console.log('  months seen:', monthsSeen.join(','));
shot('07b-late-month');
if (ended) {
  const pmText = await safeEval(`(() => { const pm = document.querySelector('#postmortem'); return pm ? pm.innerText.replace(/\\s+/g, ' ').slice(0, 160) : ''; })()`);
  ok('7ج شاشة نهاية اللعبة ظاهرة', true, String(pmText || '').slice(0, 80));
  shot('07c-ending');
}

// 8) إعادة الدخول: العائد يذهب للعب مباشرة بلا نافذة تأسيس
cdp.close();
console.log('relaunch:', launchApp());
cdp = await attach();
await sleep(7000);
const url2 = await safeEval('location.href');
const setupAgain = await safeEval(`(() => { const c = document.querySelector('#setup-modal .modal-card');
  if (!c) return false; const r = c.getBoundingClientRect(); return r.width > 1 && r.height > 1; })()`);
ok('8 إعادة الدخول بلا نافذة تأسيس', !setupAgain, url2);
shot('08-reentry');

ok('9 بلا أخطاء console', errors.length === 0, errors.slice(0, 3).join(' | '));
if (envNotes.length) console.log('معلومة بيئة (عامل الخدمة داخل WebView):', envNotes.length, 'سجل');

try { writeFileSync(`${SHOTS}/device-screen.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { timeout: 30000 })); } catch {}
cdp.close();
writeFileSync(`${SHOTS}/summary.txt`, (fails.length ? 'FAILED: ' + fails.join(', ') : 'ALL PASS') + '\n');
if (fails.length) {
  try { writeFileSync(`${SHOTS}/logcat.txt`, adb('logcat', '-d', '-t', '400')); } catch {}
  writeFileSync(`${SHOTS}/console-errors.txt`, errors.join('\n') + (envNotes.length ? '\n\nENV (غير قاتل):\n' + envNotes.join('\n') : ''));
}
console.log(fails.length ? `\nFAILED: ${fails.join(', ')}` : '\nALL PASS');
process.exit(fails.length ? 1 : 0);
