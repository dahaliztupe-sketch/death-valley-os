// الخروج: بيع الشركة لمنافس، أو طرحها للاكتتاب، أو البقاء مستقلًا.
// كل رقم من المحرك نفسه: computeValuation، capTable، ضغط الاستحواذ.
import { computeValuation } from './state.js';
import { capTable } from '../data/funding.js';
import { hostileState } from './hostile.js';

export const EXIT_RULES = {
  minMonth: 18,          // لا خروج في السنة الأولى ونصف: الشركة لم تتضح بعد
  minMrr: 2000,          // ولا بيع بلا إيراد يتجدد يُقاس عليه
  ipoMinMonth: 30,       // الاكتتاب يحتاج تاريخًا، لا شهرًا جيدًا
  ipoMinMrr: 30000,      // وحد أدنى من الإيراد الشهري
  ipoMinReputation: 20,  // وسمعة تجعل البنك يرد على الهاتف
  pressureDiscount: 400, // كل نقطة ضغط استحواذ تخصم 0.25% من سعر البيع
  ipoMultipleBonus: 1.35,// الاكتتاب يقيّم أعلى من البيع الخاص، مقابل المراقبة
};

function valuationOf(state) {
  return computeValuation(state);
}

// عرض البيع: سعر السوق ناقص خصم الضغط. المشتري هو أقوى منافس حيّ.
export function acquisitionOffer(state) {
  const month = state.month || 1;
  if (month < EXIT_RULES.minMonth) return { available: false, reason: `البيع يبدأ من الشهر ${EXIT_RULES.minMonth}` };
  if ((state.mrr || 0) < EXIT_RULES.minMrr) return { available: false, reason: `إيرادك أقل من ${EXIT_RULES.minMrr}$ شهريًا` };
  const h = hostileState(state);
  if (!h.rival) return { available: false, reason: 'لا مشترٍ في السوق' };
  const valuation = valuationOf(state);
  const discount = Math.min(0.35, ((h.pressure || 0) / EXIT_RULES.pressureDiscount) / 100);
  const price = Math.round(valuation * (1 - discount));
  const stake = capTable(state).founder;
  const payout = Math.round((price * stake) / 100);
  return {
    available: true,
    buyer: h.rival.name,
    valuation,
    discountPct: Math.round(discount * 1000) / 10,
    price,
    stakePct: Math.round(stake),
    payout,
    reason: '',
  };
}

// الاكتتاب: بواباته من أرقام الحالة، وكل سبب رفض مكتوب.
export function ipoGate(state) {
  const reasons = [];
  const month = state.month || 1;
  if (month < EXIT_RULES.ipoMinMonth) reasons.push(`الاكتتاب من الشهر ${EXIT_RULES.ipoMinMonth}`);
  if ((state.mrr || 0) < EXIT_RULES.ipoMinMrr) reasons.push(`إيراد أقل من ${EXIT_RULES.ipoMinMrr}$ شهريًا`);
  if ((state.reputation || 0) < EXIT_RULES.ipoMinReputation) reasons.push(`سمعة أقل من ${EXIT_RULES.ipoMinReputation}`);
  if (state.flags && state.flags.boardFired) reasons.push('مجلسك أقالك');
  const valuation = valuationOf(state);
  const price = Math.round(valuation * EXIT_RULES.ipoMultipleBonus);
  const stake = capTable(state).founder;
  return {
    ready: reasons.length === 0,
    reasons,
    valuation,
    price,
    stakePct: Math.round(stake),
    payout: Math.round((price * stake) / 100),
  };
}

// البيع: يسجل الصفقة ويقفل الجولة بنهاية الاستحواذ.
export function takeAcquisition(state) {
  const offer = acquisitionOffer(state);
  if (!offer.available) return { ok: false, reason: offer.reason };
  state.flags = state.flags || {};
  state.flags.acceptedBuyout = true;
  state.flags.exitRecord = { kind: 'acquisition', buyer: offer.buyer, price: offer.price, payout: offer.payout, month: state.month };
  return { ok: true, offer };
}

// الاكتتاب: يفتح الملف، والنهاية تُحسم في فحص النهايات.
export function fileIpo(state) {
  const gate = ipoGate(state);
  if (!gate.ready) return { ok: false, reason: gate.reasons[0], gate };
  state.flags = state.flags || {};
  state.flags.ipoFiled = true;
  state.flags.exitRecord = { kind: 'ipo', price: gate.price, payout: gate.payout, month: state.month };
  state.reputation = (state.reputation || 0) + 3; // سوق عام = عين عليه
  return { ok: true, gate };
}

// لوحة الخروج: عرض البيع، بوابة الاكتتاب، وسبب كل رفض.
export function exitBoard(state) {
  return {
    month: state.month || 1,
    offer: acquisitionOffer(state),
    ipo: ipoGate(state),
    independent: { available: true, note: 'البقاء مستقلًا خيار دائم: لا صفقة، ولا مراقبة، ولا مال كبير.' },
  };
}
