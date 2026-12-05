// مجلس الإدارة: من يجلس فيه، ماذا يظن، ومتى يُقيل المؤسس.
// كل رقم من المحرك: المدرج من computeRunway، تغطية الإيراد من computeBurn،
// الصحة والسمعة من الحالة، والتقييم من computeValuation.
import { computeRunway, computeBurn, computeValuation } from './state.js';
import { roundsOf } from './funding.js';

export const BOARD_RULES = {
  quarterMonths: 3,      // المجلس يجتمع كل ثلاثة أشهر (افتراض تصميم)
  fireBelow: 30,         // ثقة أقل من هذا عند الاجتماع = إقالة (افتراض تصميم)
  runwayFull: 6,         // مدرج ستة أشهر يعطي كامل وزن المدرج
  weights: { runway: 40, cover: 30, health: 20, reputation: 10 },
};

export const MOTIONS = [
  { id: 'sell', name: 'بيع الشركة', effect: 'يخرج المؤسس والفريق بحصة من الثمن، وتنتهي الرحلة باستحواذ.' },
  { id: 'cut', name: 'خفض الحرق', effect: 'تخفيض المصروف مقابل جرح في ولاء الفريق.' },
  { id: 'grow', name: 'زيادة الإنفاق على النمو', effect: 'حرق أعلى مقابل دفع المنتج للأمام.' },
];

export function boardSeats(state) {
  const seats = [{ name: 'المؤسس', kind: 'founder' }];
  for (const r of roundsOf(state)) {
    if (r.boardSeat) seats.push({ name: `مستثمر ${r.name}`, kind: 'investor', month: r.month, pct: r.pct });
  }
  return seats;
}

export function hasBoard(state) {
  return boardSeats(state).some((s) => s.kind === 'investor');
}

export function boardTrust(state) {
  const w = BOARD_RULES.weights;
  const runway = computeRunway(state);
  const burn = computeBurn(state) || 1;
  const cover = Math.min(1, (state.mrr || 0) / burn);
  const runwayPart = runway === Infinity ? 1 : Math.min(1, (runway || 0) / BOARD_RULES.runwayFull);
  const trust = Math.round(
    runwayPart * w.runway
    + cover * w.cover
    + Math.max(0, Math.min(1, (state.health || 0) / 100)) * w.health
    + Math.max(0, Math.min(1, (state.reputation || 0) / 50)) * w.reputation,
  );
  return Math.max(0, Math.min(100, trust));
}

// تصويت: المؤسس له صوت، ولكل مستثمر بمقعد صوت. التعادل يميل للمؤسس.
export function boardVote(state, motionId) {
  const motion = MOTIONS.find((m) => m.id === motionId);
  if (!motion) return null;
  const valuation = computeValuation(state);
  const runway = computeRunway(state);
  const votes = [];
  // المؤسس يصوّت مع اقتراحه دائمًا: هو من يضعه على الطاولة.
  votes.push({ name: 'المؤسس', yes: true, why: 'اقتراحه هو' });
  for (const r of roundsOf(state)) {
    if (!r.boardSeat) continue;
    let yes = false; let why = '';
    if (motionId === 'sell') {
      const multiple = r.raise ? valuation / r.raise : 0;
      yes = multiple >= 3;
      why = yes ? `التقييم ${valuation} يضاعف ما دفع ${multiple.toFixed(1)}×` : 'العائد ما زال أقل من ثلاثة أضعاف ما دفع';
    } else if (motionId === 'grow') {
      yes = runway === Infinity || runway >= 3;
      why = yes ? 'المدرج يحتمل حرقًا أعلى' : 'المدرج لا يحتمل حرقًا أعلى';
    } else {
      yes = runway !== Infinity && runway < 3;
      why = yes ? 'الشركة تحتاج خفضًا الآن' : 'لا داعي للخفض والمدرج آمن';
    }
    votes.push({ name: `مستثمر ${r.name}`, yes, why });
  }
  const yes = votes.filter((v) => v.yes).length;
  const no = votes.length - yes;
  // الأغلبية الصارمة: التعادل ليس قرارًا. لا بيع ولا خفض بلا أغلبية.
  return { motion, votes, yes, no, passed: yes > no };
}

// قرار نُفِّذ: أثره هنا وحده، ومسجل كافتراض تصميم في DECISIONS.
export function applyMotion(state, motionId) {
  // حارس: حرق غير رقمي (موظف بلا راتب في حفظ قديم) لا يجب أن يحوّل السيولة إلى NaN
  const burn = Math.max(0, Number(computeBurn(state)) || 0);
  if (motionId === 'sell') {
    state.flags.acceptedBuyout = true;
    return { kind: 'sell', sold: true, cashDelta: 0, pmfDelta: 0, loyaltyDelta: 0 };
  }
  if (motionId === 'cut') {
    const gain = Math.round(burn * 0.3);
    state.cash = (state.cash || 0) + gain;
    for (const e of state.employees || []) e.loyalty = Math.max(0, (e.loyalty || 50) - 5);
    return { kind: 'cut', sold: false, cashDelta: gain, pmfDelta: 0, loyaltyDelta: -5 };
  }
  if (motionId === 'grow') {
    const spend = Math.round(burn * 0.5);
    state.cash = (state.cash || 0) - spend;
    state.pmf = Math.min(100, (state.pmf || 0) + 3);
    return { kind: 'grow', sold: false, cashDelta: -spend, pmfDelta: 3, loyaltyDelta: 0 };
  }
  return null;
}

// اجتماع الربع: إن كانت الثقة تحت الحد، يُقال المؤسس. تُنادى من endMonth قبل فحص النهايات.
export function boardReview(state) {
  if (!hasBoard(state)) return null;
  if ((state.month || 1) % BOARD_RULES.quarterMonths !== 0) return null;
  const trust = boardTrust(state);
  state.flags.lastBoardTrust = trust;
  if (trust < BOARD_RULES.fireBelow) {
    state.flags.boardFired = true;
    return { fired: true, trust, line: `اجتمع المجلس. الثقة ${trust} من 100، تحت الحد ${BOARD_RULES.fireBelow}. صوّت المجلس على إقالتك.` };
  }
  return { fired: false, trust, line: `اجتمع المجلس: ثقته بك ${trust} من 100.` };
}
