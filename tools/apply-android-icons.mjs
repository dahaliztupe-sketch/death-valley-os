// يستبدل أيقونات وبخلفية شاشة الإقلاع القوالب الافتراضية لـCapacitor بأصول العلامة من android-res/.
// يُشغَّل بعد `npx cap add android`. الأيقونة التكيفية: مقدمة maskable-512 فوق خلفية #04080a.
import { cp, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'android-res');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');

if (!existsSync(RES)) throw new Error('android/ غير موجود — شغّل npx cap add android أولًا');

async function walk(d) {
  const out = [];
  for (const e of await readdir(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...await walk(p)); else out.push(p);
  }
  return out;
}

let copied = 0;
for (const f of await walk(SRC)) {
  const rel = path.relative(SRC, f);
  await cp(f, path.join(RES, rel));
  copied++;
}

// خلفية الأيقونة التكيفية: لون الليل الخاص باللعبة بدل الأبيض الافتراضي
await writeFile(path.join(RES, 'values', 'ic_launcher_background.xml'),
`<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#04080A</color>
</resources>
`);
console.log(`android icons: ${copied} ملفًا + لون الخلفية #04080A`);
