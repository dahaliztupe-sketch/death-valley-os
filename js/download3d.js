// مشهد ثلاثي الأبعاد لصفحة التحميل: نموذج «الحاسوب القديم» الموجود أصلًا في اللعبة.
// قواعد صارمة: لا يُحمَّل شيء قبل ظهور المشهد، ولا على اتصال موفّر أو شبكة بطيئة،
// ومع تقليل الحركة يُرسم إطار واحد ثابت. أي فشل (WebGL، الشبكة، النموذج) يترك الملصق الثابت مكانه.
const STAGE = '#dl-stage';
const MODEL = 'assets/models/classic_laptop/classic_laptop_1k.gltf';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const slowNet = () => {
  const c = navigator.connection || {};
  return !!c.saveData || /(^|-)2g$/.test(c.effectiveType || '');
};
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

async function mount(stage) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');

  const canvas = document.createElement('canvas');
  canvas.className = 'dl-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0.5, 0.72, 3.0);
  camera.lookAt(0, 0.02, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  scene.add(new THREE.HemisphereLight(0x9fe8c8, 0x06110c, 0.85));
  const key = new THREE.DirectionalLight(0xfff0d0, 1.35); key.position.set(2.4, 3.2, 2.2); scene.add(key);
  const rim = new THREE.PointLight(0x35f08a, 2.2, 9, 2); rim.position.set(-1.9, 0.9, -1.4); scene.add(rim);

  // ظل ناعم رخيص: بقعة متدرجة على مستوى، بلا خرائط ظل
  const shTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d').createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    const ctx = c.getContext('2d'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.62; scene.add(floor);

  // شاشة CRT مرسومة على كانفس: عنوان اللعبة وخطوط فحص. تُركَّب على مادة الشاشة في النموذج نفسه.
  const screenTex = (() => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 400;
    const x = c.getContext('2d');
    x.fillStyle = '#03130c'; x.fillRect(0, 0, 640, 400);
    x.fillStyle = 'rgba(53,240,138,.10)'; x.fillRect(24, 26, 592, 348);
    x.fillStyle = '#7dffb8'; x.font = 'bold 46px "DejaVu Sans", monospace'; x.textAlign = 'center';
    x.fillText('DEATH VALLEY OS', 320, 150);
    x.fillStyle = 'rgba(125,255,184,.75)'; x.font = '22px "DejaVu Sans", monospace';
    x.fillText('RUN 07  //  ALIVE', 320, 205);
    x.fillStyle = 'rgba(125,255,184,.45)'; x.font = '18px "DejaVu Sans", monospace';
    x.fillText('cashflow   -$1,240', 320, 255);
    x.fillText('runway     4.2 mo', 320, 282);
    x.strokeStyle = 'rgba(125,255,184,.35)'; x.lineWidth = 2; x.strokeRect(24, 26, 592, 348);
    for (let y = 0; y < 400; y += 4) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, y, 640, 2); }
    const t = new THREE.CanvasTexture(c);
    if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  })();

  const gltf = await new GLTFLoader().loadAsync(MODEL);
  const model = gltf.scene;
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const s = 1.75 / Math.max(size.x, size.y, size.z); // يملأ الإطار بهامش
  model.scale.setScalar(s);
  model.position.set(-center.x * s, -center.y * s, -center.z * s); // مركز النموذج في نقطة الأصل
  scene.add(model);
  // زجاج الشاشة في النموذج مدفون داخل الإطار، فنضع سطحًا رقيقًا أمام الإطار الداخلي يحمل شاشة CRT.
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.442, 0.366),
    new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.DoubleSide })
  );
  glass.position.set(0.002, 0.331, -0.174);
  model.add(glass);
  floor.position.y = -(size.y * s) / 2 - 0.03;

  const resize = () => {
    const r = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(stage);

  let raf = 0, visible = true;
  const still = reduceMotion();
  const draw = (t) => { if (!still) model.rotation.y = -0.42 + Math.sin(t * 0.00022) * 0.3; model.rotation.x = 0.05; renderer.render(scene, camera); };
  const loop = (t) => { raf = requestAnimationFrame(loop); if (visible && !document.hidden) draw(t); };
  new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible && still) draw(0); }, { threshold: 0.15 }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && still) draw(0); });

  stage.classList.add('is-3d');
  stage.appendChild(canvas);
  draw(0);
  if (!still) raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); renderer.dispose(); canvas.remove(); };
}

export function initDownload3D() {
  const stage = document.querySelector(STAGE);
  if (!stage) return;
  const start = () => {
    if (slowNet() || !hasWebGL()) return; // يبقى الملصق الثابت
    mount(stage).catch(() => { stage.classList.remove('is-3d'); stage.querySelectorAll('.dl-canvas').forEach((c) => c.remove()); });
  };
  if (!('IntersectionObserver' in window)) { start(); return; }
  const io = new IntersectionObserver((es, obs) => {
    if (es.some((e) => e.isIntersecting)) { obs.disconnect(); start(); }
  }, { rootMargin: '120px' });
  io.observe(stage);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initDownload3D);
else initDownload3D();
