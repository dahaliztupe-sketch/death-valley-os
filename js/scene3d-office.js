// مشهد المكتب الخاص ثلاثي الأبعاد: إجرائي بالكامل (بلا ملفات نماذج)، يسقط للـSVG عند أي فشل.
let GL = null, THREE = null, renderer = null, scene = null, camera = null, raf = 0, t0 = 0, screens = [], disposed = false, onRes = null;

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function cityTex() {
  return canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#04070d'); gr.addColorStop(1, '#10202e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 38; i++) {
      const bw = 40 + rnd() * 70, bh = 120 + rnd() * 260, bx = i * 28 - 20;
      g.fillStyle = '#081019'; g.fillRect(bx, h - bh, bw, bh);
      for (let y = h - bh + 8; y < h - 8; y += 12) for (let x = bx + 6; x < bx + bw - 6; x += 10) {
        if (rnd() > 0.55) { g.fillStyle = rnd() > 0.8 ? '#46ffbe' : rnd() > 0.5 ? '#ffd9a0' : '#4fc3ff'; g.globalAlpha = 0.5 + rnd() * 0.4; g.fillRect(x, y, 4, 6); g.globalAlpha = 1; }
      }
    }
  });
}
function dashTex(seed) {
  return canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#06110e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#46ffbe'; g.lineWidth = 2; g.beginPath();
    let y = h * 0.7; g.moveTo(8, y);
    for (let x = 8; x < w - 8; x += 14) { y = Math.max(20, Math.min(h - 20, y + Math.sin(x * 0.13 + seed) * 10 - 4)); g.lineTo(x, y); }
    g.stroke(); g.fillStyle = '#46ffbe'; g.globalAlpha = 0.35;
    for (let i = 0; i < 6; i++) g.fillRect(14 + i * 38, h - 16 - ((i * 37 + seed * 9) % 40), 22, 12 + ((i * 37 + seed * 9) % 40)); g.globalAlpha = 1;
  });
}

const MODELS = new URL('../assets/models/', import.meta.url).href;
const TEXD = new URL('../assets/tex/', import.meta.url).href;
const cache = {};
async function loadModel(slug, file) {
  if (!cache[slug]) cache[slug] = GL.loadAsync(MODELS + slug + '/' + file);
  const g = await cache[slug];
  return g.scene.clone(true);
}
function fit(m, { width, height, x, y = 0, z, rotY = 0 }) {
  const bb = new THREE.Box3().setFromObject(m); const size = bb.getSize(new THREE.Vector3());
  const k = width ? width / size.x : height / size.y; m.scale.setScalar(k); m.rotation.y = rotY;
  const bb2 = new THREE.Box3().setFromObject(m); const c = bb2.getCenter(new THREE.Vector3());
  m.position.set(x - c.x, y - bb2.min.y, z - c.z); return m;
}
// يستبدل العناصر الإجرائية بنماذج Poly Haven (CC0) كلما نجح تحميل كل نموذج؛ الفشل يُبقي الإجرائي
async function upgrade(root) {
  const rm = (tag) => { const del = []; root.traverse(o => { if (o.userData && o.userData.proc === tag) del.push(o); }); del.forEach(o => o.parent.remove(o)); };
  const tryLoad = async (slug, file, tag, place) => {
    try { const objs = []; for (const pl of place) { const m = await loadModel(slug, file); objs.push(fit(m, pl)); } rm(tag); objs.forEach(o => root.add(o)); } catch { /* يبقى الإجرائي */ }
  };
  const C = CFG[variant];
  const desks = [], chairs = [], laps = [];
  for (const { x, row } of C.spots) {
    desks.push(variant === 'office' ? { width: C.deskModel[2], x, z: row - 1 } : { height: 0.76, x, z: row - 1 }); chairs.push({ height: 1.0, x, z: row - 0.1, rotY: Math.PI });
    laps.push({ width: 0.36, x: x + 0.45, y: 0.8, z: row - 0.85, rotY: 0.2 });
  }
  await Promise.all([
    tryLoad(C.deskModel[0], C.deskModel[1], 'desk', desks),
    ...C.extras.map(([sl, f, pl]) => (async () => { try { const m = fit(await loadModel(sl, f), pl); root.add(m); } catch { /* تجاهل */ } })()),
    tryLoad(C.chair[0], C.chair[1], 'chair', chairs),
    tryLoad('potted_plant_02', 'potted_plant_02_1k.gltf', 'plant', [{ height: 1.3, x: -6, z: -3.5 }, { height: 1.3, x: 6, z: -3.5 }, { height: 1.1, x: -2.8, z: 2.2 }]),
    (async () => { try { const objs = []; for (const pl of laps) objs.push(fit(await loadModel('classic_laptop', 'classic_laptop_1k.gltf'), pl)); objs.forEach(o => root.add(o)); } catch { /* تجاهل */ } })(),
  ]);
}

let variant = 'office';
const rows = (rs, xs) => rs.flatMap(r => xs.map(x => ({ x, row: r })));
const CFG = {
  office: { spots: rows([-1.6, 0.6], [-4, -1.5, 1.5, 4]), deskModel: ['metal_office_desk', 'metal_office_desk_1k.gltf', 1.9], chair: ['modern_arm_chair_01', 'modern_arm_chair_01_1k.gltf'], light: 0xbfdcff, amb: 0x9ab4d6, floorTint: 0x8a97a6, lamp: 0x46ffbe, extras: [] },
  cowork: { spots: rows([-1.6, 0.6], [-4.2, -1.4, 1.4]), deskModel: ['wooden_table_02', 'wooden_table_02_1k.gltf', 2.3], chair: ['plastic_monobloc_chair_01', 'plastic_monobloc_chair_01_1k.gltf'], light: 0xffd9a8, amb: 0xd9b48a, floorTint: 0xb08a62, lamp: 0xffb35c,
    extras: [['sofa_02', 'sofa_02_1k.gltf', { width: 2.0, x: 4.8, z: -2.9, rotY: 0 }], ['modern_coffee_table_01', 'modern_coffee_table_01_1k.gltf', { width: 1.0, x: 4.8, z: -1.6 }], ['metal_stool_01', 'metal_stool_01_1k.gltf', { height: 0.75, x: 3.4, z: -1.6 }], ['metal_stool_01', 'metal_stool_01_1k.gltf', { height: 0.75, x: 6.2, z: -1.6 }]] },
  tower: { spots: [{ x: 0, row: -1.2 }], deskModel: ['wooden_table_02', 'wooden_table_02_1k.gltf', 3.2], chair: ['mid_century_lounge_chair', 'mid_century_lounge_chair_1k.gltf'], light: 0xfff0d6, amb: 0x8fa4c4, floorTint: 0x667385, lamp: 0xffd18a,
    extras: [['sofa_03', 'sofa_03_1k.gltf', { width: 2.2, x: 4.6, z: -2.6, rotY: -0.5 }], ['modern_coffee_table_01', 'modern_coffee_table_01_1k.gltf', { width: 1.1, x: 3.4, z: -1.6 }], ['mid_century_lounge_chair', 'mid_century_lounge_chair_1k.gltf', { height: 0.9, x: 2.4, z: -0.8, rotY: 0.9 }], ['sofa_03', 'sofa_03_1k.gltf', { width: 2.2, x: -4.6, z: -2.6, rotY: 0.5 }], ['mid_century_lounge_chair', 'mid_century_lounge_chair_1k.gltf', { height: 0.9, x: -2.4, z: -0.8, rotY: -0.9 }]] },
};
const mat = (c, r = 0.8, m = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

function build() {
  const C = CFG[variant];
  const root = new THREE.Group();
  const tl = new THREE.TextureLoader();
  const fc = tl.load(TEXD + 'floor_color.jpg'), fn = tl.load(TEXD + 'floor_normal.jpg');
  for (const t of [fc, fn]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 4); }
  fc.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ map: fc, normalMap: fn, color: C.floorTint, roughness: 0.45, metalness: 0.15 })); floor.rotation.x = -Math.PI / 2; root.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.2), new THREE.MeshBasicMaterial({ map: cityTex() })); back.position.set(0, 2.1, -4.6); root.add(back);
  const frame = mat(0x1b2733, 0.5, 0.6);
  for (let i = -3; i <= 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.2, 0.08), frame); m.position.set(i * 2, 2.1, -4.55); root.add(m); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), mat(0x0a0f14, 0.9)); ceil.rotation.x = Math.PI / 2; ceil.position.y = 4.2; root.add(ceil);
  for (let i = -2; i <= 2; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 6), new THREE.MeshBasicMaterial({ color: 0xcfe9ff })); s.position.set(i * 2.2, 4.15, -1); root.add(s); const l = new THREE.PointLight(C.light, 14, 14); l.position.set(i * 2.2, 3.8, -1); root.add(l); }
  // مكاتب وشاشات
  const deskM = mat(0x3a4c5e, 0.5, 0.2), legM = mat(0x0b0f14, 0.5, 0.7), chairM = mat(0x24313d, 0.8, 0.1);
  let k = 0;
  for (const { x, row } of C.spots) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.9), deskM); d.position.set(x, 0.76, row - 1); d.userData.proc = 'desk'; root.add(d);
    for (const lx of [-0.85, 0.85]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.8), legM); lg.position.set(x + lx, 0.38, row - 1); lg.userData.proc = 'desk'; root.add(lg); }
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.45), new THREE.MeshBasicMaterial({ map: dashTex(k++) })); scr.position.set(x, 1.12, row - 1.3); root.add(scr); screens.push(scr);
    const bz = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.49, 0.03), legM); bz.position.set(x, 1.12, row - 1.32); root.add(bz);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), chairM); ch.position.set(x, 0.5, row - 0.2); ch.userData.proc = 'chair'; root.add(ch);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.07), chairM); bk.position.set(x, 0.85, row + 0.04); bk.userData.proc = 'chair'; root.add(bk);
    const lamp = new THREE.PointLight(C.lamp, 0.9, 3); lamp.position.set(x, 1.1, row - 1.0); root.add(lamp);
  }
  // نباتات
  for (const x of [-6, 6]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.4, 12), mat(0x1a1410)); p.position.set(x, 0.2, -3.5); p.userData.proc = 'plant'; root.add(p); const l = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), mat(0x0e3a22, 0.9)); l.position.set(x, 0.85, -3.5); l.userData.proc = 'plant'; root.add(l); }
  // حاجز زجاجي لغرفة اجتماعات
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.4, 3), new THREE.MeshStandardMaterial({ color: 0x6fb3ff, transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.6 })); glass.position.set(6, 1.2, -1.5); root.add(glass);
  return root;
}

export async function initOffice(host, opts = {}) {
  if (renderer) return true;
  variant = CFG[opts.variant] ? opts.variant : 'office';
  try { THREE = await import('three'); const gl = await import('three/addons/loaders/GLTFLoader.js'); GL = new gl.GLTFLoader(); } catch { return false; }
  try {
    disposed = false; screens = [];
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(1);
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.setClearColor(0x04070d);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
    host.appendChild(renderer.domElement);
    scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x060b12, 0.02);
    scene.add(new THREE.AmbientLight(CFG[variant].amb, 3.4)); { const r = build(); scene.add(r); upgrade(r).catch(() => {}); }
    camera = new THREE.PerspectiveCamera(50, (host.clientWidth || window.innerWidth) / (host.clientHeight || window.innerHeight), 0.1, 40);
    const portrait = (host.clientWidth || window.innerWidth) < (host.clientHeight || window.innerHeight); camera.fov = portrait ? 78 : 50; camera.updateProjectionMatrix(); camera.position.set(0, portrait ? 2.6 : 1.9, portrait ? 6.5 : 4.2); camera.lookAt(0, 1.1, -2);
    onRes = () => { if (!renderer) return; camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); };
    window.addEventListener('resize', onRes);
    t0 = performance.now();
    let frames = 0, tStart = performance.now(), low = 0;
    const loop = (t) => {
      if (disposed) return;
      const s = (t - t0) / 1000;
      camera.position.x = Math.sin(s * 0.15) * 0.5; camera.lookAt(0, 1.1, -2);
      renderer.render(scene, camera);
      frames++;
      if (!opts.noWatchdog && t - tStart > 3000) { if (frames / ((t - tStart) / 1000) < 12) low++; else low = 0; frames = 0; tStart = t; if (low >= 2 && opts.onLowFps) opts.onLowFps(); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.__dbgOffice = scene;
    return true;
  } catch { disposeOffice(); return false; }
}

export function disposeOffice() {
  disposed = true; cancelAnimationFrame(raf);
  if (onRes) { window.removeEventListener('resize', onRes); onRes = null; }
  if (renderer) { try { renderer.dispose(); renderer.domElement.remove(); } catch { /* تجاهل */ } renderer = null; }
  scene = null; camera = null; screens = [];
}
