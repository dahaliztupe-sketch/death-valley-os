// لوحة المتصدرين: ترتيب وتنسيق صفوف من مستندات Firestore، بلا شبكة هنا (الشبكة في cloud.js).
// كل صف: اسم مستعار، شهر، تقييم، نهاية. لا بريد ولا معرّف جهاز.
import { ENDING_TEXT } from '../data/endings.js';

export const LEADER_LIMIT = 20;

const clean = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 20);

export function endingTitle(key) {
  const e = ENDING_TEXT[key];
  return e ? e.title : 'نهاية غير معروفة';
}

// null = فشل الجلب (شاشة خطأ)، [] = لوحة فاضية فعلًا. الفرق مقصود: لا نقول «لا أحد» حين ينقطع الاتصال.
export function leaderboardState(res) {
  if (res === null || res === undefined) return 'error';
  if (!Array.isArray(res)) return 'error';
  return res.length ? 'ready' : 'empty';
}

export function leaderboardRows(scores, limit = LEADER_LIMIT) {
  if (!Array.isArray(scores)) return [];
  return scores
    .filter((s) => s && typeof s === 'object')
    .map((s) => ({
      alias: clean(s.name) || 'مجهول',
      months: Math.max(0, Math.min(60, Math.floor(Number(s.months) || 0))),
      valuation: Math.max(0, Math.floor(Number(s.valuation) || 0)),
      ending: endingTitle(s.ending),
      endingKey: String(s.ending || ''),
      seed: clean(s.seed).slice(0, 16),
      fp: String(s.fp || ''),
    }))
    .sort((a, b) => b.valuation - a.valuation || b.months - a.months)
    .slice(0, Math.max(1, Math.min(LEADER_LIMIT, limit)))
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

// نهاية الجولة تُرسل مرة واحدة لكل تشغيل: مفتاح من البذرة والشهر والنهاية.
export function submitKey(state, ending) {
  return `${state.seedCode || ''}|${state.month || 0}|${ending || ''}`;
}
