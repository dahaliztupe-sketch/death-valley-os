// نمذجة أسلوب اللاعب على الجهاز (بند ML رقم 2 من docs/ML-ROADMAP.md).
// المصدر الوحيد هو سجل النبرات state.stats.tones الذي يُملأ حتميًا مع كل قرار وأزمة
// (js/engine/sim.js وjs/data/events.js). لا شبكة عصبية ولا خدمة خارجية ولا شيء يغادر المتصفح.
// حتمي: نفس الحالة تعطي نفس الترجيح، فلا يكسر البذور المشتركة ولا إعادة اللعب.
// الحدود: الترجيح يغيّر «أي» الأزمات تظهر لا قواعدها، وبمعامل صغير، فالحظ يبقى جزءًا من المهارة.
import { CRISIS_CHOICE_TONES, TONE_LABELS } from '../data/reactions.js';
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

// ثقة القراءة: نموذج احتمالي بسيط. لاعب نبرته t يسجّل t باحتمال Q ويوزع الباقي بالتساوي على
// النبرات الخمس الأخرى. التوزيع اللاحق ∝ exp(n_t · ln(5Q/(1-Q))) — حتمي، بلا تدريب ولا بيانات خارجية.
// Q=0.6 افتراض مضبوط على لاعبين محاكين (tools/player-model-eval.mjs)، لا على لاعبين حقيقيين.
export const STYLE_Q = 0.6;
export const STYLE_MIN_CONFIDENCE = 0.6;
export function styleConfidence(state) {
  const p = styleProfile(state);
  if (!p) return null;
  const w = Math.log(5 * STYLE_Q / (1 - STYLE_Q));
  const tones = Object.keys(TONE_LABELS);
  const logs = tones.map(t => w * (((state.stats.tones || {})[t]) || 0));
  const mx = Math.max(...logs);
  const ex = logs.map(l => Math.exp(l - mx));
  const z = ex.reduce((a, b) => a + b, 0);
  let best = 0;
  ex.forEach((e, i) => { if (e > ex[best]) best = i; });
  return { dom: tones[best], confidence: ex[best] / z, total: p.total };
}

// ضغط الأسلوب: أزمة معظم خياراتها خارج نبرتك الغالبة تُرجَّح قليلًا — الوادي يختبر ما تهرب منه.
// المعامل في [0.85, 1.35]: يوجّه الظهور ولا يصنعه، والأزمات بلا نبرات موثقة لا تتأثر.
export function stylePressure(state, ev) {
  const p = styleProfile(state);
  if (!p) return 1;
  // لا يدفع الموجّه ضد نبرة غير موثوقة: تحت عتبة الثقة يبقى الترجيح محايدًا
  const c = styleConfidence(state);
  if (!c || c.confidence < STYLE_MIN_CONFIDENCE) return 1;
  const tones = CRISIS_CHOICE_TONES[ev.id];
  if (!tones || !tones.length) return 1;
  const challenge = tones.filter(t => t !== p.dom).length / tones.length;
  // شدة الأسلوب: 0 عند توزيع شبه متساوٍ بين النبرات الست، 1 عند احتكار نبرة واحدة
  const intensity = Math.min(1, Math.max(0, (p.share - 1 / 6) / (1 - 1 / 6)));
  return Math.min(1.35, Math.max(0.85, 1 + 0.3 * challenge * intensity));
}

export function installStyleDirector() { setStyleDirector((s, e) => stylePressure(s, e)); }
