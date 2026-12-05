// مكتبة المؤسس: كتب حقيقية في ريادة الأعمال، كل بطاقة درس تُجمع بأثر دائم صغير.
// tags تربط الدرس بنوع القرار أو الأزمة. buff يطبقه المحرك عند توفره.

export const BOOKS = [
  {
    id: 'lean-startup', title: 'الشركة الناشئة المرنة', author: 'إريك رايس',
    lesson: 'ابنِ، قِس، تعلم. الإطلاق الصغير المتكرر يهزم الخطة الكبيرة المثالية.',
    tags: ['launch_feature', 'pivot'], buff: { pivotCostMult: 0.8 },
  },
  {
    id: 'hard-thing', title: 'الشيء الصعب عن الأشياء الصعبة', author: 'بن هورويتز',
    lesson: 'لا توجد وصفة سحرية؛ القائد الحقيقي يتخذ القرار البشع في وقته ولا يؤجله.',
    tags: ['layoff', 'cut_costs', 'crisis'], buff: { layoffMoraleMult: 0.7 },
  },
  {
    id: 'zero-to-one', title: 'من الصفر إلى الواحد', author: 'بيتر ثيل',
    lesson: 'المنافسة تدمر الأرباح؛ ابحث عن احتكار صغير تبدأ منه بدل سوق مزدحم.',
    tags: ['marketing', 'expand'], buff: { marketingBoostMult: 1.15 },
  },
  {
    id: 'mom-test', title: 'اختبار الأم', author: 'روب فيتزباتريك',
    lesson: 'لا تسأل الناس هل تعجبهم فكرتك؛ اسألهم عن سلوكهم الفعلي الماضي.',
    tags: ['pmf', 'launch_feature'], buff: { pmfGainMult: 1.15 },
  },
  {
    id: 'hooked', title: 'مُدمن', author: 'نير إيال',
    lesson: 'المنتجات التي تُبنى على عادة المستخدم تنجو؛ التي تعتمد على الإعلانات تموت.',
    tags: ['pmf', 'product'], buff: { churnMult: 0.9 },
  },
  {
    id: 'crossing-chasm', title: 'عبور الهاوية', author: 'جيفري مور',
    lesson: 'بين المتحمسين الأوائل والسوق الأكبر هواوية؛ اربح شريحة صغيرة بالكامل أولًا.',
    tags: ['marketing', 'expand'], buff: { pmfDriftUp: 0.5 },
  },
  {
    id: 'four-steps', title: 'الخطوات الأربع للبشارة', author: 'ستيف بلانك',
    lesson: 'لا حقائق داخل المبنى؛ اخرج وتحدث مع العملاء قبل أن تكتب سطر كود آخر.',
    tags: ['pmf', 'discovery'], buff: { pmfGainMult: 1.1 },
  },
  {
    id: 'good-to-great', title: 'من جيد إلى عظيم', author: 'جيم كولينز',
    lesson: 'ضع الأشخاص المناسبين في الحافلة أولًا، ثم قرر إلى أين تقودها.',
    tags: ['hire', 'team'], buff: { hireQualityBonus: 3 },
  },
  {
    id: 'no-rules', title: 'لا قواعد للقواعد', author: 'ريد هاستينغز',
    lesson: 'كثافة المواهب أولًا؛ رواتب سخية وحرية كبيرة تتفوق على قواعد مفصلة.',
    tags: ['hire', 'team', 'salary'], buff: { loyaltyDriftUp: 0.4 },
  },
  {
    id: 'psychology-money', title: 'سيكولوجية المال', author: 'مورجان هاوسل',
    lesson: 'البقاء أهم من النمو؛ من يحتفظ بسيولة يعيش ليلعب الجولة القادمة.',
    tags: ['crisis', 'runway'], buff: { burnMult: 0.97 },
  },
  {
    id: 'built-to-sell', title: 'مبني للبيع', author: 'جون واري لو',
    lesson: 'الشركة التي لا تحتاج مؤسسها يوميًا هي الشركة التي تُقدَّر بأضعاف.',
    tags: ['delegation', 'team'], buff: { valuationMult: 1.08 },
  },
  {
    id: 'startup-way', title: 'طريقة الشركات الناشئة', author: 'إريك رايس',
    lesson: 'الابتكار نظام إدارة وليس لحظة إلهام؛ قِس التعلم كما تقيس الإيراد.',
    tags: ['product', 'pivot'], buff: { taskSpeedMult: 1.08 },
  },
];

export function bookForIntent(intent, collectedIds, rng) {
  const fresh = BOOKS.filter(b => b.tags.includes(intent) && !collectedIds.includes(b.id));
  if (fresh.length) return fresh[0];
  const related = BOOKS.filter(b => !collectedIds.includes(b.id));
  if (!related.length) return null;
  return rng ? rng.pick(related) : related[0];
}

export function bookById(id) { return BOOKS.find(b => b.id === id) || null; }
