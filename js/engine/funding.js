// التمويل: جولة واحدة في كل مرة، بشرط أن الشركة تستحق جولة.
// الأرقام هنا افتراضات تصميم مسجلة في docs/DECISIONS.md، ما عدا التقييم نفسه
// فهو من computeValuation، والحصة حساب رياضي: raise / (pre + raise).
import { computeValuation } from './state.js';

export const ROUND_RULES = {
  minMonth: 6,      // افتراض تصميمي: لا جولة قبل ستة أشهر من العمل
  minMrr: 3000,     // افتراض تصميمي: إيراد متكرر يدل على عملاء يدفعون
  minPmf: 40,       // افتراض تصميمي: ملاءمة سوق قبل جمع مال
  raiseShare: 0.2,  // الجولة ترفع 20% من التقييم بعد الجولة
  cooldown: 3,      // افتراض تصميمي: ثلاث أشهر بين جولتين
  maxRounds: 2,
  boardSeatPct: 15, // افتراض تصميمي: حصة 15% فأكثر تجلب مقعدًا في المجلس
};

export function roundsOf(state) {
  return Array.isArray(state && state.rounds) ? state.rounds : [];
}

export function fundingEligibility(state) {
  if (!state) return { ok: false, reason: 'لا شركة' };
  const rounds = roundsOf(state);
  if (rounds.length >= ROUND_RULES.maxRounds) return { ok: false, reason: 'أخذت كل الجولات المتاحة' };
  const last = rounds.length ? rounds[rounds.length - 1].month : null;
  if (last !== null && state.month - last < ROUND_RULES.cooldown) {
    return { ok: false, reason: `جولة قبل ${ROUND_RULES.cooldown} أشهر. التالية بعد الشهر ${last + ROUND_RULES.cooldown}` };
  }
  if ((state.month || 1) < ROUND_RULES.minMonth) return { ok: false, reason: `الجولة تبدأ من الشهر ${ROUND_RULES.minMonth}` };
  if ((state.mrr || 0) < ROUND_RULES.minMrr) return { ok: false, reason: 'الإيراد المتكرر أقل من الحد' };
  if ((state.pmf || 0) < ROUND_RULES.minPmf) return { ok: false, reason: 'ملاءمة السوق أقل من الحد' };
  if (computeValuation(state) <= 0) return { ok: false, reason: 'لا تقييم بعد' };
  return { ok: true, reason: '' };
}

// عرض جولة من التقييم الحالي: التقييم قبل الجولة هو ما يحسبه المحرك،
// والحصة = المبلغ المرفوع ÷ (قبل + المرفوع). لا رقم من الذاكرة.
export function offerFor(state) {
  const elig = fundingEligibility(state);
  if (!elig.ok) return null;
  const pre = computeValuation(state);
  const raise = Math.max(1000, Math.round((pre * ROUND_RULES.raiseShare) / 1000) * 1000);
  const pct = Math.round((raise / (pre + raise)) * 1000) / 10;
  const rounds = roundsOf(state);
  return {
    id: `round-${rounds.length + 1}`,
    index: rounds.length + 1,
    name: rounds.length === 0 ? 'جولة بذرة' : 'جولة توسع',
    month: state.month,
    pre,
    raise,
    post: pre + raise,
    pct,
    boardSeat: pct >= ROUND_RULES.boardSeatPct,
  };
}

export function acceptOffer(state, offer) {
  if (!state || !offer) return null;
  state.cash = (state.cash || 0) + offer.raise;
  const rounds = roundsOf(state).slice();
  rounds.push({ id: offer.id, name: offer.name, month: offer.month, pre: offer.pre, raise: offer.raise, pct: offer.pct, boardSeat: !!offer.boardSeat });
  state.rounds = rounds;
  return rounds[rounds.length - 1];
}

// جدول الحصص: المؤسس هو الباقي، فلا يصير المجموع 101% بالتقريب.
export function capTableOf(state) {
  const rounds = roundsOf(state);
  const invested = rounds.reduce((s, r) => s + (Number(r.pct) || 0), 0);
  const founder = Math.max(0, Math.round((100 - invested) * 10) / 10);
  const rows = [{ name: 'المؤسس', pct: founder, kind: 'founder' }];
  for (const r of rounds) rows.push({ name: r.name, pct: Math.round((Number(r.pct) || 0) * 10) / 10, kind: 'investor', month: r.month, raise: r.raise });
  return rows;
}
