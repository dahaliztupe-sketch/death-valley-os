// لوحة الاستحواذ العدائي: من يضغط عليك، بقوة أي رقم، وثلاثة دفاعات بكلفتها.
import { el, fmtMoney } from '../lib/dom.js';
import { hostileState, hostileMoves, effectivePressure, HOSTILE_RULES } from '../engine/hostile.js';
import { rivalsByKind } from '../engine/hostile.js';

function money(n) {
  const span = el('span', 'money', fmtMoney(n));
  span.setAttribute('dir', 'ltr');
  span.style.unicodeBidi = 'isolate';
  return span;
}

export function renderHostile(state, h = {}) {
  const box = el('div', 'panel hostile');
  box.appendChild(el('h3', '', 'الاستحواذ العدائي'));
  const s = hostileState(state);
  if (!s.rival) { box.appendChild(el('p', 'hostile-none', 'لا منافس حيّ في السوق بعد.')); return box; }

  const pressure = effectivePressure(state);
  const head = el('div', 'hostile-head');
  head.append(el('span', 'hostile-name', s.rival.name));
  head.append(el('span', 'hostile-power', `قوته ${s.rival.power} · دفاعك ${s.defense}`));
  box.appendChild(head);

  const bar = el('div', 'hostile-bar');
  const fill = el('i');
  fill.style.width = `${pressure}%`;
  fill.className = pressure >= HOSTILE_RULES.forceAt ? 'low' : pressure >= HOSTILE_RULES.threatAt ? 'mid' : '';
  bar.append(fill);
  box.appendChild(bar);
  const num = el('div', 'hostile-num');
  num.append(el('span', '', 'ضغط الاستحواذ'), el('b', '', `${pressure} من 100`));
  box.appendChild(num);
  box.appendChild(el('p', 'hostile-note', pressure >= HOSTILE_RULES.forceAt
    ? 'الضغط بلغ حده: عند نهاية الشهر يُفرض البيع بسعر أقل من السوق.'
    : pressure >= HOSTILE_RULES.threatAt
      ? 'تهديد معلن. كل شهر بلا دفاع يقرّبه من البيع المفروض.'
      : `تحت ${HOSTILE_RULES.threatAt} لا تهديد. الدفاع متاح إن أردت.`));

  const kinds = rivalsByKind(state);
  box.appendChild(el('p', 'hostile-kind', `السوق الآن: ${kinds.ghosts} شركة أشباح و${kinds.real} شركة لاعب حقيقي مدرَجة. الأشباح افتراض، واللاعب الحقيقي يُدرج باسم مستعار فقط.`));

  for (const mv of hostileMoves(state)) {
    const card = el('div', 'hostile-move' + (mv.available ? '' : ' is-off') + (mv.id === 'ignore' ? ' is-warn' : ''));
    const t = el('div', 'hostile-move-head');
    t.append(el('span', 'hostile-move-name', mv.name));
    if (mv.cost) t.append(money(mv.cost));
    card.append(t);
    card.append(el('p', 'hostile-move-note', mv.note));
    card.append(el('p', 'hostile-move-effect', `الضغط من ${pressure} إلى ${mv.nextPressure}`));
    const btn = el('button', 'hostile-btn', mv.available ? 'نفّذ' : 'غير متاح');
    btn.type = 'button';
    btn.disabled = !mv.available;
    btn.addEventListener('click', () => { if (typeof h.onHostileMove === 'function') h.onHostileMove(mv.id); });
    card.append(btn);
    box.appendChild(card);
  }
  return box;
}
