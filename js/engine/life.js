// الحياة الشخصية وقرارات اليأس: ثلاثة أبواب تُفتح عندما تضيق الشركة.
// كل أثر هنا افتراض تصميم مسجل في docs/DECISIONS.md، والبوابات من أرقام المحرك
// (الحرق والسيولة والصحة والذهن)، ولا قرار بلا ثمن.
import { computeBurn } from './state.js';

// حالة قديمة بلا flags لا يجب أن تُسقط اللوحة: الحرق غير المقروء يُعامل كأنه لا حد.
function safeBurn(state) {
  try { const b = Number(computeBurn(state)); return Number.isFinite(b) && b > 0 ? b : 1; } catch (e) { return 1; }
}

export const LIFE_MOVES = [
  {
    id: 'mortgage',
    name: 'ارهن المنزل',
    line: 'سيولة تدخل الآن مقابل عبء على جسدك وذهنك لا يظهر في أي جدول.',
    cash: 25000, health: -8, mental: -6, pmf: 0,
    gate: (state) => (state.cash || 0) < safeBurn(state) * 2,
    gateText: 'يُفتح عندما تقل السيولة عن حرق شهرين',
  },
  {
    id: 'holiday',
    name: 'اعمل في العطلة',
    line: 'تقدّم في المنتج مقابل أسبوع من عمرك لا يعود.',
    cash: 0, health: -8, mental: -10, pmf: 2,
    gate: () => true,
    gateText: 'متاح دائمًا',
  },
  {
    id: 'rest',
    name: 'خذ إجازة أسبوعًا',
    line: 'جسدك وذهنك يعودان، ومهامك تتجمد شهرًا، والفريق يلاحظ غيابك.',
    cash: 0, health: 10, mental: 12, pmf: 0, rest: true,
    gate: (state) => (state.health || 0) < 70 || (state.mental || 0) < 70,
    gateText: 'يُفتح عندما تقل صحتك أو صفاء ذهنك عن 70',
  },
];

export function lifeUsed(state) {
  const used = state && state.flags && state.flags.lifeUsed;
  return used && typeof used === 'object' ? used : {};
}

export function lifeOptions(state) {
  const used = lifeUsed(state);
  return LIFE_MOVES.map((m) => ({
    ...m,
    usedMonth: used[m.id] || null,
    available: !used[m.id] && !!m.gate(state),
  }));
}

// قرار واحد لكل باب في التشغيل كله: لا رهن متكرر ولا إجازات بلا نهاية.
export function takeLifeMove(state, id) {
  const move = LIFE_MOVES.find((m) => m.id === id);
  if (!move) return { ok: false, reason: 'لا قرار بهذا الاسم' };
  const used = lifeUsed(state);
  if (used[id]) return { ok: false, reason: 'أخذت هذا القرار قبل' };
  if (!move.gate(state)) return { ok: false, reason: move.gateText };

  state.cash = (state.cash || 0) + (move.cash || 0);
  state.health = Math.max(0, Math.min(100, (state.health || 0) + (move.health || 0)));
  state.mental = Math.max(0, Math.min(100, (state.mental || 0) + (move.mental || 0)));
  if (move.pmf) state.pmf = Math.max(0, Math.min(100, (state.pmf || 0) + move.pmf));
  if (move.rest) state.flags.resting = 1;
  state.flags.lifeUsed = { ...used, [id]: state.month };
  return { ok: true, move };
}
