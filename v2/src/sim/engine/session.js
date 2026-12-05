// V2 طور 4: جلسات قصيرة متعددة. كل فتح للّعبة جلسة: نحفظ نقطة بدايتها ونلخص ما تغيّر منذ الجلسة السابقة.
// الحالة المحلية فقط (state.session)، بلا أي إرسال. حتمي بلا rng.
import { journeyPosition } from '../data/journey.js';

const fmt = (n) => '$' + Math.round(n).toLocaleString('en-US');

// تُستدعى عند فتح لعبة محفوظة. تعيد { lines, first } وتحدّث state.session.
export function beginSession(state, nowMs) {
  const prev = state.session && typeof state.session === 'object' ? state.session : null;
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  const lines = [];
  if (prev && Number.isFinite(prev.endMonth)) {
    const months = state.month - prev.startMonth;
    const dCash = state.cash - prev.startCash;
    const dMrr = state.mrr - prev.startMrr;
    if (months > 0) {
      lines.push(`آخر جلسة: ${months} ${months === 1 ? 'شهر' : 'أشهر'}. السيولة ${dCash >= 0 ? '+' : '-'}${fmt(Math.abs(dCash))}، والإيراد الشهري ${dMrr >= 0 ? '+' : '-'}${fmt(Math.abs(dMrr))}.`);
    }
  }
  const pos = journeyPosition(state);
  if (pos.current) lines.push(`مرحلتك: «${pos.current.name}». البوابة التالية: ${pos.current.need}.`);
  else lines.push('أنجزت كل مراحل الرحلة. ما بقي هو ما ستفعله بما بنيته.');
  if (state.pendingCrisis) lines.push('أزمة تنتظر ردك قبل أي قرار جديد.');
  const n = (prev && Number.isFinite(prev.n) ? prev.n : 0) + 1;
  state.session = { n, startMonth: state.month, startCash: Math.round(state.cash), startMrr: Math.round(state.mrr), endMonth: state.month, at: now };
  return { lines, first: n === 1, n };
}

// تُستدعى بعد كل شهر محسوم لتحديث نهاية الجلسة.
export function touchSession(state, nowMs) {
  if (!state.session || typeof state.session !== 'object') return;
  state.session.endMonth = state.month;
  if (Number.isFinite(nowMs)) state.session.at = nowMs;
}

// نقطة توقف طبيعية كل ربع (3 أشهر مكتملة): تعيد سطرًا أو null.
export function checkpointLine(state) {
  const done = state.month - 1; // الشهر زاد بعد الحسم
  if (done > 0 && done % 3 === 0) return `نقطة توقف: أكملت ${done} شهرًا. الحفظ تم. يمكنك الإغلاق والعودة لاحقًا، والوادي سينتظر.`;
  return null;
}
