// خريطة التوسع العالمي: أسواق تُفتح بالمال وبشرط إيراد، وكل سوق يرفع الإيراد بنسبة
// من إيرادك الحالي لا برقم مطلق. الكلفة والنسب افتراض تصميم في docs/DECISIONS.md.
export const MARKETS = [
  { id: 'gulf', name: 'الخليج', city: 'دبي', lon: 55.3, lat: 25.2, cost: 12000, lift: 0.18, risk: 1, gateMrr: 3000, note: 'سوق قريب: عملاء يدفعون بسرعة، ومنافسة أقل.' },
  { id: 'northafrica', name: 'شمال أفريقيا', city: 'القاهرة', lon: 31.2, lat: 30.0, cost: 8000, lift: 0.12, risk: 2, gateMrr: 1500, note: 'سوقك الأول: كلفة أقل، وهامش أضيق.' },
  { id: 'europe', name: 'أوروبا', city: 'برلين', lon: 13.4, lat: 52.5, cost: 30000, lift: 0.28, risk: 3, gateMrr: 9000, note: 'أسعار أعلى، وامتثال وحماية بيانات تكلف.' },
  { id: 'seasia', name: 'جنوب شرق آسيا', city: 'سنغافورة', lon: 103.8, lat: 1.35, cost: 22000, lift: 0.22, risk: 3, gateMrr: 6000, note: 'نمو سريع، ومنافسون محليون رخيصون.' },
];

export function marketsOf(state) {
  const list = state && Array.isArray(state.markets) ? state.markets : [];
  return list;
}

export function marketOptions(state) {
  const opened = marketsOf(state).map((m) => m.id);
  return MARKETS.map((m) => {
    const used = opened.includes(m.id);
    const cashOk = (state.cash || 0) >= m.cost;
    const mrrOk = (state.mrr || 0) >= m.gateMrr;
    return {
      ...m,
      used,
      cashOk,
      mrrOk,
      available: !used && cashOk && mrrOk,
      reason: used ? 'مفتوح بالفعل' : !mrrOk ? `يحتاج إيرادًا ${m.gateMrr} على الأقل` : !cashOk ? 'السيولة لا تكفي' : '',
      expectedLift: Math.round((state.mrr || 0) * m.lift),
    };
  });
}

// فتح سوق: كلفة تُخصم مرة، والإيراد يزيد بنسبة من الإيراد الحالي.
export function openMarket(state, id) {
  const opt = marketOptions(state).find((m) => m.id === id);
  if (!opt) return { ok: false, reason: 'لا سوق بهذا الاسم' };
  if (!opt.available) return { ok: false, reason: opt.reason || 'غير متاح' };
  const before = state.mrr || 0;
  state.cash = (state.cash || 0) - opt.cost;
  state.mrr = Math.round(before * (1 + opt.lift));
  state.markets = marketsOf(state).concat({ id: opt.id, name: opt.name, month: state.month, cost: opt.cost, lift: opt.lift });
  return { ok: true, market: opt, mrrBefore: before, mrrAfter: state.mrr, gained: state.mrr - before };
}
