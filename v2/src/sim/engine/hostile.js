// الاستحواذ العدائي: منافس كبير يضغط عليك حتى يبتلعك، والدفاع يكلف.
// كل رقم من صفوف السوق نفسها (initMarket/playerShare) ومن الحالة.
import { initMarket, playerShare } from '../data/market.js';
import { rivalPower } from './power.js';

export const HOSTILE_RULES = {
  minMonth: 8,        // لا استحواذ عدائي في الأشهر الأولى (افتراض تصميم)
  threatAt: 45,       // فوق هذا الرقم يصير تهديدًا معلنًا
  forceAt: 100,
  forcedCashMax: 5000, // البيع المفروض لا يقع إلا على شركة بلا سيولة
  forcedMrrMax: 800,  // ولا على شركة إيرادها الشهري فوق هذا
  cooldown: 4,        // بعد دفاع ناجح لا ضغط جديد أربعة أشهر
};

// قوة المنافس الأخطر في السوق، ودفاعك من أرقامك أنت.
function topRival(state) {
  const m = initMarket(state);
  const rivals = m.competitors.filter((c) => c.alive);
  if (!rivals.length) return null;
  return rivals.slice().sort((a, b) => rivalPower(b) - rivalPower(a))[0];
}

function defenseOf(state) {
  return Math.round(
    (state.pmf || 0) * 0.6
    + Math.min(45, (state.mrr || 0) / 300)
    + Math.min(40, (state.cash || 0) / 2000)
    + (state.reputation || 0) * 1.2,
  );
}

// الضغط الخام من السوق، ثم يُخصم منه ما دفعت ثمنه (hostileDefense).
function pressureOf(state, cash, offset) {
  const top = topRival(state);
  if (!top) return 0;
  const raw = Math.round(rivalPower(top) * 1.1 - defenseOf({ ...state, cash }) * 0.9);
  return Math.max(0, Math.min(100, raw - offset));
}

export function hostileState(state) {
  const top = topRival(state);
  if (!top) return { rival: null, pressure: 0, threat: false, defense: 0 };
  const offset = (state.flags && state.flags.hostileDefense) || 0;
  const defense = defenseOf(state);
  const raw = Math.round(rivalPower(top) * 1.1 - defense * 0.9);
  const pressure = pressureOf(state, state.cash, offset);
  const canStart = (state.month || 1) >= HOSTILE_RULES.minMonth;
  return {
    rival: { id: top.id, name: top.name, share: Math.round(top.share * 1000) / 10, quality: top.quality, power: Math.round(rivalPower(top)) },
    myShare: Math.round(playerShare(state) * 1000) / 10,
    defense,
    raw,
    offset,
    pressure: canStart ? pressure : 0,
    threat: canStart && pressure >= HOSTILE_RULES.threatAt,
  };
}

export const HOSTILE_MOVES = [
  { id: 'fight', name: 'قاتل في السوق', cost: 6000, pressure: -18, note: 'حملة تسويق تكلف سيولة وتخفض ضغطه.' },
  { id: 'ally', name: 'استنجد بمجلسك', cost: 0, pressure: -12, note: 'يحتاج مستثمرًا بمقعد، ويخصم من حصته صبرًا.' },
  { id: 'ignore', name: 'تجاهله', cost: 0, pressure: 10, note: 'لا كلفة الآن، وضغطه يزيد.' },
];

export function hostileMoves(state) {
  const h = hostileState(state);
  return HOSTILE_MOVES.map((mv) => {
    const needsBoard = mv.id === 'ally';
    const hasBoard = (state.rounds || []).some((r) => r.boardSeat);
    const cashOk = (state.cash || 0) >= mv.cost;
    return {
      ...mv,
      available: !needsBoard ? cashOk : hasBoard,
      reason: needsBoard && !hasBoard ? 'لا مستثمر بمقعد في مجلسك' : (!cashOk ? 'السيولة لا تكفي' : ''),
      nextPressure: pressureOf(state, (state.cash || 0) - mv.cost, ((state.flags && state.flags.hostileDefense) || 0) - mv.pressure),
    };
  });
}

// دفاع: يخصم الكلفة ويحرّك الضغط، ويُسجل شهر الحركة ليبقى الأثر ظاهرًا.
export function defendHostile(state, id) {
  const mv = hostileMoves(state).find((m) => m.id === id);
  if (!mv) return { ok: false, reason: 'لا حركة بهذا الاسم' };
  if (!mv.available) return { ok: false, reason: mv.reason || 'غير متاح' };
  const before = hostileState(state).pressure;
  state.cash = (state.cash || 0) - mv.cost;
  state.flags = state.flags || {};
  state.flags.hostileDefense = ((state.flags.hostileDefense || 0) - mv.pressure);
  state.flags.hostileLastMove = { id, month: state.month };
  if (id === 'fight' || id === 'ally') state.flags.hostileCooldownUntil = state.month + HOSTILE_RULES.cooldown;
  const after = hostileState(state).pressure;
  state.flags.hostilePressure = after;
  return { ok: true, move: mv, before, after };
}

// الضغط المخزَّن: الحركة تكتبه، والوضع الحالي يُحسب من السوق. نأخذ الأعلى حتى لا يُلغي
// دفاعٌ سابق ضغطًا حقيقيًا، ولا ينسى المحرك ما دفع اللاعب ثمنه.
export function effectivePressure(state) {
  return hostileState(state).pressure;
}

export function hostileReview(state) {
  if ((state.month || 1) < HOSTILE_RULES.minMonth) return null;
  const p = effectivePressure(state);
  if (p < HOSTILE_RULES.forceAt) return null;
  // لا استحواذ على شركة ما زالت تقف: الضغط الأقصى يشتري الضعيف فقط، لا كل من بلغ الحد
  if ((state.cash || 0) > HOSTILE_RULES.forcedCashMax) return null;
  if ((state.mrr || 0) > HOSTILE_RULES.forcedMrrMax) return null;
  const h = hostileState(state);
  if (!h.rival) return null;
  const price = Math.max(2000, Math.round(((state.mrr || 0) * 9 + (state.cash || 0)) / 100) * 100); // نصف مضاعف السوق: استحواذ عدائي لا ودّي
  state.cash = (state.cash || 0) + price;
  state.flags.acceptedBuyout = true;
  state.flags.hostileSold = { rival: h.rival.name, price, month: state.month };
  return { forced: true, rival: h.rival.name, price, line: `«${h.rival.name}» اشترتك بالضغط لا بالاتفاق: ${price}$. صار قرار الشركة بيد غيرك.` };
}

// شركة لاعب حقيقي تُدرَج اختياريًا: اسم مستعار وأرقام السوق فقط، بلا حساب ولا بريد.
export function insertCompany(state, card) {
  const m = initMarket(state);
  if (!card || !card.name) return { ok: false, reason: 'بطاقة ناقصة' };
  const name = String(card.name).slice(0, 24);
  const share = Math.max(0.005, Math.min(0.4, Number(card.share) || 0.03));
  const quality = Math.max(0, Math.min(10, Number(card.quality) || 5));
  const id = `real-${m.nextId}`;
  m.competitors.push({
    id, name, share, quality, price: 100, tier: share > 0.15 ? 'mid' : 'startup',
    stance: 'neutral', alive: true, real: true, ghost: false, cash: 50000,
  });
  m.nextId += 1;
  return { ok: true, rival: { id, name, share: Math.round(share * 1000) / 10, quality } };
}

export function rivalsByKind(state) {
  const m = initMarket(state);
  const ghosts = m.competitors.filter((c) => c.alive && !c.real).length;
  const real = m.competitors.filter((c) => c.alive && c.real).length;
  return { ghosts, real };
}
