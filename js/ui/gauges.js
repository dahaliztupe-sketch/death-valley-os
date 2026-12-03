// العدادات الدائرية التناظرية: الدين التقني وصحة المؤسس والاستقرار العقلي.
// الدين فوق 80%: اهتزاز وجزيئات دخان.

import { qs, clamp } from '../lib/dom.js';

function gaugeSVG(value, color, label) {
  const v = clamp(value, 0, 100);
  const angle = -120 + (v / 100) * 240;
  const rad = (angle * Math.PI) / 180;
  const nx = 50 + 30 * Math.sin(rad);
  const ny = 50 - 30 * Math.cos(rad);
  const arcEnd = -120 + 240 * (v / 100);
  const large = arcEnd + 120 > 180 ? 1 : 0;
  const ax = 50 + 38 * Math.sin((-120 * Math.PI) / 180);
  const ay = 50 - 38 * Math.cos((-120 * Math.PI) / 180);
  const ex = 50 + 38 * Math.sin((arcEnd * Math.PI) / 180);
  const ey = 50 - 38 * Math.cos((arcEnd * Math.PI) / 180);
  const ticks = [0, 25, 50, 75, 100].map(t => {
    const a = ((-120 + (t / 100) * 240) * Math.PI) / 180;
    const x1 = 50 + 33 * Math.sin(a), y1 = 50 - 33 * Math.cos(a);
    const x2 = 50 + 37 * Math.sin(a), y2 = 50 - 37 * Math.cos(a);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2a3a34" stroke-width="1.6"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 78">
    <path d="M ${ax} ${ay} A 38 38 0 1 1 ${50 - ax} ${ay}" fill="none" stroke="#131a21" stroke-width="7" stroke-linecap="round"/>
    ${v > 1 ? `<path d="M ${ax} ${ay} A 38 38 0 ${large} 1 ${ex} ${ey}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" style="filter:drop-shadow(0 0 5px ${color})"/>` : ''}
    ${ticks}
    <line x1="50" y1="50" x2="${nx}" y2="${ny}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="4" fill="${color}"/>
    <text x="50" y="72" text-anchor="middle" fill="${color}" font-size="12" font-family="Share Tech Mono, monospace">${Math.round(v)}%</text>
  </svg><div class="gauge-title">${label}</div>`;
}

function renderBox(id, value, colorFn, label, criticalAt) {
  const box = qs(id);
  if (!box) return;
  box.innerHTML = gaugeSVG(value, colorFn(value), label);
  const critical = criticalAt === 'high' ? value > 80 : value < 20;
  box.classList.toggle('critical', critical);
  if (criticalAt === 'high' && value > 80) {
    if (!box.querySelector('.smoke-particle')) {
      for (let i = 0; i < 3; i++) {
        const p = document.createElement('span');
        p.className = 'smoke-particle';
        p.style.animationDelay = `${i * 0.7}s`;
        box.appendChild(p);
      }
    }
  } else {
    box.querySelectorAll('.smoke-particle').forEach(p => p.remove());
  }
}

export function renderGauges(state) {
  renderBox('#gauge-debt', state.techDebt, v => v > 80 ? '#ff4655' : v > 55 ? '#ffb347' : '#46ffbe', 'الدين التقني', 'high');
  renderBox('#gauge-health', state.health, v => v < 20 ? '#ff4655' : v < 40 ? '#ffb347' : '#46ffbe', 'صحة المؤسس', 'low');
  renderBox('#gauge-mental', state.mental, v => v < 20 ? '#ff4655' : v < 40 ? '#ffb347' : '#46ffbe', 'الاستقرار العقلي', 'low');

  const fatigue = qs('#fatigue-overlay');
  if (fatigue) fatigue.classList.toggle('active', state.health < 25 || state.mental < 25);
}

export function renderRadar(state) {
  const radar = qs('#radar');
  if (!radar) return;
  const positions = [[28, 30], [62, 22], [45, 58], [70, 66], [30, 70]];
  let blips = '';
  state.rivals.forEach((r, i) => {
    const [x, y] = positions[i % positions.length];
    const rel = r.relation || 0;
    const relLabel = r.declaredWar ? ' — حرب معلنة' : rel <= -30 ? ' — عداء مكتوم' : rel >= 20 ? ' — علاقة طيبة' : '';
    blips += `<div class="radar-blip" style="left:${x}%;top:${y}%" title="منافس: ${r.name} — PMF ${Math.round(r.pmf)}${relLabel}"></div>`;
  });
  const [ix, iy] = positions[3];
  blips += `<div class="radar-blip investor" style="left:${ix}%;top:${iy}%" title="مستثمرون يراقبون السوق"></div>`;
  radar.innerHTML = `<div class="radar-title">رادار السوق</div>
    <div class="radar-disc"><div class="radar-sweep"></div>${blips}</div>`;
}
