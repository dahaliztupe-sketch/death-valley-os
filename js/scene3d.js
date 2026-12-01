// مشهد المرآب ثلاثي الأبعاد — نماذج CC0 (Poly Haven) + خامات PBR (ambientCG) + عناصر إجرائية.
// الشاشات الثلاث داخل المشهد تعرض إحصاءات اللعبة الحية (canvas textures).
// يُحمَّل three.js من CDN عبر import map؛ أي فشل يسقط إلى صورة ثابتة.

// يُحمَّل عبر import map في الصفحة (jsdelivr)؛ الحجب أو الفشل يسقط للصورة الثابتة
const TEX = new URL('../assets/tex/', import.meta.url).href;
const MODELS = new URL('../assets/models/', import.meta.url).href;
let gltfLoader = null;

// تحميل نموذج CC0 وقياسه للحجم المطلوب ووضعه على الأرض/السطح
async function placeFit(slug, file, { width, height, x, y = 0, z, rotY = 0 }) {
  const g = await gltfLoader.loadAsync(MODELS + slug + '/' + file);
  const m = g.scene;
  const bb = new THREE.Box3().setFromObject(m);
  const size = bb.getSize(new THREE.Vector3());
  const k = width ? width / size.x : height / size.y;
  m.scale.setScalar(k);
  m.rotation.y = rotY;
  const bb2 = new THREE.Box3().setFromObject(m);
  const c = bb2.getCenter(new THREE.Vector3());
  m.position.set(x - c.x, y - bb2.min.y, z - c.z);
  m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return m;
}

let THREE = null, PP = null;
let renderer = null, scene = null, camera = null, rafId = 0;
let composer = null, bloomPass = null;
let bulb = null, bulbBase = 17, screenGlow = null;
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

// خامة PBR من خامات ambientCG (CC0 1.0) المخزنة محليًا
function pbr(name, rx, ry, opts = {}) {
  const tl = new THREE.TextureLoader();
  const map = tl.load(TEX + name + '_color.jpg');
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = tl.load(TEX + name + '_normal.jpg');
  for (const t of [map, normalMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  return new THREE.MeshStandardMaterial({
    map, normalMap,
    normalScale: new THREE.Vector2(opts.normalScale || 1, opts.normalScale || 1),
    roughness: opts.rough ?? 0.9,
    color: opts.tint ?? 0xffffff,
    metalness: opts.metal ?? 0.05,
  });
}

// نسيج canvas إجرائي
function makeCanvasTexture(w, h, painter) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  painter(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// خرسانة/معدن باهت: ضجيج خفيف
function noiseTexture(base, fleck, n = 900) {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = `rgba(${fleck},${(Math.random() * 0.05).toFixed(3)})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  });
}

// بوستر «القاهرة تستحق أفكارًا أفضل»
function posterTexture() {
  return makeCanvasTexture(340, 460, (ctx, w, h) => {
    ctx.fillStyle = '#0d1a16'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3dffa0'; ctx.lineWidth = 5; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#3dffa0'; ctx.textAlign = 'center';
    ctx.font = '700 44px "Noto Kufi Arabic", sans-serif';
    ctx.fillText('القاهرة', w / 2, 110);
    ctx.font = '700 34px "Noto Kufi Arabic", sans-serif';
    ctx.fillText('تستحق', w / 2, 185);
    ctx.fillText('أفكارًا أفضل', w / 2, 250);
    // مثلث التحذير/الوادي
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(w / 2, 300); ctx.lineTo(w / 2 + 55, 390); ctx.lineTo(w / 2 - 55, 390); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#ffb347'; ctx.font = '700 40px monospace'; ctx.fillText('!', w / 2, 375);
  });
}

// علم مصر (مبسّط)
function flagTexture() {
  return makeCanvasTexture(300, 200, (ctx, w, h) => {
    ctx.fillStyle = '#a12b2b'; ctx.fillRect(0, 0, w, h / 3);
    ctx.fillStyle = '#cfc8bd'; ctx.fillRect(0, h / 3, w, h / 3);
    ctx.fillStyle = '#151312'; ctx.fillRect(0, 2 * h / 3, w, h / 3);
    ctx.fillStyle = '#b8934a';
    ctx.beginPath(); ctx.moveTo(w / 2, h / 2 - 22); ctx.lineTo(w / 2 + 14, h / 2 + 18); ctx.lineTo(w / 2 - 14, h / 2 + 18); ctx.closePath(); ctx.fill();
  });
}

// أفق القاهرة ليلًا: مباني + هرم + مئذنة
function skylineTexture() {
  return makeCanvasTexture(512, 300, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a1526'); g.addColorStop(0.65, '#132c44'); g.addColorStop(1, '#1d4258');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // نجوم
    ctx.fillStyle = 'rgba(220,230,255,0.5)';
    for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * w, Math.random() * h * 0.4, 1.2, 1.2);
    // هرم بعيد
    ctx.fillStyle = '#0b1626';
    ctx.beginPath(); ctx.moveTo(w * 0.62, h * 0.82); ctx.lineTo(w * 0.72, h * 0.42); ctx.lineTo(w * 0.82, h * 0.82); ctx.closePath(); ctx.fill();
    // مئذنة
    ctx.fillRect(w * 0.52, h * 0.3, w * 0.022, h * 0.52);
    ctx.beginPath(); ctx.moveTo(w * 0.515, h * 0.3); ctx.lineTo(w * 0.531, h * 0.22); ctx.lineTo(w * 0.547, h * 0.3); ctx.closePath(); ctx.fill();
    ctx.fillRect(w * 0.505, h * 0.42, w * 0.052, h * 0.03);
    // مباني
    ctx.fillStyle = '#0d1c30';
    const bs = [[0.02, 0.55, 0.09], [0.13, 0.62, 0.07], [0.22, 0.5, 0.1], [0.34, 0.6, 0.08], [0.86, 0.58, 0.09], [0.44, 0.66, 0.07]];
    for (const [x, y, bw] of bs) ctx.fillRect(w * x, h * y, w * bw, h * (0.98 - y));
    // نوافذ مضيئة
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = Math.random() < 0.7 ? 'rgba(255,196,110,0.85)' : 'rgba(140,220,255,0.7)';
      ctx.fillRect(Math.random() * w, h * 0.55 + Math.random() * h * 0.4, 2, 2.4);
    }
    // لافتة نيون مقهى على العمارة اليمين
    ctx.save();
    ctx.shadowColor = '#ff2a55'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#ff4a70';
    ctx.fillRect(w * 0.868, h * 0.6, w * 0.014, h * 0.22);
    ctx.fillRect(w * 0.89, h * 0.6, w * 0.014, h * 0.22);
    ctx.fillRect(w * 0.912, h * 0.6, w * 0.014, h * 0.22);
    ctx.shadowBlur = 22;
    ctx.fillStyle = 'rgba(255,42,85,0.5)';
    ctx.fillRect(w * 0.86, h * 0.585, w * 0.075, h * 0.03);
    ctx.restore();
  });
}

// السبورة: «معدل الحرق = الحياة» + منحنى + خطة 90 يوم
function whiteboardTexture() {
  return makeCanvasTexture(512, 340, (ctx, w, h) => {
    ctx.fillStyle = '#b8beb4'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 300; i++) ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    ctx.fillStyle = '#22303c'; ctx.textAlign = 'right';
    ctx.font = '700 30px "Noto Kufi Arabic", sans-serif';
    ctx.fillText('معدل الحرق = الحياة', w - 22, 48);
    ctx.strokeStyle = '#22303c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, 62); ctx.lineTo(w - 20, 62); ctx.stroke();
    // منحنى نزول
    ctx.strokeStyle = '#a12b2b'; ctx.lineWidth = 3; ctx.beginPath();
    const pts = [[30, 90], [90, 100], [150, 96], [210, 118], [270, 142], [330, 170], [390, 205]];
    pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.font = '400 17px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#33424e';
    const rows = ['أقل حرق ✓', 'أطول بقاء ✓', 'مزيد من الخيارات'];
    rows.forEach((t, i) => ctx.fillText(t, w - 40, 100 + i * 30));
    ctx.font = '700 24px "Noto Kufi Arabic", sans-serif'; ctx.fillStyle = '#22303c';
    ctx.fillText('خطة 90 يوم', w - 40, 245);
    ctx.font = '400 15px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#33424e';
    const todo = ['أطلق النسخة التجريبية ☐', 'زيادة المستخدمين إلى 50 ألف ☐', 'خفض الحرق إلى 200 ألف ☐', 'جولة تمويل ☐'];
    todo.forEach((t, i) => ctx.fillText(t, w - 40, 275 + i * 24));
  });
}

// ورقة مكتوبة
function paperTexture() {
  return makeCanvasTexture(120, 160, (ctx, w, h) => {
    ctx.fillStyle = '#9a958a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(40,50,60,0.5)'; ctx.lineWidth = 1.4;
    for (let y = 26; y < h - 14; y += 16) {
      ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(w - 12 - Math.random() * 30, y); ctx.stroke();
    }
    ctx.strokeStyle = '#a12b2b'; ctx.beginPath(); ctx.moveTo(12, 14); ctx.lineTo(52, 14); ctx.stroke();
  });
}

// سجادة بخطوط
function rugTexture() {
  return makeCanvasTexture(256, 180, (ctx, w, h) => {
    ctx.fillStyle = '#2e1d18'; ctx.fillRect(0, 0, w, h);
    const cols = ['#4a2c20', '#233028', '#5a3a24', '#1d2a30'];
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(0, i * 13, w, 7);
    }
    ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, w - 8, h - 8);
  });
}

async function buildGarage() {
  const root = new THREE.Group();

  // أرضية خرسانة حقيقية (CC0)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    pbr('floor', 3, 2.6, { rough: 0.95, normalScale: 1.2, tint: 0x5f6058 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.noCast = true;
  root.add(floor);

  // سجادة تحت المكتب
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 2.0),
    pbr('carpet', 1, 1, { rough: 0.98, tint: 0x5f4a3c })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.1, 0.006, -0.3);
  rug.userData.noCast = true;
  root.add(rug);

  // جدران خرسانة
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 6),
    pbr('wall', 3, 1.4, { rough: 0.94, normalScale: 0.8, tint: 0x6e7268 })
  );
  backWall.position.set(0, 3, -3);
  backWall.userData.noCast = true;
  root.add(backWall);

  const sideWall = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 6),
    pbr('wall', 2.6, 1.4, { rough: 0.94, normalScale: 0.8, tint: 0x64685e })
  );
  sideWall.rotation.y = Math.PI / 2;
  sideWall.position.set(-5, 3, 0);
  sideWall.userData.noCast = true;
  root.add(sideWall);

  // نافذة: أفق القاهرة ليلًا + مطر
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.4),
    new THREE.MeshBasicMaterial({ map: skylineTexture() })
  );
  winGlow.position.set(2.6, 2.4, -2.98);
  root.add(winGlow);
  const frameMat = 0x11181a;
  for (const fy of [3.12, 2.4, 1.68]) {
    const f = box(1.8, 0.06, 0.06, frameMat);
    f.position.set(2.6, fy, -2.95); root.add(f);
  }
  for (const fx of [1.72, 2.6, 3.48]) {
    const f = box(0.06, 1.5, 0.06, frameMat);
    f.position.set(fx, 2.4, -2.95); root.add(f);
  }

  // مطر كثيف خارج النافذة
  const rainGeo = new THREE.BufferGeometry();
  const N = 520;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = 1.8 + Math.random() * 1.7;
    pos[i * 3 + 1] = 1.4 + Math.random() * 2.2;
    pos[i * 3 + 2] = -2.94 - Math.random() * 0.02;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0x9ac2e0, size: 0.022, transparent: true, opacity: 0.85 }));
  root.add(rain);

  // بوستر القاهرة + العلم على الجدار الخلفي
  const poster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 1.15),
    new THREE.MeshStandardMaterial({ map: posterTexture(), roughness: 0.85 })
  );
  poster.position.set(-3.55, 2.4, -2.97);
  poster.rotation.z = 0.02;
  root.add(poster);

  // السبورة البيضاء بمحتوى الحرق
  const wb = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.0),
    new THREE.MeshStandardMaterial({ map: whiteboardTexture(), roughness: 0.7 })
  );
  wb.position.set(-2.05, 2.32, -2.96);
  root.add(wb);
  const wbFrame = box(1.58, 1.08, 0.03, 0x2a3134, 0.6);
  wbFrame.position.set(-2.05, 2.32, -3.0);
  root.add(wbFrame);
  // ملاحظات لاصقة حول السبورة
  const stickyCols = [0xd4c26a, 0xd48a5a, 0x9ac26a];
  [[-2.95, 2.75], [-2.92, 2.45], [-1.15, 2.6], [-1.18, 2.15]].forEach(([sx, sy], i) => {
    const st = new THREE.Mesh(
      new THREE.PlaneGeometry(0.09, 0.09),
      new THREE.MeshStandardMaterial({ color: stickyCols[i % 3], roughness: 0.9 })
    );
    st.position.set(sx, sy, -2.95);
    st.rotation.z = (Math.random() - 0.5) * 0.3;
    root.add(st);
  });

  // مكتب معدني حقيقي (نموذج CC0 من Poly Haven)
  const deskModel = await placeFit('metal_office_desk', 'metal_office_desk_1k.gltf', { width: 3.2, x: 0, y: 0, z: -1.1 });
  root.add(deskModel);
  deskModel.traverse(o => {
    if (o.isMesh && o.material) {
      o.material.roughness = Math.max(o.material.roughness ?? 0.5, 0.75);
      o.material.metalness = Math.min(o.material.metalness ?? 0, 0.25);
    }
  });
  const deskBB = new THREE.Box3().setFromObject(deskModel);
  const deskTop = deskBB.max.y - 0.02;
  // كل النماذج التانية بتتحمّل بالتوازي (أسرع بكتير على الموبايل)
  const propJobs = [];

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
    // ملاحظة لاصقة على الإطار
    const st = new THREE.Mesh(
      new THREE.PlaneGeometry(0.07, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xd4c26a, roughness: 0.9 })
    );
    st.position.set(0.44, 0.28, 0.367);
    st.rotation.z = 0.2;
    g.add(st);
    g.position.set(x, deskTop + 0.455, -1.35);
    g.rotation.y = rotY;
    g.rotation.x = -0.05;
    root.add(g);
  };
  mkCRT(-1.15, crtTextures[0], 0.2);
  mkCRT(0, crtTextures[2], 0);
  mkCRT(1.15, crtTextures[1], -0.2);

  // لوحة المفاتيح + فأرة
  const kb = box(0.85, 0.05, 0.3, 0x272c24, 0.75);
  kb.position.set(0, deskTop + 0.035, -0.58);
  root.add(kb);
  const mouse = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x272c24, roughness: 0.6 })
  );
  mouse.scale.set(0.8, 0.55, 1.15);
  mouse.position.set(0.62, deskTop + 0.035, -0.56);
  root.add(mouse);

  // كوب قهوة
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.04, 0.11, 12),
    new THREE.MeshStandardMaterial({ color: 0x6a3a2a, roughness: 0.5 })
  );
  mug.position.set(-0.78, deskTop + 0.06, -0.68);
  root.add(mug);
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.03, 0.009, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x6a3a2a, roughness: 0.5 })
  );
  handle.position.set(-0.72, deskTop + 0.06, -0.68);
  handle.rotation.z = -Math.PI / 2;
  root.add(handle);

  // منفضة
  const ash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.05, 0.03, 12),
    new THREE.MeshStandardMaterial({ color: 0x3a3f3a, roughness: 0.4, metalness: 0.5 })
  );
  ash.position.set(0.98, deskTop + 0.02, -0.8);
  root.add(ash);

  // أوراق مبعثرة على المكتب
  const pTex = paperTexture();
  const paperGeo = new THREE.PlaneGeometry(0.21, 0.29);
  const paperMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.9 });
  [[-0.4, -0.55, 0.3], [-0.15, -0.8, -0.2], [0.35, -0.75, 0.5], [0.75, -0.55, -0.4], [-1.05, -0.75, 0.15], [1.3, -0.7, 0.35], [0.15, -0.45, -0.55]].forEach(([px, pz, r], i) => {
    const p = new THREE.Mesh(paperGeo, paperMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = r;
    p.position.set(px, deskTop + 0.006 + i * 0.0012, pz);
    root.add(p);
  });

  // بومبوكس حقيقي + دفتر على المكتب
  propJobs.push(placeFit('boombox', 'boombox_1k.gltf', { width: 0.42, x: -1.15, y: deskTop + 0.87, z: -1.35, rotY: 0.25 }));
  propJobs.push(placeFit('binder_notebook', 'binder_notebook_1k.gltf', { width: 0.32, x: 0.58, y: deskTop, z: -0.5, rotY: 0.7 }));

  // كومة كتب على يمين المكتب
  [[0x4a3a2a, 0], [0x2a3a4a, 0.12], [0x3a2a3a, -0.08]].forEach(([col, rot], i) => {
    const b = box(0.26 - i * 0.02, 0.045, 0.19, col, 0.8);
    b.position.set(1.42, deskTop + 0.025 + i * 0.048, -1.5);
    b.rotation.y = rot;
    root.add(b);
  });

  // كرسي المؤسس + جاكيت ملقى على ظهره (مقدمة المشهد)
  const chair = new THREE.Group();
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x151a1e, roughness: 0.9 });
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.08), chairMat);
  cBack.position.set(0, 0.88, 0);
  chair.add(cBack);
  const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 0.5), chairMat);
  cSeat.position.set(0, 0.52, 0.16);
  chair.add(cSeat);
  const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0x11151a, roughness: 0.5, metalness: 0.6 }));
  cPole.position.set(0, 0.27, 0.16);
  chair.add(cPole);
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.04, 10), new THREE.MeshStandardMaterial({ color: 0x11151a, roughness: 0.5, metalness: 0.6 }));
  cBase.position.set(0, 0.12, 0.16);
  chair.add(cBase);
  // الجاكيت
  const jacket = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.26, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x232f3d, roughness: 0.95 })
  );
  jacket.position.set(0, 1.18, 0.02);
  jacket.rotation.x = -0.12;
  chair.add(jacket);
  chair.position.set(-1.05, 0, 1.7);
  chair.rotation.y = 0.6;
  root.add(chair);

  // وحدة كمبيوتر تحت المكتب بشريط LED أخضر
  const tower = box(0.24, 0.52, 0.48, 0x14181c, 0.6);
  tower.position.set(-1.25, 0.28, -0.75);
  root.add(tower);
  const led = new THREE.Mesh(
    new THREE.PlaneGeometry(0.015, 0.4),
    new THREE.MeshBasicMaterial({ color: 0x3dffa0 })
  );
  led.position.set(-1.25, 0.28, -0.508);
  root.add(led);
  const ledGlow = new THREE.PointLight(0x3dffa0, 0.8, 1.2, 2);
  ledGlow.position.set(-1.25, 0.3, -0.45);
  root.add(ledGlow);

  // رف معدني حقيقي + صناديق وكراتين وكراكيب مرآب حقيقية
  propJobs.push(placeFit('steel_frame_shelves_01', 'steel_frame_shelves_01_1k.gltf', { height: 2.2, x: -4.5, y: 0, z: -1.6, rotY: Math.PI / 2 }));
  propJobs.push(placeFit('cardboard_box_01', 'cardboard_box_01_1k.gltf', { width: 0.62, x: -3.4, y: 0, z: -1.9, rotY: 0.3 }));
  propJobs.push(placeFit('cardboard_box_01', 'cardboard_box_01_1k.gltf', { width: 0.5, x: -3.15, y: 0.52, z: -1.85, rotY: -0.25 }));
  propJobs.push(placeFit('plastic_crate_01', 'plastic_crate_01_1k.gltf', { width: 0.55, x: 3.05, y: 0, z: -1.85, rotY: 0.5 }));
  propJobs.push(placeFit('portable_generator', 'portable_generator_1k.gltf', { width: 0.8, x: -2.7, y: 0, z: -0.35, rotY: 0.5 }));
  propJobs.push(placeFit('metal_toolbox', 'metal_toolbox_1k.gltf', { width: 0.5, x: 2.25, y: 0, z: -0.9, rotY: -0.6 }));

  // طبقة الفوضى: عدّة وكراكيب وأغراض صغيرة (نماذج CC0 إضافية)
  // مصباح مكتب بذراع فوق الأوراق — مصدر الإضاءة الدافئ التاني
  propJobs.push(placeFit('desk_lamp_arm_01', 'desk_lamp_arm_01_1k.gltf', { height: 0.48, x: 1.45, y: deskTop, z: -0.62, rotY: 1.9 }));
  // رأس المصباح نفسه مضيء في النموذج — النور كفاية
  const deskLampLight = new THREE.PointLight(0xffb46a, 1.6, 2.4, 2);
  deskLampLight.position.set(1.28, deskTop + 0.34, -0.68);
  root.add(deskLampLight);
  // ساعة حيطة + كليب بورد + علبة سجاير + مفاتيح وعلب
  propJobs.push(placeFit('wall_clock', 'wall_clock_1k.gltf', { width: 0.3, x: 1.15, y: 2.85, z: -2.96 }));
  propJobs.push(placeFit('clipboard', 'clipboard_1k.gltf', { width: 0.28, x: -1.25, y: deskTop, z: -0.6, rotY: 0.4 }));
  propJobs.push(placeFit('cigarette_pack', 'cigarette_pack_1k.gltf', { width: 0.09, x: 0.85, y: deskTop, z: -0.72, rotY: 0.5 }));
  propJobs.push(placeFit('combination_wrench', 'combination_wrench_1k.gltf', { width: 0.2, x: 1.32, y: deskTop, z: -0.78, rotY: 1.1 }));
  propJobs.push(placeFit('can_rusted', 'can_rusted_1k.gltf', { width: 0.12, x: 1.02, y: deskTop, z: -0.55, rotY: 0.7 }));
  propJobs.push(placeFit('can_rusted', 'can_rusted_1k.gltf', { width: 0.12, x: 0.9, y: 0, z: 0.5, rotY: 2.1 }));
  propJobs.push(placeFit('combination_wrench', 'combination_wrench_1k.gltf', { width: 0.22, x: -2.35, y: 0, z: 0.35, rotY: -0.4 }));
  propJobs.push(placeFit('spray_paint_bottles', 'spray_paint_bottles_1k.gltf', { width: 0.3, x: 3.0, y: 0.49, z: -1.8, rotY: 0.3 }));
  propJobs.push(placeFit('metal_jerrycan', 'metal_jerrycan_1k.gltf', { width: 0.32, x: -3.25, y: 0, z: 0.2, rotY: 0.9 }));
  propJobs.push(placeFit('trashbag', 'trashbag_1k.gltf', { width: 0.55, x: -4.25, y: 0, z: -0.55, rotY: 0.7 }));

  // أوراق متناثرة على الأرض + أوراق مثبتة على الحيطة
  const floorPaperTex = paperTexture();
  const floorPaperMat = new THREE.MeshStandardMaterial({ map: floorPaperTex, color: 0xf2ece0, roughness: 0.95 });
  const paperSpots = [
    [-1.9, 0.9, 0.6], [-1.2, 1.3, -0.4], [-0.4, 0.7, 1.1], [0.4, 1.1, 0.3],
    [1.4, 0.5, -0.8], [-2.5, 0.3, 1.4], [0.9, 1.6, -0.2], [-0.8, 0.2, 1.7], [1.8, 1.2, 1.0]
  ];
  paperSpots.forEach(([px, pz, pr], i) => {
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.3), floorPaperMat);
    pp.rotation.x = -Math.PI / 2;
    pp.rotation.z = pr;
    pp.position.set(px, 0.004 + i * 0.0008, pz);
    pp.userData.noCast = true;
    root.add(pp);
  });
  [[-0.75, 2.5, 0.12], [-0.62, 2.18, -0.08], [-0.88, 2.0, 0.2]].forEach(([px, py, pr]) => {
    const wp = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), floorPaperMat);
    wp.position.set(px, py, -2.96);
    wp.rotation.z = pr;
    root.add(wp);
  });

  // مشترك كهرباء على الأرض وراء المكتب
  const strip = box(0.24, 0.055, 0.08, 0x1a1d20, 0.6);
  strip.position.set(1.9, 0.03, -2.55);
  strip.rotation.y = 0.5;
  root.add(strip);

  // نور نيون القاهرة بيتسلل من النافذة (اللافتة مرسومة في تكستشر الأفق)
  const neonGlow = new THREE.PointLight(0xff3a5f, 1.1, 5.5, 2);
  neonGlow.position.set(2.4, 2.4, -2.5);
  root.add(neonGlow);

  // كابلات: خلف المكتب + متدلية من السقف + على الجدار
  const mkCable = pts => new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 32, 0.02, 6),
    new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.9 })
  );
  root.add(mkCable([[-1.2, 1.35, -1.6], [-0.6, 0.7, -2.2], [0.4, 0.5, -2.4], [1.2, 0.9, -1.9]]));
  root.add(mkCable([[-4.9, 4.8, -2.5], [-3.0, 3.9, -2.9], [-1.2, 4.3, -2.95], [0.02, 4.15, -0.92]]));
  root.add(mkCable([[1.0, 1.0, -1.7], [1.3, 0.4, -2.5], [2.2, 0.25, -2.9], [3.0, 0.3, -2.95]]));
  root.add(mkCable([[-1.3, 0.6, -0.85], [-1.5, 0.2, -1.6], [-1.8, 0.1, -2.6]]));
  root.add(mkCable([[1.5, 1.2, -1.75], [1.7, 0.4, -2.1], [1.85, 0.08, -2.45], [1.9, 0.05, -2.55]]));
  root.add(mkCable([[-0.5, 0.05, 0.4], [0.2, 0.04, 0.9], [0.8, 0.05, 0.5], [1.1, 0.04, -0.2], [0.6, 0.05, -0.7]]));
  root.add(mkCable([[-4.9, 3.4, -1.2], [-4.85, 2.4, -0.6], [-4.9, 1.5, -1.0], [-4.85, 0.7, -0.4]]));
  root.add(mkCable([[-2.7, 0.5, -0.35], [-2.4, 0.15, -1.2], [-2.6, 0.05, -2.3], [-2.2, 0.06, -2.7]]));

  // مصباح معلّق صناعي حقيقي (نموذج CC0)
  propJobs.push(placeFit('hanging_industrial_lamp', 'hanging_industrial_lamp_1k.gltf', { height: 1.0, x: 0, y: 2.45, z: -0.9 }));
  const cordUp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 2.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x0a0c0e, roughness: 0.9 })
  );
  cordUp.position.set(0, 4.7, -0.9);
  root.add(cordUp);

  // تحميل كل نماذج الفوضى دفعة واحدة
  const propModels = await Promise.all(propJobs);
  propModels.forEach(m => root.add(m));
  const glassBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0 })
  );
  glassBulb.position.set(0, 2.6, -0.9);
  root.add(glassBulb);
  const bulbHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffc06a, transparent: true, opacity: 0.22 })
  );
  bulbHalo.position.copy(glassBulb.position);
  root.add(bulbHalo);
  bulb = new THREE.PointLight(0xffc98a, bulbBase, 10, 1.8);
  bulb.position.set(0, 2.56, -0.9);
  root.add(bulb);
  // كشاف اتجاهي من المصباح يولّد الظلال الحقيقية
  const spot = new THREE.SpotLight(0xffc98a, 11.5, 12, 0.95, 0.6, 1.6);
  spot.position.set(0, 2.56, -0.9);
  spot.target.position.set(0, 0.9, -1.1);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.002;
  spot.shadow.radius = 4;
  root.add(spot, spot.target);
  bulb.userData.spot = spot;
  glassBulb.userData.isBulb = true;
  bulb.userData.glass = glassBulb;
  bulb.userData.halo = bulbHalo;

  // توهج الشاشات على المكتب والكرسي
  screenGlow = new THREE.PointLight(0x3dffa0, 1.7, 5, 1.8);
  screenGlow.position.set(0, 1.8, -1.2);
  root.add(screenGlow);

  // تعبئة دافئة من جهة الناظر (ارتداد الغرفة)
  const frontFill = new THREE.PointLight(0xffd9a8, 2.2, 8, 2);
  frontFill.position.set(0.6, 2.1, 2.6);
  root.add(frontFill);

  // تعبئة باردة من جهة النافذة
  const winFill = new THREE.PointLight(0x3a6a9a, 1.5, 6, 2);
  winFill.position.set(2.6, 2.3, -2.4);
  root.add(winFill);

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

  // الظلال: الكل يستقبل، والأسطح الكبيرة لا ترمي
  root.traverse(o => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    o.castShadow = !o.userData.noCast && !o.material.transparent && o.geometry.type !== 'PlaneGeometry';
  });

  return root;
}

function animate(t) {
  if (disposed) return;
  rafId = requestAnimationFrame(animate);
  const s = t * 0.001;

  // وميض المصباح + اهتزاز خفيف
  const flicker = bulb.userData.flickerAmp || 0.06;
  bulb.intensity = bulbBase * (1 - flicker + Math.sin(s * 13) * flicker * 0.4 + (Math.random() < flicker * 0.06 ? -flicker * 3 : 0));
  if (bulb.userData.halo) bulb.userData.halo.material.opacity = 0.14 + (bulb.intensity / bulbBase) * 0.12;
  if (bulb.userData.spot) bulb.userData.spot.intensity = 15 * (bulb.intensity / bulbBase);
  screenGlow.intensity = 1.65 + Math.sin(s * 2.2) * 0.25;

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
  camera.position.y += ((1.7 + mouseY * 0.2) - camera.position.y) * 0.04;
  camera.lookAt(0, 1.28, -1.25);

  if (composer) composer.render(); else renderer.render(scene, camera);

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

// وضع الرسوم المنخفضة: تلقائي على الشاشات اللمسية الصغيرة (الهواتف) والعتاد الضعيف، أو يدوي عبر localStorage dv_lowgfx=1/0
export function lowGfxMode() {
  try {
    const forced = localStorage.getItem('dv_lowgfx');
    if (forced === '1') return true;
    if (forced === '0') return false;
  } catch {}
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 760;
  return (coarse && smallScreen) || cores <= 4 || mem <= 4;
}

export async function initScene3D(host, opts = {}) {
  if (renderer) return true;
  const lowGfx = lowGfxMode();
  try {
    THREE = await import('three');
    const [ec, rp, ubp, op, gl] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/OutputPass.js'),
      import('three/addons/loaders/GLTFLoader.js'),
    ]);
    PP = { EffectComposer: ec.EffectComposer, RenderPass: rp.RenderPass, UnrealBloomPass: ubp.UnrealBloomPass, OutputPass: op.OutputPass };
    gltfLoader = new gl.GLTFLoader();
  } catch {
    return false; // CDN محجوب → fallback
  }
  try {
    disposed = false;
    onLowFps = opts.onLowFps || null;
    noWatchdog = !!opts.noWatchdog;
    renderer = new THREE.WebGLRenderer({ antialias: !lowGfx, alpha: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(lowGfx ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.setClearColor(0x04080a);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.72;
    renderer.shadowMap.enabled = !lowGfx;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x04080a, 0.075);
    scene.add(new THREE.AmbientLight(0x33302a, 0.5));
    scene.add(await buildGarage());

    camera = new THREE.PerspectiveCamera(46, (host.clientWidth || window.innerWidth) / (host.clientHeight || window.innerHeight), 0.1, 40);
    camera.position.set(0.1, 1.7, 2.55);
    camera.lookAt(0, 1.28, -1.25);

    // الشاشتان الثابتتان
    paintStaticCRT(crtCanvases[0].getContext('2d'), 440, 300, paintMenu);
    crtTextures[0].needsUpdate = true;
    paintStaticCRT(crtCanvases[1].getContext('2d'), 440, 300, paintBurn);
    crtTextures[1].needsUpdate = true;

    // ما بعد المعالجة: توهج خفيف للشاشات والمصباح (يُتخطى في وضع الرسوم المنخفضة)
    if (!lowGfx) {
      composer = new PP.EffectComposer(renderer);
      composer.addPass(new PP.RenderPass(scene, camera));
      bloomPass = new PP.UnrealBloomPass(
        new THREE.Vector2(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight),
        0.28, 0.5, 0.95
      );
      composer.addPass(bloomPass);
      composer.addPass(new PP.OutputPass());
    }

    window.addEventListener('mousemove', onMouse);
    window.addEventListener('resize', onResize);
    window.__dbgScene = scene; // خطاف فحص للقطات التصحيح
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
  if (composer) composer.setSize(window.innerWidth, window.innerHeight);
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
  if (composer) { try { composer.dispose(); } catch {} composer = null; bloomPass = null; }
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
