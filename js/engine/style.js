// نمذجة أسلوب اللاعب على الجهاز (بند ML رقم 2 من docs/ML-ROADMAP.md).
// المصدر الوحيد هو سجل النبرات state.stats.tones الذي يُملأ حتميًا مع كل قرار وأزمة
// (js/engine/sim.js وjs/data/events.js). لا شبكة عصبية ولا خدمة خارجية ولا شيء يغادر المتصفح.
// حتمي: نفس الحالة تعطي نفس الترجيح، فلا يكسر البذور المشتركة ولا إعادة اللعب.
// الحدود: الترجيح يغيّر «أي» الأزمات تظهر لا قواعدها، وبمعامل صغير، فالحظ يبقى جزءًا من المهارة.
import { CRISIS_CHOICE_TONES } from '../data/reactions.js';
import { setStyleDirector } from '../data/events.js';

// يحتاج الوادي عينة قبل أن «يقرأ» اللاعب: أربع نبرات مسجلة على الأقل
export const STYLE_MIN_SAMPLE = 4;

export function styleProfile(state) {
  const t = (state.stats && state.stats.tones) || {};
  const entries = Object.entries(t).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, n]) => s + n, 0);
  if (total < STYLE_MIN_SAMPLE) return null;
  const [dom, domN] = entries[0];
  return { dom, domN, share: domN / total, total, entries };
}

// ضغط الأسلوب: أزمة معظم خياراتها خارج نبرتك الغالبة تُرجَّح قليلًا — الوادي يختبر ما تهرب منه.
// المعامل في [0.85, 1.35]: يوجّه الظهور ولا يصنعه، والأزمات بلا نبرات موثقة لا تتأثر.
export function stylePressure(state, ev) {
  const p = styleProfile(state);
  if (!p) return 1;
  const tones = CRISIS_CHOICE_TONES[ev.id];
  if (!tones || !tones.length) return 1;
  const challenge = tones.filter(t => t !== p.dom).length / tones.length;
  // شدة الأسلوب: 0 عند توزيع شبه متساوٍ بين النبرات الست، 1 عند احتكار نبرة واحدة
  const intensity = Math.min(1, Math.max(0, (p.share - 1 / 6) / (1 - 1 / 6)));
  return Math.min(1.35, Math.max(0.85, 1 + 0.3 * challenge * intensity));
}

export function installStyleDirector() { setStyleDirector((s, e) => stylePressure(s, e)); }
