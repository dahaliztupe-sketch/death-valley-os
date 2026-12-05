// V2 طور 2: الصعوبة تتبع حجم الشركة. كل مرحلة تضيف عبئًا جديدًا بدل أن يختفي الخطر بعد السنة الأولى.
// كل الثوابت هنا في مكان واحد ليسهل ضبطها بالقياس (tools/survival-curve.mjs).
export const STAGE_INDEX = { garage: 0, cowork: 1, office: 2, tower: 3 };

export const DIFFICULTY = {
  // تكلفة التشغيل المتناسبة مع الإيراد (دعم، امتثال، مبيعات) حسب المرحلة
  overheadRate: [0, 0.02, 0.22, 0.34],
  // احتمال صدمة حجم شهرية (منافس كبير، عميل رئيسي يغادر، تغيير تنظيمي) حسب المرحلة
  shockChance: [0, 0.01, 0.28, 0.45],
  // نسبة الإيراد المفقودة في الصدمة (من، إلى)
  shockMrrLoss: [0.15, 0.35],
  // تكلفة نقدية ثابتة للصدمة بوحدة «معيشة المؤسس الشهرية»
  shockCashLiving: 1.5,
  // وجزء من السيولة المتراكمة (من، إلى): الشركة الكبيرة تخسر أكثر لأن لديها أكثر لتخسره
  shockCashFrac: [0.15, 0.45],
};

export function stageIdx(state) { return STAGE_INDEX[state.stage] || 0; }

export function scaleOverhead(state) {
  return Math.round(state.mrr * DIFFICULTY.overheadRate[stageIdx(state)]);
}

const SHOCKS = [
  'منافس بمليارات يدخل سوقك ويخفض الأسعار',
  'أكبر عملائك يراجع عقده ويغادر',
  'لائحة جديدة ترفع كلفة الامتثال عليك',
  'مورّد أساسي يضاعف السعر دون إنذار',
];

// صدمة الحجم: تُستدعى بعد الفوضى. تعيد سطر سجل أو null. القياس: tools/survival-curve.mjs
export function rollScaleShock(state, rng, living) {
  let p = DIFFICULTY.shockChance[stageIdx(state)];
  // وكيل اللاعب: مستشار قانوني في الفريق يخفض الاحتمال 30%، وسمعة 60+ تخفضه 20% (تراكمان)
  if (state.employees.some(e => e.role === 'legal')) p *= 0.7;
  if (state.reputation >= 60) p *= 0.8;
  if (!p || state.mrr <= 0 || !rng.chance(p)) return null;
  const lo = DIFFICULTY.shockMrrLoss[0], hi = DIFFICULTY.shockMrrLoss[1];
  const lossPct = lo + (hi - lo) * rng.next();
  const lost = Math.round(state.mrr * lossPct);
  const cf = DIFFICULTY.shockCashFrac;
  const frac = cf[0] + (cf[1] - cf[0]) * rng.next();
  const cash = Math.round(living * DIFFICULTY.shockCashLiving + Math.max(0, state.cash) * frac);
  state.mrr = Math.max(0, state.mrr - lost);
  state.cash -= cash;
  const text = SHOCKS[Math.floor(rng.next() * SHOCKS.length) % SHOCKS.length];
  return 'صدمة الحجم: ' + text + '. خسرت $' + lost.toLocaleString('en-US') + ' من الإيراد الشهري و$' + cash.toLocaleString('en-US') + ' نقدًا.';
}
