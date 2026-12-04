// حارس تعليق لاختبار الجهاز: يفشل بسرعة وبسبب مسمّى بدل أن يدور ساعتين على صفحة مجمّدة.
// حالة الجهاز api34 (تشغيل #40): الصفحة تجمّدت فكل تقييم انتظر 90 ثانية، والحلقة تكرّر الأمر عشرات المرات (2س 8د).
export const EXIT_FROZEN = 75;   // WebView لا يستجيب: يستحق إعادة محاولة نظيفة
export const EXIT_BUDGET = 76;   // تجاوز الميزانية الزمنية الكلية

export class FrozenError extends Error {
  constructor(kind, msg) { super(msg); this.kind = kind; this.exitCode = kind === 'budget' ? EXIT_BUDGET : EXIT_FROZEN; }
}

// maxConsecutive: عدد إخفاقات المهلة المتتالية قبل إعلان التجمد. budgetMs: سقف زمني كلي. now: قابل للحقن للاختبار.
export function makeGuard({ maxConsecutive = 3, budgetMs = 12 * 60 * 1000, now = Date.now } = {}) {
  const t0 = now();
  let consecutive = 0;
  return {
    checkBudget() {
      if (now() - t0 > budgetMs) throw new FrozenError('budget', `تجاوزت الميزانية الزمنية ${Math.round(budgetMs / 1000)} ثانية`);
    },
    ok() { consecutive = 0; },
    timeout(label = '') {
      consecutive++;
      if (consecutive >= maxConsecutive) throw new FrozenError('frozen', `WebView لا يستجيب: ${consecutive} مهلات متتالية (${label})`);
    },
    get consecutive() { return consecutive; },
  };
}
