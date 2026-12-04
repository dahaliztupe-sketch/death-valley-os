// يولّد sw.js: نسخة مرتبطة بمحتوى الملفات + قائمة الملفات الأساسية للتخزين المسبق.
// شغّله بعد أي تعديل على الكود: npm run build:sw  (الاختبار يفشل إن كان sw.js قديمًا).
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const walk = (d) => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const rel = (p) => relative(root, p).split('\\').join('/');

const shell = [
  'index.html', 'start.html', 'game.html', 'manifest.webmanifest',
  ...walk(join(root, 'css')), ...walk(join(root, 'js')).filter(p => !p.includes('/js/vendor/')),
  ...walk(join(root, 'content')), ...walk(join(root, 'assets/fonts')),
  ...['icon.svg', 'favicon-32.png', 'icon-192.png', 'icon-512.png', 'apple-touch-180.png'].map(f => join(root, 'assets/brand', f)),
  join(root, 'assets/keyart.jpg'),
].map(p => typeof p === 'string' && !p.startsWith('/') ? p : rel(p)).sort();

const h = createHash('sha256');
for (const f of shell) { h.update(f); h.update(readFileSync(join(root, f))); }
const version = h.digest('hex').slice(0, 12);

const src = `// مولَّد بواسطة tools/build-sw.mjs — لا تعدله يدويًا.
const VERSION = '${version}';
const SHELL = 'dvos-shell-' + VERSION;
const RUNTIME = 'dvos-runtime-v1';
const FILES = ${JSON.stringify(shell, null, 1)};

self.addEventListener('install', (e) => {
  // cache: 'reload' يتجاوز ذاكرة HTTP المؤقتة — بدونه تُخزَّن نسخة قديمة بعد كل نشر
  e.waitUntil(caches.open(SHELL).then(async (c) => {
    await Promise.all(FILES.map((f) => fetch(new Request(f, { cache: 'reload' }))
      .then((r) => (r && r.ok ? c.put(f, r) : null))
      .catch(() => null)));
    return self.skipWaiting();
  }));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dvos-shell-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // لا نتدخل في طلبات خارجية (صور البورتريه، وFirebase إن فُعّل)
  const isDoc = req.mode === 'navigate' || url.pathname.endsWith('.html');
  const isData = url.pathname.endsWith('/content.json') || url.pathname.endsWith('/risk-model.json');
  if (isDoc || isData) {
    // الشبكة أولًا (لئلا يعلق اللاعب على نسخة قديمة)، وعند الانقطاع النسخة المخزنة
    e.respondWith(fetch(req).then(r => { if (r.ok) caches.open(SHELL).then(c => c.put(req, r.clone())); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
    return;
  }
  if (url.pathname.startsWith('/js/vendor/')) {
    // three.js (3MB) لا يُخزَّن مسبقًا: يُخزَّن عند أول استخدام فعلي للمشهد ثلاثي الأبعاد فقط
    e.respondWith(caches.open(RUNTIME).then(c => c.match(req).then(m => m || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  if (url.pathname.includes('/assets/models/') || url.pathname.includes('/assets/tex/') || url.pathname.includes('/assets/portraits') || url.pathname.includes('/assets/expr/') || url.pathname.includes('/assets/team/')) {
    e.respondWith(caches.open(RUNTIME).then(c => c.match(req).then(m => m || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  e.respondWith(caches.match(req).then(m => m || fetch(req)));
});
`;
writeFileSync(join(root, 'sw.js'), src);
console.log('sw.js', version, shell.length, 'files');
