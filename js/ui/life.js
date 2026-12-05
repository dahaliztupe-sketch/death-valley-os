// لوحة الحياة الشخصية: ثلاثة أبواب، كل واحد يقول شرطه وثمنه قبل الضغط.
import { el, fmtMoney } from '../lib/dom.js';
import { lifeOptions, LIFE_MOVES } from '../engine/life.js';

function money(n) {
  const span = el('span', 'money', fmtMoney(n));
  span.setAttribute('dir', 'ltr');
  span.style.unicodeBidi = 'isolate';
  return span;
}

// لون الأثر يتبع إشارته: السلبي أحمر، الإيجابي أخضر. مقيس في test/life.test.js.
export function deltaTone(n) {
  return Number(n) < 0 ? 'is-neg' : 'is-pos';
}

export function renderLife(state, h = {}) {
  const box = el('div', 'panel life');
  box.appendChild(el('h3', '', 'الحياة الشخصية'));
  box.appendChild(el('p', 'life-note', 'الشركة تأخذ من جسدك ووقتك. هذه ثلاثة أبواب تُفتح عندما تحتاجها، وكل واحد يُؤخذ مرة واحدة في التشغيل.'));
  const opts = lifeOptions(state);
  for (const m of opts) {
    const card = el('div', 'life-move' + (m.available ? '' : ' is-off') + (m.usedMonth ? ' is-used' : ''));
    const head = el('div', 'life-move-head');
    head.append(el('span', 'life-move-name', m.name));
    if (m.usedMonth) head.append(el('span', 'life-used-tag', `أُخذ في الشهر ${m.usedMonth}`));
    card.append(head);
    card.append(el('p', 'life-move-line', m.line));
    const deltas = el('div', 'life-deltas');
    if (m.cash) deltas.append(money(m.cash));
    if (m.health) deltas.append(el('span', 'life-delta ' + deltaTone(m.health), `صحة ${m.health > 0 ? '+' : ''}${m.health}`));
    if (m.mental) deltas.append(el('span', 'life-delta ' + deltaTone(m.mental), `ذهن ${m.mental > 0 ? '+' : ''}${m.mental}`));
    if (m.pmf) deltas.append(el('span', 'life-delta ' + deltaTone(m.pmf), `ملاءمة +${m.pmf}`));
    if (m.rest) deltas.append(el('span', 'life-delta is-warn', 'مهامك تتجمد شهرًا'));
    card.append(deltas);
    card.append(el('p', 'life-gate', m.available ? 'متاح الآن' : (m.usedMonth ? 'لا يعود' : m.gateText)));
    const btn = el('button', 'life-btn', m.available ? 'خُذه' : 'غير متاح');
    btn.type = 'button';
    btn.disabled = !m.available;
    btn.addEventListener('click', () => { if (typeof h.onLifeMove === 'function') h.onLifeMove(m.id); });
    card.append(btn);
    box.appendChild(card);
  }
  return box;
}
