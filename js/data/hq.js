// مقر القيادة: مستوى المقر يُشترى بالمال (والمستوى)، ويرفع مرحلة المشهد حتى قبل أن تبلغ قيمة الشركة عتبته. له إيجار أعلى وفوائد شهرية.
import { ensureProg, levelOf } from './skills.js';
export const HQS = [
  { id: 'garage', name: 'المرآب', stage: 'garage', price: 0, minLevel: 1, fx: {}, desc: 'بدايتك. رخيص، لكن بلا أي راحة.' },
  { id: 'cowork', name: 'مساحة عمل مشتركة', stage: 'cowork', price: 5000, minLevel: 3, fx: { mental: 1, morale: 0.5 }, desc: 'إيجار أعلى ومعيشة أغلى، مقابل هدوء أكبر وفريق أسعد.' },
  { id: 'office', name: 'مكتب خاص', stage: 'office', price: 18000, minLevel: 5, fx: { mental: 1, morale: 1 }, desc: 'طابق بمكاتب للفريق وغرفة اجتماعات. إيجار أعلى بوضوح.' },
  { id: 'tower', name: 'برج المقر الرئيسي', stage: 'tower', price: 60000, minLevel: 7, fx: { mental: 1, morale: 1, reputation: 1 }, desc: 'سمعة وولاء، لكن إيجاره يلتهم الشركات الصغيرة. لا تشتريه قبل أوانه.' },
];
export const hqIndex = (state) => Math.max(0, HQS.findIndex(h => h.id === (ensureProg(state).hq || 'garage')));
export function canBuyHq(state, id) {
  const i = HQS.findIndex(h => h.id === id); const cur = hqIndex(state);
  if (i <= cur) return { ok: false, why: i === cur ? 'مقرك الحالي' : 'تجاوزته' };
  const h = HQS[i];
  if (levelOf(ensureProg(state).xp) < h.minLevel) return { ok: false, why: `تحتاج مستوى ${h.minLevel}` };
  if (state.cash < h.price) return { ok: false, why: 'السيولة لا تكفي' };
  return { ok: true, price: h.price };
}
export function buyHq(state, id) {
  const c = canBuyHq(state, id); if (!c.ok) return c;
  state.cash -= c.price; ensureProg(state).hq = id; state.stage = HQS.find(h => h.id === id).stage;
  return c;
}
const ORDER = ['garage', 'cowork', 'office', 'tower'];
export function applyHqStage(state, stage) {
  const hq = HQS[hqIndex(state)].stage;
  return ORDER.indexOf(hq) > ORDER.indexOf(stage) ? hq : stage;
}
export function hqMonthlyFx(state) { return HQS[hqIndex(state)].fx; }
