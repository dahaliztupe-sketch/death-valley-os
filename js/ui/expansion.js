// لوحة التوسع: كل سوق بكلفته ورفعه وشرطه، ولا زر يعمل قبل تحقق الشرط.
import { el, fmtMoney } from '../lib/dom.js';
import { marketOptions } from '../engine/expansion.js';

function money(n) {
  const span = el('span', 'money', fmtMoney(n));
  span.setAttribute('dir', 'ltr');
  span.style.unicodeBidi = 'isolate';
  return span;
}

export function renderExpansion(state, h = {}) {
  const box = el('div', 'panel expand');
  box.appendChild(el('h3', '', 'التوسع العالمي'));
  box.appendChild(el('p', 'expand-note', 'كل سوق يُفتح مرة واحدة: كلفة تُخصم الآن، وإيرادك يزيد بنسبة من إيرادك الحالي لا برقم ثابت.'));
  const opts = marketOptions(state);
  for (const m of opts) {
    const card = el('div', 'expand-market' + (m.available ? '' : ' is-off') + (m.used ? ' is-open' : ''));
    const head = el('div', 'expand-head');
    head.append(el('span', 'expand-name', m.name));
    head.append(el('span', 'expand-city', m.city));
    card.append(head);
    card.append(el('p', 'expand-line', m.note));
    const nums = el('div', 'expand-nums');
    nums.append(money(m.cost));
    const lift = money(m.expectedLift);
    const liftChip = el('span', 'expand-delta is-pos', '+');
    liftChip.append(lift, document.createTextNode(' إيراد'));
    nums.append(liftChip);
    nums.append(el('span', 'expand-risk', `مخاطرة ${m.risk}/3`));
    card.append(nums);
    card.append(el('p', 'expand-gate', m.used ? `مفتوح من الشهر ${(m.month || '')}` : (m.reason || 'متاح الآن')));
    const btn = el('button', 'expand-btn', m.used ? 'مفتوح' : (m.available ? 'افتح السوق' : 'غير متاح'));
    btn.type = 'button';
    btn.disabled = !m.available;
    btn.addEventListener('click', () => { if (typeof h.onOpenMarket === 'function') h.onOpenMarket(m.id); });
    card.append(btn);
    box.appendChild(card);
  }
  return box;
}
