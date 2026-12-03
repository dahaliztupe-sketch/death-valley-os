// حزمة التطبيق (www/): يجب أن تقلع إلى تدفق اللعبة وأن تكون مكتفية ذاتيًا.
// يصطاد أصل علّتين وجدهما المستخدم على هاتفه: الإقلاع على صفحة التحميل، وشاشة سوداء لأن game.html يحوّل إلى start.html غير الموجود.
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
let failures = 0;
const check = (name, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + name); if (!ok) failures++; };

execSync('node tools/build-web.mjs', { cwd: ROOT, stdio: 'pipe' });
const W = (f) => path.join(ROOT, 'www', f);
const read = (f) => readFileSync(W(f), 'utf8');

check('www/index.html هو تدفق اللعبة (فيه نافذة التأسيس)', existsSync(W('index.html')) && read('index.html').includes('setup-modal'));
check('www/start.html موجود (هدف تحويل game.html)', existsSync(W('start.html')));
check('www/game.html موجود', existsSync(W('game.html')));
check('لا صفحة تحميل داخل التطبيق', !read('index.html').includes('hero-dl') && !read('start.html').includes('hero-dl'));
check('كل روابط html داخل الحزمة تشير إلى ملفات موجودة', (() => {
  for (const f of ['index.html', 'start.html', 'game.html']) {
    for (const m of read(f).matchAll(/(?:href|src)="([^"#?]+)"/g)) {
      const u = m[1];
      if (/^(https?:|data:|mailto:)/.test(u)) continue;
      const rel = u.replace(/^\//, '');
      if (!existsSync(path.join(ROOT, 'www', rel))) { console.log('  مفقود:', f, '->', u); return false; }
    }
  }
  return true;
})());
check('تحويل game.html (start.html) له ملف داخل الحزمة', existsSync(W('start.html')));
check('manifest start_url هو start.html', read('manifest.webmanifest').includes('"start_url": "./start.html"'));
check('sw.js لا يخزن مسبقًا ملفًا غير موجود في الحزمة', (() => {
  const files = JSON.parse(read('sw.js').match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  for (const f of files) if (!existsSync(W(f))) { console.log('  sw مفقود:', f); return false; }
  return true;
})());
check('أصول أيقونات أندرويد موجودة ومكتملة (26 ملفًا)', (() => {
  const need = [];
  for (const d of ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi']) for (const n of ['ic_launcher.png','ic_launcher_round.png','ic_launcher_foreground.png']) need.push(`mipmap-${d}/${n}`);
  for (const d of ['port-mdpi','port-hdpi','port-xhdpi','port-xxhdpi','port-xxxhdpi','land-mdpi','land-hdpi','land-xhdpi','land-xxhdpi','land-xxxhdpi']) need.push(`drawable-${d}/splash.png`);
  need.push('drawable/splash.png');
  return need.every((f) => { const ok = existsSync(path.join(ROOT, 'android-res', f)); if (!ok) console.log('  أيقونة مفقودة:', f); return ok; });
})());

process.exit(failures ? 1 : 0);
