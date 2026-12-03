// يبني مجلد www/ الذي يُغلَّف في تطبيق أندرويد (Capacitor).
// الموقع نفسه يبقى بلا بناء: هذه الخطوة للغلاف فقط. لا تحذف شيئًا من المصدر.
import { cp, mkdir, rm, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'www');

// صفحة تحميل المتصفح (index.html الجذرية) لا تدخل التطبيق: داخل التطبيق لا معنى لزر «نزّل التطبيق».
// مدخل التطبيق هو start.html (تأسيس لأول مرة، أو تحويل تلقائي إلى game.html للعائد)، ويُنسخ أيضًا باسم index.html لأن Capacitor يقلع عليه.
const FILES = ['game.html', 'start.html', 'manifest.webmanifest', 'sw.js'];
const DIRS = ['css', 'js', 'content', 'proto', 'assets'];
// لا تدخل حزمة التطبيق: لقطات المتجر (11MB) وصور العلامة الثقيلة غير المستخدمة في اللعب.
const EXCLUDE = new Set(['assets/store']);

async function sizeOf(dir) {
  let total = 0, count = 0;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const s = await sizeOf(p); total += s.total; count += s.count; }
    else { total += (await stat(p)).size; count++; }
  }
  return { total, count };
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

for (const f of FILES) {
  const src = path.join(ROOT, f);
  if (existsSync(src)) await cp(src, path.join(OUT, f));
}

// نسخة التطبيق من start.html تصبح index.html، وتُحذف منها سطور «تحميل اللعبة على جهازك» (لا صفحة تحميل داخل التطبيق)
{
  const { readFile, writeFile } = await import('node:fs/promises');
  const strip = (t) => t.replace(/<p class="hero-hint"><a class="hero-dl"[^>]*>[^<]*<\/a><\/p>\s*/u, '');
  const appStart = strip(await readFile(path.join(ROOT, 'start.html'), 'utf8'));
  await writeFile(path.join(OUT, 'index.html'), appStart);
  await writeFile(path.join(OUT, 'start.html'), appStart);
}
for (const d of DIRS) {
  const src = path.join(ROOT, d);
  if (!existsSync(src)) continue;
  await cp(src, path.join(OUT, d), {
    recursive: true,
    filter: (s) => {
      const rel = path.relative(ROOT, s).split(path.sep).join('/');
      for (const ex of EXCLUDE) if (rel === ex || rel.startsWith(ex + '/')) return false;
      return true;
    },
  });
}

const { total, count } = await sizeOf(OUT);
console.log(`www/ جاهز: ${count} ملفًا، ${(total / 1048576).toFixed(1)}MB`);
