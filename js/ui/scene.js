// مشهد البيئة المتطور: مرآب → مساحة عمل مشتركة → مكتب → برج المقر الرئيسي.
// المرآب: مشهد Three.js إجرائي (مع سقوط تلقائي لصورة ثابتة على الأجهزة الضعيفة).
// المرحلتان التاليتان: SVG إجرائي مؤقت حتى تُبنى نسخهما ثلاثية الأبعاد.

import { qs, fmtMoney } from '../lib/dom.js';

// الطبقة ثلاثية الأبعاد تُحمَّل كسولًا: متصفحات WebView القديمة لا تُحلّل three.js الحديث،
// وفشل الاستيراد يسقط إلى الصورة الثابتة/SVG بدل شاشة سوداء.
let _scene3d = null, _office = null;
async function loadGarage3D() {
  if (_scene3d) return _scene3d;
  try { _scene3d = await import('../scene3d.js'); }
  catch (e) { _scene3d = { initScene3D: async () => false, updateScene3D: () => {}, disposeScene3D: () => {} }; }
  return _scene3d;
}
async function loadOffice3D() {
  if (_office) return _office;
  try { _office = await import('./../scene3d-office.js'); }
  catch (e) { _office = { initOffice: async () => false, disposeOffice: () => {} }; }
  return _office;
}
function disposeScene3D() { if (_scene3d) _scene3d.disposeScene3D(); }
function disposeOffice() { if (_office) _office.disposeOffice(); }

const SCENES = {
  garage: `
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="sky-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#05070a"/><stop offset="1" stop-color="#0a1210"/>
      </linearGradient>
      <linearGradient id="neon-g" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#46ffbe" stop-opacity="0.55"/><stop offset="1" stop-color="#46ffbe" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky-g)"/>
    <rect y="620" width="1600" height="280" fill="#080b0e"/>
    <rect x="250" y="240" width="700" height="380" fill="#0b0f13" stroke="#16211c" stroke-width="3"/>
    <rect x="270" y="260" width="660" height="200" fill="#070a0d" stroke="#1a2a24" stroke-width="2"/>
    <rect x="300" y="290" width="120" height="80" fill="#0d1512" stroke="#46ffbe" stroke-opacity="0.35"/>
    <rect x="450" y="290" width="120" height="80" fill="#0d1512" stroke="#46ffbe" stroke-opacity="0.2"/>
    <rect x="600" y="290" width="120" height="80" fill="#0d1512" stroke="#ffb347" stroke-opacity="0.25"/>
    <rect x="350" y="500" width="240" height="14" fill="#101820"/>
    <rect x="365" y="430" width="90" height="70" fill="#0a0e12" stroke="#46ffbe" stroke-opacity="0.5"/>
    <rect x="480" y="450" width="70" height="50" fill="#0a0e12" stroke="#4fc3ff" stroke-opacity="0.4"/>
    <text x="600" y="200" font-family="Share Tech Mono" font-size="34" fill="#46ffbe" fill-opacity="0.7">GARAGE_01</text>
    <rect x="240" y="230" width="10" height="400" fill="url(#neon-g)" opacity="0.35"/>
    <circle cx="1300" cy="180" r="90" fill="#ffb347" opacity="0.06"/>
    <circle cx="1300" cy="180" r="40" fill="#ffb347" opacity="0.08"/>
  </svg>`,
  cowork: `
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="sky-c" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#04060b"/><stop offset="1" stop-color="#0b1220"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky-c)"/>
    <rect y="600" width="1600" height="300" fill="#070a10"/>
    <g fill="#0a0f16" stroke="#1b2a3a" stroke-width="2">
      <rect x="150" y="200" width="260" height="400"/><rect x="460" y="150" width="300" height="450"/><rect x="820" y="220" width="240" height="380"/>
    </g>
    <g fill="#46ffbe" opacity="0.55">
      <rect x="180" y="240" width="26" height="18"/><rect x="230" y="240" width="26" height="18"/><rect x="180" y="300" width="26" height="18"/>
      <rect x="500" y="190" width="30" height="20"/><rect x="560" y="190" width="30" height="20"/><rect x="620" y="250" width="30" height="20"/>
      <rect x="500" y="310" width="30" height="20"/><rect x="860" y="260" width="24" height="16"/><rect x="920" y="260" width="24" height="16"/>
    </g>
    <g fill="#4fc3ff" opacity="0.4">
      <rect x="230" y="360" width="26" height="18"/><rect x="560" y="380" width="30" height="20"/><rect x="890" y="330" width="24" height="16"/>
    </g>
    <text x="520" y="120" font-family="Share Tech Mono" font-size="34" fill="#46ffbe" fill-opacity="0.7">CO-WORK FLOOR 3</text>
    <rect x="140" y="190" width="8" height="420" fill="#46ffbe" opacity="0.18"/>
  </svg>`,
  office: `
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="sky-o" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#04070c"/><stop offset="1" stop-color="#0c1521"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky-o)"/>
    <rect y="640" width="1600" height="260" fill="#070a10"/>
    <rect x="180" y="150" width="1000" height="470" fill="#0a111a" stroke="#1d3043" stroke-width="3"/>
    <g stroke="#1d3043" stroke-width="2"><line x1="513" y1="150" x2="513" y2="620"/><line x1="846" y1="150" x2="846" y2="620"/><line x1="180" y1="385" x2="1180" y2="385"/></g>
    <g fill="#46ffbe" opacity="0.5"><rect x="230" y="200" width="60" height="40"/><rect x="580" y="430" width="70" height="44"/><rect x="900" y="210" width="60" height="40"/></g>
    <g fill="#4fc3ff" opacity="0.4"><rect x="360" y="440" width="60" height="40"/><rect x="700" y="210" width="70" height="44"/><rect x="1020" y="440" width="60" height="40"/></g>
    <g fill="#ffb347" opacity="0.35"><rect x="400" y="200" width="50" height="36"/><rect x="760" y="440" width="50" height="36"/></g>
    <g fill="#101b27" stroke="#1d3043"><rect x="230" y="540" width="150" height="14"/><rect x="580" y="540" width="150" height="14"/><rect x="930" y="540" width="150" height="14"/></g>
    <text x="260" y="110" font-family="Share Tech Mono" font-size="34" fill="#46ffbe" fill-opacity="0.7">HQ_OFFICE_FLOOR_2</text>
    <rect x="170" y="140" width="8" height="490" fill="#46ffbe" opacity="0.18"/>
  </svg>`,
  tower: `
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="sky-t" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#03050a"/><stop offset="1" stop-color="#10131f"/>
      </linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#0c1420"/><stop offset="0.5" stop-color="#14202e"/><stop offset="1" stop-color="#0c1420"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky-t)"/>
    <rect y="650" width="1600" height="250" fill="#05070c"/>
    <rect x="500" y="80" width="380" height="600" fill="url(#glass)" stroke="#2a3f55" stroke-width="3"/>
    <g fill="#46ffbe" opacity="0.5">
      ${Array.from({ length: 9 }, (_, r) => Array.from({ length: 4 }, (_, c) =>
        `<rect x="${540 + c * 80}" y="${120 + r * 60}" width="36" height="24" opacity="${0.25 + ((r * 7 + c * 3) % 5) * 0.12}"/>`
      ).join('')).join('')}
    </g>
    <rect x="660" y="40" width="60" height="40" fill="#0c1420" stroke="#46ffbe" stroke-opacity="0.5"/>
    <circle cx="690" cy="30" r="8" fill="#ff4655" opacity="0.8"/>
    <text x="540" y="730" font-family="Share Tech Mono" font-size="40" fill="#46ffbe" fill-opacity="0.8">HQ TOWER</text>
    <g fill="#080d14"><rect x="150" y="350" width="200" height="300"/><rect x="1100" y="300" width="240" height="350"/></g>
  </svg>`,
};

let parallaxBound = false;
let sceneMode = null; // '3d' | 'fallback'

// إجبار المشهد ثلاثي الأبعاد (للاختبار): ?force3d=1 يلتصق بالجلسة حتى بعد الانتقال بين الصفحات
function force3dOn() {
  const q = new URLSearchParams(location.search);
  if (q.has('force3d')) { try { sessionStorage.setItem('dv3d', '1'); } catch {} return true; }
  try { return sessionStorage.getItem('dv3d') === '1'; } catch { return false; }
}

// من طلب تقليل الحركة أو ?photo: صورة ثابتة. غير ذلك (حتى الهواتف) نجرّب المشهد ثلاثي الأبعاد
// بوضع الرسوم المنخفضة تلقائيًا (lowGfxMode في scene3d)، ومراقب الإطارات يسقط للصورة الثابتة عند الاختناق.
function isLowEnd() {
  const q = new URLSearchParams(location.search);
  if (force3dOn()) return false;
  if (q.has('photo') || document.body.classList.contains('card-mode')) return true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  try { if (localStorage.getItem('dv_lowgfx') === 'static') return true; } catch {}
  return false;
}

function setFallback(host, state) {
  sceneMode = 'fallback';
  host.dataset.stage = state.stage;
  disposeScene3D();
  host.innerHTML = '<div class="scene-photo"></div>';
}

async function setupGarage(host, state) {
  if (!isLowEnd()) {
    const m = await loadGarage3D();
    const ok = await m.initScene3D(host, { onLowFps: () => setFallback(host, state), noWatchdog: force3dOn() });
    if (ok) {
      sceneMode = '3d';
      host.dataset.stage = state.stage;
      host.style.transform = '';
      m.updateScene3D(state, fmtMoney);
      return;
    }
  }
  setFallback(host, state);
}

export function renderScene(state) {
  const host = qs('#scene-art');
  if (!host) return;

  if (state.stage === 'garage') {
    if (host.dataset.stage !== 'garage') {
      host.dataset.stage = 'garage-pending';
      setupGarage(host, state);
    } else if (sceneMode === '3d') {
      if (_scene3d) _scene3d.updateScene3D(state, fmtMoney);
    }
    return;
  }

  if (state.stage === 'office' || state.stage === 'cowork' || state.stage === 'tower') {
    const stg = state.stage;
    if (host.dataset.stage !== stg && host.dataset.stage !== stg + '-pending') {
      disposeOffice();
      disposeScene3D();
      host.dataset.stage = stg + '-pending'; host.innerHTML = ''; host.style.transform = '';
      const svgFallback = () => { disposeOffice(); sceneMode = 'fallback'; host.dataset.stage = stg; host.innerHTML = SCENES[stg] || SCENES.cowork; };
      if (isLowEnd()) { svgFallback(); return; }
      loadOffice3D().then(m => m.initOffice(host, { variant: stg, onLowFps: svgFallback, noWatchdog: force3dOn() }).then(ok => { if (ok) { sceneMode = 'office3d'; host.dataset.stage = stg; } else svgFallback(); })).catch(svgFallback);
    }
    return;
  }
  if (['office', 'cowork', 'tower'].includes(host.dataset.stage)) disposeOffice();

  // المراحل اللاحقة: SVG مؤقت
  if (host.dataset.stage !== state.stage) {
    disposeScene3D();
    sceneMode = 'fallback';
    host.dataset.stage = state.stage;
    host.innerHTML = SCENES[state.stage] || SCENES.cowork;
    if (!parallaxBound) {
      parallaxBound = true;
      window.addEventListener('mousemove', e => {
        if (sceneMode === '3d' || sceneMode === 'office3d') return;
        const dx = (e.clientX / window.innerWidth - 0.5) * 14;
        const dy = (e.clientY / window.innerHeight - 0.5) * 8;
        host.style.transform = `translate(${dx}px, ${dy}px)`;
      });
    }
  }
}
