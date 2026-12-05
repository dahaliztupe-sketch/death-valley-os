// سوق الإعلانات المشترك: كل من يعلن يرفع كلفة الإعلان على الجميع.
// المؤشر من مستند السوق (عدد المعلنين وإنفاقهم)، وبلا سوق مشترك يبقى 1 = الكلفة الأساسية.
import { CAMPAIGN } from './power.js';

export const AD_MARKET = {
  collection: 'admarket',
  // عند عشر حملات كاملة في الشهر يتضاعف السعر، والسقف ضعفان ونصف. كل رقم مختبر في test/admarket.test.js
  fullCrowd: 10,
  maxIndex: 2.5,
  step: 50, // تقريب الكلفة لأقرب 50$ كي لا تظهر كسور غريبة
};

// مؤشر السوق: 1 + (عدد الحملات المكافئة ÷ fullCrowd)، بحد أقصى maxIndex.
export function adIndex(market) {
  if (!market || typeof market !== 'object') return 1;
  const campaigns = Number(market.campaigns);
  if (!Number.isFinite(campaigns) || campaigns <= 0) return 1;
  return Math.min(AD_MARKET.maxIndex, 1 + campaigns / AD_MARKET.fullCrowd);
}

// كلفة الحملة الآن: كلفة المحرك × مؤشر السوق، مقرّبة.
export function campaignCost(state, market) {
  const idx = adIndex(market);
  const raw = CAMPAIGN.cost * idx;
  return Math.round(raw / AD_MARKET.step) * AD_MARKET.step;
}

// ما يكتبه اللاعب إلى السوق المشترك: الشهر والحملات المكافئة التي دفعها. لا اسم ولا معرّف.
export function spendPayload(state) {
  const c = state && state.campaign;
  const month = Number(state && state.month) || 0;
  const campaigns = c && c.cost ? Math.round((Number(c.cost) / CAMPAIGN.cost) * 100) / 100 : 0;
  return { month, campaigns: Math.max(0, campaigns) };
}

// مؤشر محلي للعرض حين لا يوجد سوق مشترك: 1، والكلفة الأساسية.
export function localIndex() { return 1; }
