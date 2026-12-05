// خلفية دائمة: الكرة الأرضية تعيش خلف شاشة القيادة، ولا تُفتح ولا تُغلق.
// اللوحات تنزلق فوقها من الأسفل. تُوقف الكرة فقط حين يغطيها شيء بالكامل.
import { el } from '../lib/dom.js';
import { createGlobe } from './globe.js';
import { spotFor } from './worldui.js';
import { marketSnapshot } from '../data/market.js';

let root = null, globe = null, getStateFn = null, paused = false;

export function mountBackdrop(getState, handlers) {
  if (root) return root;
  getStateFn = getState;
  root = el('div', '');
  root.id = 'world-bg';
  root.setAttribute('aria-hidden', 'true');
  const holder = el('div', 'wb-holder');
  const canvas = document.createElement('canvas');
  canvas.className = 'wb-canvas';
  holder.append(canvas);
  root.append(holder);
  document.body.append(root);
  globe = createGlobe(canvas, { lon: 30, lat: 22, onNode: handlers && handlers.onNode });
  document.body.classList.add('map-backdrop');
  attachParallax();
  return root;
}

// مواضع عقد المنافسين على الكرة، من snapshot السوق نفسه الذي تقرأه شاشة العالم.
export function refreshBackdrop() {
  if (!globe || !getStateFn) return;
  const s = getStateFn();
  if (!s) return;
  let nodes = [];
  try {
    const rows = (marketSnapshot(s).rows || []);
    nodes = rows.map((r, i) => {
      const [lon, lat] = spotFor(r.id, i);
      // العمق يحمل معلومة: الحجم من الحصة، والفئة من tier، واللون من الموقف.
      return { id: r.id, name: r.name, lon, lat, me: !!r.me, size: Number(r.share) || 0, tier: r.tier, stance: r.stance };
    });
  } catch { nodes = []; }
  globe.setNodes(nodes);
  globe.redraw();
}

export function setBackdropPaused(on) {
  if (!globe || paused === !!on) return;
  paused = !!on;
  if (paused) globe.pause(); else globe.resume();
}

// فرق العمق: الورقة تنزلق، والكرة تنزاح بجزء من حركتها — فتُقرأ طبقتان لا صورة خلفية.
// التحويل على الحاوية فقط (compositor) ولا يلمس رسم الكرة.
let parallaxBound = false;
function attachParallax() {
  if (parallaxBound) return;
  parallaxBound = true;
  let queued = false;
  const apply = () => {
    queued = false;
    const sheet = document.querySelector('#card-screen');
    const body = document.querySelector('#drawer-body, .drawer-body');
    const y = Math.min(26, Math.round(((sheet ? sheet.scrollTop : 0) + (body ? body.scrollTop : 0)) * 0.06));
    if (root) root.style.transform = y ? `translateY(-${y}px)` : '';
  };
  const onScroll = () => { if (queued) return; queued = true; requestAnimationFrame(apply); };
  document.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', onScroll);
}

export function backdropNode() { return root; }
