// خلفية دائمة: الكرة الأرضية تعيش خلف شاشة القيادة، ولا تُفتح ولا تُغلق.
// اللوحات تنزلق فوقها من الأسفل. تُوقف الكرة فقط حين يغطيها شيء بالكامل.
import { el } from '../lib/dom.js';
import { createGlobe } from './globe.js';
import { spotFor } from './worldui.js';
import { marketSnapshot } from '../data/market.js';

let root = null, globe = null, getStateFn = null, paused = false;

export function mountBackdrop(getState) {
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
  globe = createGlobe(canvas, { lon: 30, lat: 22 });
  document.body.classList.add('map-backdrop');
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
      return { id: r.id, name: r.name, lon, lat, me: !!r.me };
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

export function backdropNode() { return root; }
