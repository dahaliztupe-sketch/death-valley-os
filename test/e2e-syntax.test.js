// فحص سريع: سكربتات اختبار الأجهزة تُحلَّل بلا أخطاء، ووحدة CDP تصدّر ما يتوقعه السكربت.
// الغرض: أخطاء مثل مرجع غير معرّف تُلتقط في npm test قبل حرق دورة CI كاملة على المحاكيات.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const files = ['test/device-playthrough.mjs', 'test/lib/cdp.mjs', 'test/lib/driver.mjs', 'test/lib/guard.mjs'];
for (const f of files) {
  execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  console.log('syntax OK', f);
}

const lib = readFileSync('test/lib/cdp.mjs', 'utf8');
if (!/export \{ CDP, getJson, sleep \}/.test(lib)) throw new Error('cdp.mjs: الصادرات ناقصة');
// أي معرّف كبير مكتوب بأحرف كبيرة يُستخدم داخل الوحدة يجب أن يُعرَّف فيها
for (const id of ['PORT', 'SHOTS', 'APP_ID']) {
  const used = new RegExp(`\\b${id}\\b`).test(lib.replace(/\/\/.*$/gm, ''));
  const declared = new RegExp(`(const|let|var)\\s+${id}\\b`).test(lib);
  if (used && !declared) throw new Error(`cdp.mjs: ${id} مستخدم بلا تعريف`);
}
console.log('cdp exports OK');

// سكربت التحكم يُبنى في Node ويُنفَّذ داخل الصفحة: أي اسم Node غير مُدرج فيه
// يفشل في الجهاز بصمت ويُسقط الجولة كاملة — نُصرّفه هنا ونتحقق من محتواه.
const { buildDriver } = await import('./lib/driver.mjs');
for (const bad of [false, true]) {
  const src = buildDriver(bad);
  new Function('return ' + src);
  if (/\bBAD\b/.test(src)) throw new Error('driver.mjs: سكربت التحكم يشير إلى BAD غير مُدرج');
  if (!src.includes('.opt-list .big-btn')) throw new Error('driver.mjs: لا يبحث عن أزرار القرار');
}
if (!buildDriver(true).includes('opts.length - 1')) throw new Error('driver.mjs: وضع bad لا يختار آخر خيار');
if (!buildDriver(false).includes('opts[0]')) throw new Error('driver.mjs: الوضع العادي لا يختار أول خيار');
console.log('driver-src OK');
