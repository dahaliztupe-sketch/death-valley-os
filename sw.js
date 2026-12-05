// مولَّد بواسطة tools/build-sw.mjs — لا تعدله يدويًا.
const VERSION = '8c1684c618ff';
const SHELL = 'dvos-shell-' + VERSION;
const RUNTIME = 'dvos-runtime-v1';
const FILES = [
 "assets/brand/apple-touch-180.png",
 "assets/brand/favicon-32.png",
 "assets/brand/icon-192.png",
 "assets/brand/icon-512.png",
 "assets/brand/icon.svg",
 "assets/fonts/v15-Qw3CZRtWPQCuHme67tEYUIx3Kh0PHR9N6Ys43PW5fslBEg0.woff2",
 "assets/fonts/v15-Qw3CZRtWPQCuHme67tEYUIx3Kh0PHR9N6Ys93PW5fslB.woff2",
 "assets/fonts/v15-Qw3CZRtWPQCuHme67tEYUIx3Kh0PHR9N6Ysw3PW5fslBEg0.woff2",
 "assets/fonts/v15-Qw3CZRtWPQCuHme67tEYUIx3Kh0PHR9N6Ysz3PW5fslBEg0.woff2",
 "assets/fonts/v15-Qw3NZRtWPQCuHme67tEYUIx3Kh0PHR9N6YOG-eCRXMRrKATtYV0.woff2",
 "assets/fonts/v15-Qw3NZRtWPQCuHme67tEYUIx3Kh0PHR9N6YOG-eCUXMRrKATt.woff2",
 "assets/fonts/v15-Qw3NZRtWPQCuHme67tEYUIx3Kh0PHR9N6YOG-eCZXMRrKATtYV0.woff2",
 "assets/fonts/v15-Qw3NZRtWPQCuHme67tEYUIx3Kh0PHR9N6YOG-eCaXMRrKATtYV0.woff2",
 "assets/fonts/v15-Qw3NZRtWPQCuHme67tEYUIx3Kh0PHR9N6YPO_-CRXMRrKATtYV0.woff2",
 "assets/fonts/v15-Qw3NZRtWPQCuHme67tEYUIx3Kh0PHR9N6YPO_-CUXMRrKATt.woff2",
 "assets/fonts/v15-Qw3NZRtWPQCuHme67tEYUIx3Kh0PHR9N6YPO_-CZXMRrKATtYV0.woff2",
 "assets/fonts/v15-Qw3NZRtWPQCuHme67tEYUIx3Kh0PHR9N6YPO_-CaXMRrKATtYV0.woff2",
 "assets/fonts/v16-J7aHnp1uDWRBEqV98dVQztYldFcLowEFA87Heg.woff2",
 "assets/fonts/v27-CSRk4ydQnPyaDxEXLFF6LZVLKrodrI0FFkCqIzAUWw.woff2",
 "assets/fonts/v27-CSRk4ydQnPyaDxEXLFF6LZVLKrodrJ8FFkCqIzAUWw.woff2",
 "assets/fonts/v27-CSRk4ydQnPyaDxEXLFF6LZVLKrodrO0FFkCqIzAUWw.woff2",
 "assets/fonts/v27-CSRk4ydQnPyaDxEXLFF6LZVLKrodrOMFFkCqIzA.woff2",
 "assets/fonts/v27-CSRk4ydQnPyaDxEXLFF6LZVLKrodrOYFFkCqIzAUWw.woff2",
 "assets/fonts/vazirmatn-arabic.woff2",
 "assets/fonts/vazirmatn-latin.woff2",
 "assets/keyart.jpg",
 "content/content.json",
 "content/risk-model.json",
 "css/cards.css",
 "css/distribution.css",
 "css/download.css",
 "css/fonts.css",
 "css/game.css",
 "css/landing.css",
 "css/main.css",
 "css/map.css",
 "css/rival.css",
 "css/seats.css",
 "css/shell.css",
 "game.html",
 "index.html",
 "js/cloud-config.js",
 "js/data/avatars.js",
 "js/data/backgrounds.js",
 "js/data/books.js",
 "js/data/campaign.js",
 "js/data/carry.js",
 "js/data/conames.js",
 "js/data/dark.js",
 "js/data/decisions.js",
 "js/data/echoes.js",
 "js/data/employees.js",
 "js/data/endings.js",
 "js/data/events.js",
 "js/data/founders.js",
 "js/data/funding.js",
 "js/data/hq.js",
 "js/data/journey.js",
 "js/data/late.js",
 "js/data/living.js",
 "js/data/logo.js",
 "js/data/market.js",
 "js/data/openings.js",
 "js/data/progress.js",
 "js/data/reactions.js",
 "js/data/realdata.js",
 "js/data/rivals.js",
 "js/data/settlements.js",
 "js/data/skills.js",
 "js/data/stagedecisions.js",
 "js/data/stageevents.js",
 "js/data/stories.js",
 "js/data/tasks.js",
 "js/data/teamevents.js",
 "js/data/worldmap.js",
 "js/download3d.js",
 "js/engine/accounts.js",
 "js/engine/achievements.js",
 "js/engine/admarket.js",
 "js/engine/board.js",
 "js/engine/cloud.js",
 "js/engine/cloudsync.js",
 "js/engine/difficulty.js",
 "js/engine/director.js",
 "js/engine/exit.js",
 "js/engine/expansion.js",
 "js/engine/funding.js",
 "js/engine/goals.js",
 "js/engine/headless.js",
 "js/engine/hostile.js",
 "js/engine/leaderboard.js",
 "js/engine/legacy.js",
 "js/engine/life.js",
 "js/engine/migrations.js",
 "js/engine/parser.js",
 "js/engine/pitch.js",
 "js/engine/power.js",
 "js/engine/publish.js",
 "js/engine/relations.js",
 "js/engine/session.js",
 "js/engine/sharecard.js",
 "js/engine/sim.js",
 "js/engine/state.js",
 "js/engine/storage.js",
 "js/engine/style.js",
 "js/game.js",
 "js/landing.js",
 "js/lib/ar.js",
 "js/lib/cardicons.js",
 "js/lib/clip.js",
 "js/lib/dom.js",
 "js/lib/music.js",
 "js/lib/polyfill.js",
 "js/lib/rng.js",
 "js/lib/safe-storage.js",
 "js/lib/search.js",
 "js/lib/sessionlog.js",
 "js/lib/settings.js",
 "js/lib/sfx.js",
 "js/lib/sw-register.js",
 "js/lib/vvh.js",
 "js/scene3d-office.js",
 "js/scene3d.js",
 "js/ui/admarket.js",
 "js/ui/backdrop.js",
 "js/ui/board.js",
 "js/ui/cards.js",
 "js/ui/codex.js",
 "js/ui/distribution.js",
 "js/ui/exit.js",
 "js/ui/expansion.js",
 "js/ui/funding.js",
 "js/ui/gallery.js",
 "js/ui/gauges.js",
 "js/ui/globe.js",
 "js/ui/harvest.js",
 "js/ui/hostile.js",
 "js/ui/hud.js",
 "js/ui/leaderboard.js",
 "js/ui/life.js",
 "js/ui/marketlog.js",
 "js/ui/marketui.js",
 "js/ui/pitch.js",
 "js/ui/postmortem.js",
 "js/ui/rivalmenu.js",
 "js/ui/scene.js",
 "js/ui/seats.js",
 "js/ui/seed.js",
 "js/ui/settings-ui.js",
 "js/ui/shell.js",
 "js/ui/skillshop.js",
 "js/ui/storage-notice.js",
 "js/ui/tasksui.js",
 "js/ui/team.js",
 "js/ui/terminal.js",
 "js/ui/worldui.js",
 "manifest.webmanifest",
 "start.html"
];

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
