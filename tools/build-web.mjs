// يبني مجلد www/ الذي يُغلَّف في تطبيق أندرويد (Capacitor).
// الموقع نفسه يبقى بلا بناء: هذه الخطوة للغلاف فقط. لا تحذف شيئًا من المصدر.
import { cp, mkdir, rm, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'www');

const FILES = ['index.html', 'game.html', 'download.html', 'manifest.webmanifest', 'sw.js', 'firebase.json'];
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
