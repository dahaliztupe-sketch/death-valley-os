// V2: كرة أرضية بإسقاط أورثوغرافي على Canvas 2D — رياضيات كرة حقيقية بلا WebGL، تعمل على أي WebView قديم.
// تدور بالسحب، وتلف وحدها عند السكون. لا صور: خطوط القارات تُسقَط كل إطار.
import { LAND } from '../data/worldmap.js';

const D2R = Math.PI / 180;

function project(lon, lat, lon0, lat0) {
  const l = (lon - lon0) * D2R, p = lat * D2R, p0 = lat0 * D2R;
  const cp = Math.cos(p), sp = Math.sin(p), cp0 = Math.cos(p0), sp0 = Math.sin(p0);
  return { x: cp * Math.sin(l), y: cp0 * sp - sp0 * cp * Math.cos(l), z: sp0 * sp + cp0 * cp * Math.cos(l) };
}

export function createGlobe(canvas, opts) {
  const o = opts || {};
  const ctx = canvas.getContext('2d');
  let lon0 = o.lon || 30, lat0 = o.lat || 22, spin = true, raf = null, last = 0, paused = false;
  const dpr = Math.min(2, (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1));
  let nodes = [];

  function resize() {
    // الكرة مربّعة دائمًا: لا تمدّد ولا قطع على الشاشات الطويلة.
    const box = canvas.parentElement || canvas;
    const w = box.clientWidth || 320, h = box.clientHeight || 320;
    const size = Math.max(180, Math.min(w, h));
    canvas.style.width = size + 'px'; canvas.style.height = size + 'px';
    canvas.width = Math.round(size * dpr); canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw() {
    const w = canvas.clientWidth || 320, h = canvas.clientHeight || 320;
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46;
    ctx.clearRect(0, 0, w, h);
    // هالة الغلاف الجوي
    const glow = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.12);
    glow.addColorStop(0, 'rgba(0,255,196,0.20)');
    glow.addColorStop(1, 'rgba(0,255,196,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, 0, Math.PI * 2); ctx.fill();
    // المحيط
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = '#03201a'; ctx.fill();
    // خطوط الطول والعرض
    ctx.strokeStyle = 'rgba(0,255,196,0.12)'; ctx.lineWidth = 1;
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath(); let started = false;
      for (let lat = -90; lat <= 90; lat += 5) {
        const p = project(lon, lat, lon0, lat0);
        if (p.z <= 0) { started = false; continue; }
        const X = cx + p.x * R, Y = cy - p.y * R;
        if (!started) { ctx.moveTo(X, Y); started = true; } else ctx.lineTo(X, Y);
      }
      ctx.stroke();
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath(); let started = false;
      for (let lon = -180; lon <= 180; lon += 5) {
        const p = project(lon, lat, lon0, lat0);
        if (p.z <= 0) { started = false; continue; }
        const X = cx + p.x * R, Y = cy - p.y * R;
        if (!started) { ctx.moveTo(X, Y); started = true; } else ctx.lineTo(X, Y);
      }
      ctx.stroke();
    }
    // القارات: نقطة نقطة، ونقطع عند الأفق
    ctx.strokeStyle = 'rgba(0,255,196,0.55)'; ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(0,255,196,0.07)';
    for (const poly of LAND) {
      ctx.beginPath(); let started = false, any = false;
      for (let i = 0; i < poly.length; i++) {
        const p = project(poly[i][0], poly[i][1], lon0, lat0);
        if (p.z <= 0) { started = false; continue; }
        const X = cx + p.x * R, Y = cy - p.y * R;
        if (!started) { ctx.moveTo(X, Y); started = true; any = true; } else ctx.lineTo(X, Y);
      }
      if (any) { ctx.stroke(); ctx.fill(); }
    }
    // العُقد: شركتك والمنافسون
    const ordered = nodes.slice().sort((a, b) => (a.me ? 1 : 0) - (b.me ? 1 : 0));
    for (const n of ordered) {
      const p = project(n.lon, n.lat, lon0, lat0);
      if (p.z <= 0.02) continue;
      const X = cx + p.x * R, Y = cy - p.y * R;
      // الحجم من فئة الشركة (ناشئة/متوسطة/كبيرة)، واللون من العلاقة (صديق/محايد/عدو).
      const tierMult = n.tier === 'big' ? 1.9 : (n.tier === 'mid' ? 1.35 : 1);
      const r = (n.me ? 4 + Math.min(6, n.size / 6) : 2.2 + Math.min(4.5, n.size / 8)) * tierMult;
      const pal = n.stance === 'friendly' ? ['rgba(120,255,190,0.35)', 'rgba(150,255,205,0.9)']
        : (n.stance === 'hostile' ? ['rgba(255,110,110,0.35)', 'rgba(255,130,130,0.9)']
          : ['rgba(200,215,220,0.25)', 'rgba(215,230,235,0.75)']);
      ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2);
      if (n.me) { ctx.fillStyle = 'rgba(125,255,207,0.95)'; ctx.fill(); ctx.strokeStyle = 'rgba(234,255,247,0.9)'; }
      else { ctx.fillStyle = pal[0]; ctx.fill(); ctx.strokeStyle = pal[1]; }
      ctx.lineWidth = 1.2; ctx.stroke();
      if (n.tier === 'big') { ctx.beginPath(); ctx.arc(X, Y, r + 2.4, 0, Math.PI * 2); ctx.strokeStyle = pal[1]; ctx.lineWidth = 0.8; ctx.stroke(); }
    }
    // حد الكوكب
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(125,255,207,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
  }

  function loop(t) {
    if (paused) { raf = null; return; }
    const dt = last ? Math.min(60, t - last) : 16; last = t;
    if (spin) lon0 = (lon0 + dt * 0.008) % 360;
    draw();
    raf = requestAnimationFrame(loop);
  }

  // سحب بالإصبع أو الفأرة
  let drag = false, px = 0, py = 0;
  const down = (e) => { drag = true; spin = false; const p = e.touches ? e.touches[0] : e; px = p.clientX; py = p.clientY; };
  const move = (e) => {
    if (!drag) return;
    const p = e.touches ? e.touches[0] : e;
    lon0 = (lon0 - (p.clientX - px) * 0.4) % 360;
    lat0 = Math.max(-70, Math.min(70, lat0 + (p.clientY - py) * 0.3));
    px = p.clientX; py = p.clientY;
    if (e.cancelable) e.preventDefault();
  };
  const up = () => { drag = false; };
  // ضغطة قصيرة على عقدة تفتح بطاقتها (ولا تُحسب سحبًا إن تحركت الإصبع قليلًا).
  let downAt = null;
  canvas.addEventListener('click', (e) => {
    if (!o.onNode) return;
    const w = canvas.clientWidth || 320, h = canvas.clientHeight || 320;
    const R = Math.min(w, h) * 0.46, cx = w / 2, cy = h / 2;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    let best = null, bestD = 26;
    for (const n of nodes) {
      if (n.me) continue;
      const p = project(n.lon, n.lat, lon0, lat0);
      if (p.z <= 0.02) continue;
      const d = Math.hypot(cx + p.x * R - mx, cy - p.y * R - my);
      if (d < bestD) { bestD = d; best = n; }
    }
    if (best) o.onNode(best);
  });
  canvas.addEventListener('mousedown', down); canvas.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  canvas.addEventListener('touchstart', down, { passive: true });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', up);

  resize();
  raf = requestAnimationFrame(loop);
  return {
    setNodes(list) { nodes = list || []; },
    stop() { if (raf) cancelAnimationFrame(raf); raf = null; spin = false; },
    // إيقاف الرسم مع بقاء الكرة في مكانها (لتوفير المعالج عندما يغطيها شيء بالكامل)
    pause() { paused = true; if (raf) cancelAnimationFrame(raf); raf = null; },
    resume() { if (!paused) return; paused = false; last = 0; if (!raf) raf = requestAnimationFrame(loop); },
    redraw: draw,
  };
}
