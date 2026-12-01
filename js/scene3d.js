// مشهد المرآب ثلاثي الأبعاد — low-poly إجرائي بالكامل بلا أصول خارجية.
// الشاشات الثلاث داخل المشهد تعرض إحصاءات اللعبة الحية (canvas textures).
// يُحمَّل three.js من CDN عبر import map؛ أي فشل يسقط إلى صورة ثابتة.

const CDN = 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';

let THREE = null;
let renderer = null, scene = null, camera = null, rafId = 0;
let bulb = null, bulbBase = 42, screenGlow = null;
let rain = null, dust = null;
let crtCanvases = [], crtTextures = [];
let mouseX = 0, mouseY = 0, disposed = false;
let fpsWatch = { frames: 0, t0: 0, low: 0 };
let onLowFps = null;
let noWatchdog = false;

function makeCRTCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function paintStaticCRT(ctx, w, h, painter) {
  ctx.fillStyle = '#03100b';
  ctx.fillRect(0, 0, w, h);
  painter(ctx, w, h);
  // خطوط مسح خفيفة
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 2);
}

// الشاشة اليسرى: قائمة الشركة (ثابتة)
function paintMenu(ctx, w, h) {
  ctx.fillStyle = '#3dffa0';
  ctx.font = '700 26px "Noto Kufi Arabic", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('الشركة الناشئة', w - 22, 44);
  ctx.strokeStyle = 'rgba(61,255,160,0.35)';
  ctx.beginPath(); ctx.moveTo(20, 58); ctx.lineTo(w - 20, 58); ctx.stroke();
  ctx.font = '400 20px "IBM Plex Sans Arabic", sans-serif';
  const items = ['المنتج', 'العملاء', 'التمويل', 'الفريق', 'المهام', 'الإعدادات'];
  items.forEach((t, i) => {
    ctx.globalAlpha = i === 0 ? 1 : 0.55;
    ctx.fillText(t, w - 34, 100 + i * 38);
  });
  ctx.globalAlpha = 1;
}

// الشاشة اليمنى: منحنى الحرق (ثابتة)
function paintBurn(ctx, w, h) {
  ctx.fillStyle = '#ffb347';
  ctx.font = '700 24px "Noto Kufi Arabic", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('خطة التمويل', w - 22, 42);
  ctx.strokeStyle = 'rgba(255,179,71,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const pts = [[30, 70], [90, 82], [150, 78], [210, 100], [270, 128], [330, 150], [390, 185], [450, 210]];
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  ctx.font = '400 16px "Share Tech Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('BURN/MO', 24, h - 46);
  ctx.fillStyle = '#3dffa0';
  ctx.fillRect(24, h - 36, 180, 10);
  ctx.fillStyle = 'rgba(61,255,160,0.25)';
  ctx.fillRect(204, h - 36, 90, 10);
}

// الشاشة الوسطى: قراءات حية من حالة اللعبة
function paintLive(ctx, w, h, state, fmt) {
  ctx.fillStyle = '#03100b';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#3dffa0';
  ctx.font = '700 22px "Noto Kufi Arabic", sans-serif';
  ctx.fillText(state ? `«${state.founder.company}»` : 'مؤشرات الأداء', w - 20, 38);
  ctx.strokeStyle = 'rgba(61,255,160,0.3)';
  ctx.beginPath(); ctx.moveTo(18, 50); ctx.lineTo(w - 18, 50); ctx.stroke();
  ctx.font = '400 17px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillStyle = 'rgba(207,232,218,0.8)';
  ctx.fillText('الإيراد الشهري', w - 24, 84);
  ctx.fillText('ملاءمة السوق', w - 24, 122);
  ctx.fillText('الشهر', w - 24, 160);
  ctx.textAlign = 'left';
  ctx.font = '26px "Share Tech Mono", monospace';
  ctx.fillStyle = '#3dffa0';
  const mrr = state ? fmt(state.mrr) : '$0';
  const pmf = state ? `${Math.round(state.pmf)}%` : '0%';
  const month = state ? String(state.month) : '1';
  ctx.fillText(mrr, 24, 88);
  ctx.fillStyle = state && state.pmf < 30 ? '#ff4655' : '#3dffa0';
  ctx.fillText(pmf, 24, 126);
  ctx.fillStyle = '#3dffa0';
  ctx.fillText(month, 24, 164);
  // منحنى نمو بسيط
  ctx.strokeStyle = '#3dffa0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const g = [[24, 220], [80, 214], [136, 218], [192, 198], [248, 190], [304, 170], [360, 158]];
  g.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  // خطوط المسح
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 2);
}

function box(w, h, d, color, rough = 0.85) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.15 })
  );
  return m;
}

function buildGarage() {
  const root = new THREE.Group();

  // أرضية وجدران
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    new THREE.MeshStandardMaterial({ color: 0x141a16, roughness: 0.95 })
  );
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 6),
    new THREE.MeshStandardMaterial({ color: 0x0b100e, roughness: 0.92 })
  );
  backWall.position.set(0, 3, -3);
  root.add(backWall);

  const sideWall = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 6),
    new THREE.MeshStandardMaterial({ color: 0x090e0c, roughness: 0.92 })
  );
  sideWall.rotation.y = Math.PI / 2;
  sideWall.position.set(-5, 3, 0);
  root.add(sideWall);

  // نافذة: ليل مطير ووهج مدينة بعيد
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.4),
    new THREE.MeshBasicMaterial({ color: 0x1a2f4a })
  );
  winGlow.position.set(2.6, 2.4, -2.98);
  root.add(winGlow);
  const cityGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.5),
    new THREE.MeshBasicMaterial({ color: 0x2a4a6a, transparent: true, opacity: 0.8 })
  );
  cityGlow.position.set(2.6, 1.95, -2.97);
  root.add(cityGlow);
  const frame = box(1.8, 0.06, 0.06, 0x11181a);
  frame.position.set(2.6, 3.12, -2.96);
  root.add(frame);
  const frameB = frame.clone(); frameB.position.y = 1.68; root.add(frameB);
  const frameV = box(0.06, 1.5, 0.06, 0x11181a);
  frameV.position.set(2.6, 2.4, -2.96);
  root.add(frameV);

  // مطر خارج النافذة
  const rainGeo = new THREE.BufferGeometry();
  const N = 220;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = 1.8 + Math.random() * 1.7;
    pos[i * 3 + 1] = 1.4 + Math.random() * 2.2;
    pos[i * 3 + 2] = -2.94 - Math.random() * 0.02;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0x8ab4d4, size: 0.03, transparent: true, opacity: 0.9 }));
  root.add(rain);

  // المكتب المعدني
  const desk = box(3.4, 0.09, 1.25, 0x27302e, 0.55);
  desk.position.set(0, 0.95, -1.1);
  root.add(desk);
  for (const x of [-1.55, 1.55]) {
    const leg = box(0.07, 0.95, 1.1, 0x141b1b, 0.6);
    leg.position.set(x, 0.47, -1.1);
    root.add(leg);
  }

  // ثلاث شاشات CRT
  const crtBody = new THREE.MeshStandardMaterial({ color: 0x2a2f28, roughness: 0.7, metalness: 0.2 });
  crtCanvases = [makeCRTCanvas(440, 300), makeCRTCanvas(440, 300), makeCRTCanvas(440, 300)];
  crtTextures = crtCanvases.map(c => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

  const mkCRT = (x, tex, rotY) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.82, 0.72), crtBody);
    g.add(body);
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.62),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    scr.position.set(0, 0.02, 0.365);
    g.add(scr);
    const stand = box(0.3, 0.1, 0.3, 0x22271f, 0.7);
    stand.position.y = -0.46;
    g.add(stand);
    g.position.set(x, 1.45, -1.35);
    g.rotation.y = rotY;
    root.add(g);
  };
  mkCRT(-1.15, crtTextures[0], 0.2);
  mkCRT(0, crtTextures[2], 0);
  mkCRT(1.15, crtTextures[1], -0.2);

  // لوحة المفاتيح
  const kb = box(0.85, 0.05, 0.3, 0x272c24, 0.75);
  kb.position.set(0, 1.02, -0.62);
  root.add(kb);

  // كرسي (ظهر فقط، من خلف الكاميرا تقريبًا)
  const chairBack = box(0.75, 0.9, 0.09, 0x14181c, 0.9);
  chairBack.position.set(1.85, 0.95, 0.55);
  chairBack.rotation.y = -0.75;
  root.add(chairBack);

  // صناديق وكراكيب
  const crate1 = box(0.7, 0.5, 0.55, 0x3a2f1c, 0.95);
  crate1.position.set(-3.2, 0.25, -2.2);
  crate1.rotation.y = 0.3;
  root.add(crate1);
  const crate2 = box(0.55, 0.42, 0.5, 0x33291a, 0.95);
  crate2.position.set(-3.0, 0.71, -2.15);
  crate2.rotation.y = -0.2;
  root.add(crate2);
  const shelf = box(1.6, 0.05, 0.5, 0x1c2126, 0.8);
  shelf.position.set(-4.9, 1.9, -2.3);
  shelf.rotation.y = Math.PI / 2;
  root.add(shelf);

  // سبورة بيضاء بمخطط
  const wb = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x5d665f, roughness: 0.85 })
  );
  wb.position.set(-2.4, 2.3, -2.97);
  root.add(wb);
  const wbFrame = box(1.58, 1.08, 0.03, 0x2a3134, 0.6);
  wbFrame.position.set(-2.4, 2.3, -3.0);
  root.add(wbFrame);

  // كابل متدلٍ
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.2, 1.35, -1.6),
    new THREE.Vector3(-0.6, 0.7, -2.2),
    new THREE.Vector3(0.4, 0.5, -2.4),
    new THREE.Vector3(1.2, 0.9, -1.9),
  ]);
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 32, 0.02, 6),
    new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.9 })
  );
  root.add(cable);

  // المصباح المعلق
  const cord = box(0.015, 1.5, 0.015, 0x0a0a0a, 0.9);
  cord.position.set(0, 4.2, -0.9);
  root.add(cord);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.2, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2f3a34, roughness: 0.5, side: THREE.DoubleSide })
  );
  shade.position.set(0, 3.42, -0.9);
  root.add(shade);
  bulb = new THREE.PointLight(0xffd9a0, bulbBase, 10, 1.8);
  bulb.position.set(0, 3.3, -0.9);
  root.add(bulb);

  // توهج الشاشات على المكتب
  screenGlow = new THREE.PointLight(0x3dffa0, 3.2, 5, 1.8);
  screenGlow.position.set(0, 1.5, -0.4);
  root.add(screenGlow);

  // غبار معلّق في شعاع المصباح
  const dustGeo = new THREE.BufferGeometry();
  const M = 90;
  const dpos = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * 2.4;
    dpos[i * 3 + 1] = 1 + Math.random() * 2.4;
    dpos[i * 3 + 2] = -1.8 + Math.random() * 1.8;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffe9c0, size: 0.014, transparent: true, opacity: 0.35 }));
  root.add(dust);

  return root;
}

function animate(t) {
  if (disposed) return;
  rafId = requestAnimationFrame(animate);
  const s = t * 0.001;

  // وميض المصباح + اهتزاز خفيف
  const flicker = bulb.userData.flickerAmp || 0.06;
  bulb.intensity = bulbBase * (1 - flicker + Math.sin(s * 13) * flicker * 0.4 + (Math.random() < flicker * 0.06 ? -flicker * 3 : 0));
  screenGlow.intensity = 3.0 + Math.sin(s * 2.2) * 0.4;

  // المطر
  const p = rain.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let y = p.getY(i) - 0.028;
    if (y < 1.4) y = 3.6;
    p.setY(i, y);
  }
  p.needsUpdate = true;

  // الغبار يسبح ببطء
  dust.rotation.y = Math.sin(s * 0.12) * 0.14;

  // parallax بالماوس
  camera.position.x += ((mouseX * 0.5) - camera.position.x) * 0.04;
  camera.position.y += ((1.72 + mouseY * 0.2) - camera.position.y) * 0.04;
  camera.lookAt(0, 1.32, -1.25);

  renderer.render(scene, camera);

  // حارس الأداء: هبوط مستمر إلى صورة ثابتة
  fpsWatch.frames++;
  const now = performance.now();
  if (!fpsWatch.t0) fpsWatch.t0 = now;
  const dt = now - fpsWatch.t0;
  if (dt >= 2000) {
    const fps = fpsWatch.frames / (dt / 1000);
    fpsWatch.frames = 0; fpsWatch.t0 = now;
    if (fps < 24) {
      fpsWatch.low++;
      if (fpsWatch.low >= 2 && onLowFps && !noWatchdog) onLowFps();
    } else fpsWatch.low = 0;
  }
}

export async function initScene3D(host, opts = {}) {
  if (renderer) return true;
  try {
    THREE = await import(CDN);
  } catch {
    return false; // CDN محجوب → fallback
  }
  try {
    disposed = false;
    onLowFps = opts.onLowFps || null;
    noWatchdog = !!opts.noWatchdog;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.setClearColor(0x04080a);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    host.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x04080a, 0.075);
    scene.add(new THREE.AmbientLight(0x2a3a34, 0.85));
    scene.add(buildGarage());

    camera = new THREE.PerspectiveCamera(46, (host.clientWidth || window.innerWidth) / (host.clientHeight || window.innerHeight), 0.1, 40);
    camera.position.set(0.15, 1.72, 2.2);
    camera.lookAt(0, 1.32, -1.25);

    // الشاشتان الثابتتان
    paintStaticCRT(crtCanvases[0].getContext('2d'), 440, 300, paintMenu);
    crtTextures[0].needsUpdate = true;
    paintStaticCRT(crtCanvases[1].getContext('2d'), 440, 300, paintBurn);
    crtTextures[1].needsUpdate = true;

    window.addEventListener('mousemove', onMouse);
    window.addEventListener('resize', onResize);
    rafId = requestAnimationFrame(animate);
    return true;
  } catch {
    disposeScene3D();
    return false;
  }
}

function onMouse(e) {
  mouseX = (e.clientX / window.innerWidth - 0.5);
  mouseY = -(e.clientY / window.innerHeight - 0.5);
}

function onResize() {
  if (!renderer || !camera) return;
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

// تحديث القراءات الحية والمزاج البصري مع كل تغيير حالة
export function updateScene3D(state, fmtMoney) {
  if (!renderer || !crtCanvases[2]) return;
  paintLive(crtCanvases[2].getContext('2d'), 440, 300, state, fmtMoney);
  crtTextures[2].needsUpdate = true;
  if (bulb) {
    // كلما انهار العقل، اشتد وميض المصباح
    const mental = state ? state.mental : 100;
    bulb.userData.flickerAmp = mental < 35 ? 0.3 : mental < 60 ? 0.14 : 0.06;
    // السيولة الحرجة تصبغ الغرفة تحذيريًا
    bulb.color.setHex(state && state.cash < 2500 ? 0xffb070 : 0xffd9a0);
  }
}

export function disposeScene3D() {
  disposed = true;
  cancelAnimationFrame(rafId);
  window.removeEventListener('mousemove', onMouse);
  window.removeEventListener('resize', onResize);
  if (renderer) {
    renderer.domElement.remove();
    renderer.dispose();
  }
  renderer = null; scene = null; camera = null; THREE = null;
  crtCanvases = []; crtTextures = []; bulb = null; rain = null; dust = null;
  fpsWatch = { frames: 0, t0: 0, low: 0 };
}
