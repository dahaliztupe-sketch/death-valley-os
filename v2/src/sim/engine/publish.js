// نشر النتيجة: لا رفع إلا بموافقة صريحة. الدالة الوحيدة التي تكلّم السحابة، وتشرح ما سيُرفع أولًا.
import { scoreEntry, runFingerprint } from './cloud.js';

export const PUBLISH_FIELDS = 'اسم مستعار، التقييم، عدد الشهور، نوع النهاية. لا بريد ولا معرّف جهاز.';

export function publishPlan(state, ending, alias) {
  const name = String(alias == null ? '' : alias).trim().slice(0, 20);
  if (!name) return { ok: false, reason: 'alias-required' };
  return {
    ok: true,
    alias: name,
    disclosure: PUBLISH_FIELDS,
    preview: { alias: name, valuation: Math.max(0, Math.floor(state.highestValuation || 0)), months: Math.max(0, Math.min(60, Math.floor(state.month || 0))), ending: String(ending || '') },
  };
}

// consent لازم يكون true صراحةً (نقرة زر). أي شيء آخر = لا طلب شبكة.
export async function publishScore({ cloud, state, ending, alias, consent, fingerprint }) {
  const plan = publishPlan(state, ending, alias);
  if (!plan.ok) return { ok: false, reason: plan.reason, sent: false };
  if (consent !== true) return { ok: false, reason: 'no-consent', sent: false, plan };
  const fp = fingerprint || await runFingerprint(state);
  const r = await cloud.submitScore(scoreEntry(state, ending, plan.alias, fp));
  return { ...r, sent: true, plan, fingerprint: fp };
}
