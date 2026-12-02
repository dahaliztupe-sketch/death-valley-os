// الشريط العلوي وشريط الأخبار العاجلة.

import { qs, fmtMoney, clamp } from '../lib/dom.js';
import { computeRunway, avgLoyalty } from '../engine/state.js';
import { monthGoal } from '../data/progress.js';

const prev = {};

function setStat(id, text, level = '') {
  const box = qs(id);
  if (!box) return;
  const v = box.querySelector('.hud-value');
  if (v.textContent !== text) {
    const a = parseFloat((v.textContent || '').replace(/[^0-9.\-]/g, '')), b = parseFloat(text.replace(/[^0-9.\-]/g, ''));
    const pre = text.match(/^[^0-9\-]*/)[0], suf = text.match(/[^0-9.]*$/)[0];
    if (isFinite(a) && isFinite(b) && a !== b && !matchMedia('(prefers-reduced-motion: reduce)').matches && /^[$\d\-]/.test(text) && (v.textContent || '').endsWith(suf)) {
      const t0 = performance.now(), dec = (text.match(/\.(\d+)/) || [,''])[1].length;
      const step = (t) => { const k = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - k, 3); v.textContent = pre + (a + (b - a) * e).toFixed(dec) + suf; if (k < 1) requestAnimationFrame(step); else v.textContent = text; };
      requestAnimationFrame(step);
    } else v.textContent = text;
    v.classList.remove('flicker');
    void v.offsetWidth;
    v.classList.add('flicker');
  }
  v.classList.toggle('danger', level === 'danger');
  v.classList.toggle('warn', level === 'warn');
}

export function updateHUD(state) {
  setStat('#hud-cash', fmtMoney(state.cash), state.cash < 0 ? 'danger' : state.cash < 3000 ? 'warn' : '');
  setStat('#hud-mrr', fmtMoney(state.mrr));
  setStat('#hud-pmf', `${Math.round(state.pmf)}%`, state.pmf < 30 ? 'danger' : state.pmf < 45 ? 'warn' : '');
  const runway = computeRunway(state);
  const runwayText = runway === Infinity ? '∞' : runway < 1 ? '<1' : `${Math.floor(runway)}`;
  setStat('#hud-runway', runwayText, runway !== Infinity && runway < 2 ? 'danger' : runway < 4 ? 'warn' : '');
  setStat('#hud-month', String(state.month));
  const vit = { health: state.health, mental: state.mental, loyalty: state.employees.length ? avgLoyalty(state) : 100 };
  for (const [k, val] of Object.entries(vit)) {
    const box = qs('#vital-' + k); if (!box) continue; const v = Math.round(clamp(val, 0, 100));
    const bar = box.querySelector('.v-bar'); bar.setAttribute('aria-valuenow', v); bar.querySelector('i').style.width = v + '%';
    box.classList.toggle('low', v < 30); box.classList.toggle('mid', v >= 30 && v < 55);
  }
  const g = qs('#month-goal'); if (g) g.textContent = monthGoal(state);
}

export function pushTicker(items) {
  const t = qs('#ticker');
  if (!t || !items.length) return;
  tickerMemory.push(...items);
  while (tickerMemory.length > 12) tickerMemory.shift();
  t.textContent = tickerMemory.join('   •••   ');
  t.style.animation = 'none';
  void t.offsetWidth;
  t.style.animation = '';
}

const tickerMemory = [];
