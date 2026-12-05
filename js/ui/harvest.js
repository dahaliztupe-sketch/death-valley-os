// شاشة الحصاد: ثلاثة مسارات للنصر من 100 وأربعة ترتيبات أمام المنافسين.

import { el, fmtMoney, clamp } from '../lib/dom.js';
import { goalScores, goalsDelta } from '../engine/goals.js';

const num = (v) => (Number.isFinite(v) ? v : 0);
const pct = (v) => Math.round(clamp(num(v), 0, 100));

// المخرج: التقييم مقابل 8 ملايين (عتبة الاستحواذ في الفصول).
// الأثر: ملاءمة المنتج والسمعة والميزات. الاستقلال: المدرج المالي والإيراد.
export const harvestScores = goalScores;

function rankAmong(mine, others) {
  const r = 1 + others.filter((o) => num(o) > mine).length;
  return clamp(r, 1, 1 + others.length);
}

// تقدير إيراد المنافس من حقوله الموجودة (بلا تغيير في المحرّك): pmf × سيولة ÷ 9000.
export function rivalRevenue(r) {
  return Math.round((num(r.pmf) * num(r.cash)) / 9000);
}

// أربعة ترتيبات من حقول المنافس الموجودة فعلًا: cash وpmf وsteals (لا إيراد ولا تقييم ولا سمعة للمنافس).
export function rankings(state) {
  const rivals = state.rivals || [];
  const myCash = num(state.cash), myPmf = num(state.pmf);
  const power = (cash, pmf) => num(pmf) * 0.6 + clamp(num(cash) / 2000, 0, 100) * 0.4;
  const myPower = power(myCash, myPmf);
  const rows = [
    { label: 'السيولة', myValue: myCash, myRank: rankAmong(myCash, rivals.map((r) => r.cash)) },
    { label: 'ملاءمة المنتج', myValue: myPmf, myRank: rankAmong(myPmf, rivals.map((r) => r.pmf)) },
    { label: 'القوة العامة', myValue: Math.round(myPower), myRank: rankAmong(myPower, rivals.map((r) => power(r.cash, r.pmf))) },
    // الإيراد: المنافس لا يحمل mrr في المحرّك، فالتقدير مشتق من pmf والسيولة بمعامل ثابت.
    { label: 'الإيراد المقدّر', myValue: num(state.mrr), myRank: rankAmong(num(state.mrr), rivals.map((r) => rivalRevenue(r))) },
  ];
  return rows;
}

function scoreRow(label, v) {
  const row = el('div', 'stat-row');
  row.appendChild(el('span', '', label));
  const bar = el('div', 'stat-bar');
  const fill = el('div', 'stat-fill');
  fill.style.width = `${v}%`;
  bar.appendChild(fill);
  row.appendChild(bar);
  row.appendChild(el('b', '', `${v}/100`));
  return row;
}

function verdict(state, s) {
  const best = Object.entries(s).sort((a, b) => b[1] - a[1])[0];
  const names = { exit: 'المخرج', impact: 'الأثر', independence: 'الاستقلال' };
  return `الحكم النهائي: أقوى مساراتك هو «${names[best[0]]}» بـ ${best[1]}/100.`;
}

export function renderHarvest(state, handlers = {}) {
  const root = el('div', 'panel harvest');
  root.setAttribute('dir', 'rtl');
  root.appendChild(el('h2', 'section-title', `الحصاد — الشهر ${Math.max(1, Math.round(num(state.month)))}`));

  const s = harvestScores(state);
  root.appendChild(el('h3', '', 'مسارات النصر'));
  root.appendChild(scoreRow('المخرج', s.exit));
  root.appendChild(scoreRow('الأثر', s.impact));
  root.appendChild(scoreRow('الاستقلال', s.independence));
  // اللقطة المحفوظة تعطي معنى للمقارنة: كم تحرّك كل مسار منذ الشهر الماضي
  const d = goalsDelta(state);
  if (d) {
    const sign = (n) => (n > 0 ? `+${n}` : String(n));
    root.appendChild(el('p', 'harvest-delta',
      `منذ الشهر الماضي: المخرج ${sign(d.exit)} · الأثر ${sign(d.impact)} · الاستقلال ${sign(d.independence)}`));
  }

  const total = 1 + (state.rivals || []).length;
  root.appendChild(el('h3', '', 'الترتيب أمام المنافسين'));
  for (const r of rankings(state)) {
    const row = el('div', 'stat-row');
    row.appendChild(el('span', '', r.label));
    const isMoney = r.label === 'السيولة' || r.label === 'الإيراد المقدّر';
    row.appendChild(el('b', '', `${isMoney ? fmtMoney(r.myValue) : Math.round(r.myValue)} — المركز ${r.myRank} من ${total}`));
    root.appendChild(row);
  }

  if (state.gameOver) root.appendChild(el('p', 'harvest-verdict', verdict(state, s)));

  // زر الإغلاق يخصّ فتح اللوحة كنافذة؛ داخل تبويب لا معنى له فلا يُرسم.
  if (handlers.onClose) {
    const close = el('button', 'btn', 'إغلاق');
    close.addEventListener('click', () => { handlers.onClose(); });
    root.appendChild(close);
  }
  return root;
}
