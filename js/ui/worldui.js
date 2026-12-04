// V2: شاشة العالم — خريطة الأرض بشكل إلكتروني، مع شريط زمن (تاريخ ظاهر، إيقاف/تشغيل/تسريع).
// اللعب نصف تلقائي: التشغيل يقدّم الشهور، ويتوقف عند أي شيء يحتاج قرارًا (بطاقة الشهر أو حارس المهام).
import { el } from '../lib/dom.js';
import { sfx } from '../lib/sfx.js';
import { LAND } from '../data/worldmap.js';
import { marketSnapshot } from '../data/market.js';

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const START_YEAR = 2026;
const START_MONTH = 0; // يناير

export function monthLabel(month) {
  const m = Math.max(1, month || 1);
  const idx = START_MONTH + (m - 1);
  return MONTHS[idx % 12] + ' ' + (START_YEAR + Math.floor(idx / 12));
}

// موقع ثابت لكل منافس على الخريطة (من معرّفه)، حتى لا تقفز العُقد بين الشهور.
const SPOTS = [
  [55.3, 25.2], [46.7, 24.7], [28.0, -26.2], [3.4, 6.5], [-0.1, 51.5], [-74.0, 40.7],
  [-122.4, 37.8], [-99.1, 19.4], [-46.6, -23.5], [77.2, 28.6], [103.8, 1.35], [139.7, 35.7],
  [151.2, -33.9], [37.6, 55.8], [12.5, 41.9], [18.4, -33.9],
];
function spotFor(id, i) {
  let h = 0;
  for (let k = 0; k < id.length; k++) h = (h * 31 + id.charCodeAt(k)) % 9973;
  return SPOTS[(h + i) % SPOTS.length];
}
const x = (lon) => lon + 180;
const y = (lat) => 90 - lat;

export function openWorld(getState, opts) {
  const o = opts || {};
  const ov = el('div', 'world-ov');
  ov.id = 'world-screen';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', 'العالم');

  // ── HUD أعلى الشاشة
  const hud = el('div', 'world-hud');
  const co = el('div', 'wh-co');
  co.append(el('b', 'wh-name', (getState() && getState().companyName) || 'شركتك'));
  co.append(el('span', 'wh-stage', ''));
  const nums = el('div', 'wh-nums');
  const nDate = el('span', 'wh-num'); const nCash = el('span', 'wh-num'); const nMrr = el('span', 'wh-num'); const nShare = el('span', 'wh-num');
  nums.append(nDate, nCash, nMrr, nShare);
  hud.append(co, nums);
  ov.append(hud);

  // ── الخريطة
  const mapWrap = el('div', 'world-map');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 360 180');
  svg.setAttribute('class', 'wm-svg');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const grid = document.createElementNS(svg.namespaceURI, 'g');
  for (let lon = -150; lon <= 150; lon += 30) {
    const l = document.createElementNS(svg.namespaceURI, 'line');
    l.setAttribute('x1', String(x(lon))); l.setAttribute('x2', String(x(lon)));
    l.setAttribute('y1', '0'); l.setAttribute('y2', '180'); l.setAttribute('class', 'wm-grid');
    grid.append(l);
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const l = document.createElementNS(svg.namespaceURI, 'line');
    l.setAttribute('y1', String(y(lat))); l.setAttribute('y2', String(y(lat)));
    l.setAttribute('x1', '0'); l.setAttribute('x2', '360'); l.setAttribute('class', 'wm-grid');
    grid.append(l);
  }
  svg.append(grid);
  const landG = document.createElementNS(svg.namespaceURI, 'g');
  for (const poly of LAND) {
    const p = document.createElementNS(svg.namespaceURI, 'path');
    let d = '';
    for (let i = 0; i < poly.length; i++) d += (i ? 'L' : 'M') + x(poly[i][0]).toFixed(1) + ' ' + y(poly[i][1]).toFixed(1);
    p.setAttribute('d', d + 'Z');
    p.setAttribute('class', 'wm-land');
    landG.append(p);
  }
  svg.append(landG);
  const nodesG = document.createElementNS(svg.namespaceURI, 'g');
  svg.append(nodesG);
  mapWrap.append(svg);
  const legend = el('div', 'wm-legend', 'شركتك ◆ · المنافسون ● · حجم الحلقة = حصتهم');
  mapWrap.append(legend);
  ov.append(mapWrap);

  // ── شريط الزمن
  const bar = el('div', 'world-time');
  const date = el('div', 'wt-date');
  const play = el('button', 'wt-btn', '▶'); play.type = 'button'; play.setAttribute('aria-label', 'تشغيل الوقت');
  const speed = el('button', 'wt-btn wt-speed', '×1'); speed.type = 'button'; speed.setAttribute('aria-label', 'سرعة الوقت');
  const end = el('button', 'wt-end', 'أنهِ الشهر'); end.type = 'button';
  bar.append(date, play, speed, end);
  ov.append(bar);

  let playing = false, mult = 1, timer = null;
  const needsPlayer = () => /ما قرارك لهذا الشهر/.test(document.body.innerText || '');
  const speedMs = () => (mult === 1 ? 1700 : 800);

  function stop() { playing = false; play.textContent = '▶'; play.setAttribute('aria-label', 'تشغيل الوقت'); clearTimeout(timer); timer = null; }
  function tick() {
    if (!playing) return;
    // نصف تلقائي: يتوقف عند أي بطاقة تحتاج قرار اللاعب، ويكمل بطاقات النتيجة وحده.
    if (needsPlayer()) { stop(); return; }
    if (o.onEndMonth) o.onEndMonth();
    timer = setTimeout(tick, speedMs());
  }
  play.addEventListener('click', () => {
    sfx.click();
    if (playing) { stop(); return; }
    if (needsPlayer()) return; // لا تشغيل فوق قرار مفتوح
    playing = true; play.textContent = '⏸'; play.setAttribute('aria-label', 'إيقاف الوقت');
    timer = setTimeout(tick, 200);
  });
  speed.addEventListener('click', () => { sfx.click(); mult = mult === 1 ? 2 : 1; speed.textContent = '×' + mult; if (playing) { clearTimeout(timer); timer = setTimeout(tick, 200); } });
  end.addEventListener('click', () => { sfx.click(); stop(); if (o.onEndMonth) o.onEndMonth(); });
  const close = el('button', 'world-close', '✕'); close.type = 'button'; close.setAttribute('aria-label', 'إغلاق العالم');
  close.addEventListener('click', () => { stop(); ov.remove(); if (o.onClose) o.onClose(); });
  bar.append(close);

  function render() {
    const s = getState(); if (!s) return;
    const snap = marketSnapshot(s);
    nDate.textContent = 'الشهر ' + s.month + ' · ' + monthLabel(s.month);
    nCash.textContent = 'نقد $' + Math.round(s.cash || 0).toLocaleString('en-US');
    nMrr.textContent = 'إيراد $' + Math.round(s.mrr || 0).toLocaleString('en-US');
    nShare.textContent = 'حصتك ' + snap.playerShare + '%';
    date.textContent = monthLabel(s.month);
    const st = ov.querySelector('.wh-stage');
    const HQ = { garage: 'المرآب', cowork: 'مساحة عمل مشتركة', office: 'مكتب خاص', tower: 'برج المقر' };
    if (st) st.textContent = s.stage ? 'المقر: ' + (HQ[s.stage] || s.stage) : '';
    while (nodesG.firstChild) nodesG.removeChild(nodesG.firstChild);
    // شركتك: القاهرة
    const me = document.createElementNS(svg.namespaceURI, 'g');
    const meC = document.createElementNS(svg.namespaceURI, 'circle');
    meC.setAttribute('cx', String(x(31.2))); meC.setAttribute('cy', String(y(30.0)));
    meC.setAttribute('r', String(1.6 + Math.min(6, snap.playerShare / 6)));
    meC.setAttribute('class', 'wm-me');
    me.append(meC);
    nodesG.append(me);
    snap.rows.forEach((r, i) => {
      const pos = spotFor(r.id, i);
      const g = document.createElementNS(svg.namespaceURI, 'g');
      const c = document.createElementNS(svg.namespaceURI, 'circle');
      c.setAttribute('cx', String(x(pos[0]))); c.setAttribute('cy', String(y(pos[1])));
      c.setAttribute('r', String(0.8 + Math.min(4.5, r.share / 7)));
      c.setAttribute('class', 'wm-co');
      g.append(c);
      nodesG.append(g);
    });
  }
  render();
  const repaint = setInterval(render, 900);
  const cleanup = () => clearInterval(repaint);
  ov.addEventListener('dvos-world-close', cleanup);
  return ov;
}
