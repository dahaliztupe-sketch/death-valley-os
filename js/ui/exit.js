// لوحة الخروج: عرض بيع، بوابة اكتتاب بأسبابها، والبقاء مستقلًا.
import { el, fmtMoney } from '../lib/dom.js';
import { exitBoard } from '../engine/exit.js';

function money(n) {
  const span = el('span', 'money', fmtMoney(n));
  span.setAttribute('dir', 'ltr');
  span.style.unicodeBidi = 'isolate';
  return span;
}

export function renderExit(state, h = {}) {
  const box = el('div', 'panel exit');
  box.appendChild(el('h3', '', 'الخروج'));
  const b = exitBoard(state);

  const buy = el('div', 'exit-card');
  buy.append(el('div', 'exit-name', 'بيع الشركة'));
  if (b.offer.available) {
    const row = el('div', 'exit-num');
    row.append(el('span', '', 'السعر'), money(b.offer.price));
    buy.append(row);
    const note = el('p', 'exit-note', `المشتري: ${b.offer.buyer} · خصم الضغط ${b.offer.discountPct}% · حصتك ${b.offer.stakePct}% = `);
    note.appendChild(money(b.offer.payout));
    buy.append(note);
    const btn = el('button', 'exit-btn', 'بِع الشركة');
    btn.type = 'button';
    btn.dataset.confirm = '0';
    btn.addEventListener('click', () => {
      if (btn.dataset.confirm !== '1') { btn.dataset.confirm = '1'; btn.textContent = 'أكّد: البيع نهائي'; btn.classList.add('is-armed'); return; }
      if (typeof h.onExit === 'function') h.onExit('buy');
    });
    buy.append(btn);
  } else {
    buy.append(el('p', 'exit-note', b.offer.reason));
  }
  box.appendChild(buy);

  const ipo = el('div', 'exit-card');
  ipo.append(el('div', 'exit-name', 'الاكتتاب العام'));
  if (b.ipo.ready) {
    const row = el('div', 'exit-num');
    row.append(el('span', '', 'التقييم'), money(b.ipo.price));
    ipo.append(row);
    ipo.append(el('p', 'exit-note', `حصتك ${b.ipo.stakePct}%، ومراقبة كل ربع سنة.`));
    const btn = el('button', 'exit-btn', 'افتح ملف الاكتتاب');
    btn.type = 'button';
    btn.dataset.confirm = '0';
    btn.addEventListener('click', () => {
      if (btn.dataset.confirm !== '1') { btn.dataset.confirm = '1'; btn.textContent = 'أكّد: الطرح نهائي'; btn.classList.add('is-armed'); return; }
      if (typeof h.onExit === 'function') h.onExit('ipo');
    });
    ipo.append(btn);
  } else {
    const ul = el('ul', 'exit-reasons');
    b.ipo.reasons.slice(0, 3).forEach((r) => ul.appendChild(el('li', '', r)));
    ipo.append(ul);
  }
  box.appendChild(ipo);
  box.append(el('p', 'exit-note', b.independent.note));
  return box;
}
