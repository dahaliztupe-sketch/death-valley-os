// مقاطع الفيديو السينمائية: اختيارية، صامتة، وتُتخطى عند توفير البيانات أو تقليل الحركة.
export function clipAllowed() {
  const c = navigator.connection;
  if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return false;
  return !(matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
}
export function makeClip(name, cls = 'clip') {
  if (!clipAllowed()) return null;
  const v = document.createElement('video');
  v.className = cls;
  v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
  v.preload = 'metadata'; v.disableRemotePlayback = true; v.controls = false; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
  const s = document.createElement('source');
  s.src = new URL(`../../assets/video/shot-${name}.webm`, import.meta.url).href;
  s.type = 'video/webm';
  v.appendChild(s);
  v.addEventListener('error', () => v.remove(), true);
  // توفير البطارية: أوقف الفيديو خارج الشاشة أو والصفحة مخفية
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach(e => { if (!v.isConnected) return; e.isIntersecting ? v.play().catch(() => {}) : v.pause(); })).observe(v);
  document.addEventListener('visibilitychange', () => { if (document.hidden) v.pause(); else if (v.isConnected) v.play().catch(() => {}); });
  return v;
}
