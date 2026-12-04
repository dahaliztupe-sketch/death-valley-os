// V2 طور 8: بطاقة «حسم الشهر» — ثلاثة فروع، لكل فرع ثمن، على نسق شاشة التسوية في عصر الحداثة.
// تظهر كل ثلاثة أشهر فقط، وتُختار حتميًا بحسب الشهر، فلا rng هنا ولا تغيير في توزيع العشوائية.
// الفروع التي تظهر تعتمد على حالة الشركة: فائض، أو ضيق، أو فريق متعب، أو دين تقني، أو سوق يتحرك.
// الأرقام صغيرة وموسومة كافتراض تصميمي، وتُقاس في tools/stage-balance.mjs.

const num = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);

export const SETTLEMENTS = [
  {
    id: 'stl_surplus',
    when: (s) => num(s.cash) > 9000 && num(s.mrr) > 300,
    title: 'فائض في الخزينة. أين يذهب؟',
    sub: 'المال الزائد قرار أيضًا. كل خيار يشتري شيئًا مختلفًا.',
    branches: [
      { id: 'a', label: 'أعد استثمار الفائض في المنتج', tags: 'pmf↑ techDebt↓ cash↓',
        apply: () => ({ deltas: { cash: -2500, pmf: 4, techDebt: -3 }, severity: 'good',
          narrative: 'حوّلت الفائض إلى منتج أفضل بدل أن يذوب في المصاريف. المستخدم سيشعر بذلك قبل أن يشعر به محاسبك.' }) },
      { id: 'b', label: 'احتفظ بالفائض كوسادة أمان', tags: 'mental↑ reputation↓',
        apply: () => ({ deltas: { mental: 5, reputation: -1 }, severity: 'neutral',
          narrative: 'الاحتياطي في البنك ينام معك هادئًا. لكن المستثمر الذي سأل عن النمو لاحظ أنك لم تستثمر شيئًا.' }) },
      { id: 'c', label: 'وزّع الفائض مكافآت على الفريق', tags: 'morale↑ mental↑ cash↓',
        apply: () => ({ deltas: { cash: -1800, morale: 6, mental: 2 }, severity: 'good',
          narrative: 'المكافأة وصلت قبل أن يطلبها أحد. من يعمل معك سيتذكر هذا الشهر في الشهر الصعب القادم.' }) },
    ],
  },
  {
    id: 'stl_squeeze',
    when: (s) => num(s.cash) < 3000,
    title: 'الخزينة تكاد تفرغ. ماذا تُضحّي؟',
    sub: 'لا خيار بلا ثمن هنا. اختر الخسارة التي تتحملها.',
    branches: [
      { id: 'a', label: 'أوقف راتبك أنت هذا الشهر', tags: 'cash↑ health↓ mental↓',
        apply: () => ({ deltas: { cash: 1200, mental: -6, health: -3 }, severity: 'bad',
          narrative: 'الراتب الذي لم تأخذه دخل الخزينة. أكلت أرخص مما يجب ونمت أقل مما تحتاج.' }) },
      { id: 'b', label: 'أجّل مدفوعات المورّدين', tags: 'cash↑ reputation↓',
        apply: () => ({ deltas: { cash: 1500, reputation: -4, techDebt: 2 }, severity: 'bad',
          narrative: 'المورّد قبل التأجيل مرة. سيتذكرها في المرة القادمة، وسيطلب ضمانًا أو يرفع السعر.' }) },
      { id: 'c', label: 'اقطع التسويق كله', tags: 'cash↑ pmf↓ mrr↓',
        apply: () => ({ deltas: { cash: 900, pmf: -4, mrr: -150 }, severity: 'bad',
          narrative: 'توقّف الصوت الذي كان يجلب الغرباء. الخزينة نجت هذا الشهر، والسوق نسي اسمك.' }) },
    ],
  },
  {
    id: 'stl_team',
    when: (s) => (s.employees || []).length >= 2,
    title: 'الفريق متعب. كيف تُغلق الشهر؟',
    sub: 'الولاء لا يُشترى بالكلام. ادفع أو ادفع الثمن لاحقًا.',
    branches: [
      { id: 'a', label: 'أعطِ الفريق أسبوع راحة مدفوعًا', tags: 'morale↑ health↑ cash↓',
        apply: () => ({ deltas: { cash: -1200, morale: 7, health: 3 }, severity: 'good',
          narrative: 'أسبوع بلا اجتماعات. عادوا بأسئلة أفضل من كل ما كتبته في الخطة.' }) },
      { id: 'b', label: 'اضغط شهرًا آخر وأغلق الملفات العالقة', tags: 'techDebt↓ morale↓ health↓',
        apply: () => ({ deltas: { techDebt: -3, morale: -6, health: -4 }, severity: 'bad',
          narrative: 'أُغلقت الملفات، وارتفع صمت الفريق في المحادثة الجماعية. أحدهم بدأ يحدّث سيرته.' }) },
      { id: 'c', label: 'استبدل أضعف حلقة بمن هو أخف', tags: 'techDebt↓ morale↓ reputation↓',
        apply: () => ({ deltas: { cash: -600, morale: -3, techDebt: -2, reputation: -2 }, severity: 'bad',
          narrative: 'خرج أحدهم بهدوء. العمل تقدّم، والبقية تعلموا أن الرقم أهم من الوفاء.' }) },
    ],
  },
  {
    id: 'stl_debt',
    when: (s) => num(s.techDebt) > 40,
    title: 'الدين التقني يشتعل. تدفعه أم تُقايض؟',
    sub: 'كل شهر تأجيل يضيف فائدة لا تظهر في أي تقرير.',
    branches: [
      { id: 'a', label: 'أسبوع تنظيف كامل بلا ميزات جديدة', tags: 'techDebt↓ pmf↓',
        apply: () => ({ deltas: { techDebt: -10, pmf: -2, cash: -500 }, severity: 'good',
          narrative: 'حذفت وأعدت كتابة واختبرت. لا شيء جديد للمستخدم، لكن ما عنده لم ينكسر مرة واحدة هذا الأسبوع.' }) },
      { id: 'b', label: 'أصلح ما ينكسر فقط', tags: 'techDebt↓ cash↓',
        apply: () => ({ deltas: { techDebt: -4, cash: -200 }, severity: 'neutral',
          narrative: 'ترقيع محسوب. الفائدة تنزل قليلًا، والعلّة الأصلية ما زالت هناك تنتظر.' }) },
      { id: 'c', label: 'تجاهله وواصل الإطلاق', tags: 'techDebt↑ pmf↑ reputation↓',
        apply: () => ({ deltas: { techDebt: 4, pmf: 3, reputation: -2 }, severity: 'bad',
          narrative: 'خرجت الميزة. وخرج معها عطل ظهر في ثلاث شاشات، ولم يكن في الخطة أن تشرحه اليوم.' }) },
    ],
  },
  {
    id: 'stl_market',
    when: (s) => num(s.pmf) > 50,
    title: 'السوق بدأ يسمع عنك. كيف تستغل اللحظة؟',
    sub: 'الاهتمام يتبخر بسرعة. القرار الآن يحدد إن كان يتحول إلى إيراد أو ذكرى.',
    branches: [
      { id: 'a', label: 'ارفع السعر عشرين بالمئة الآن', tags: 'mrr↑ pmf↓',
        apply: () => ({ deltas: { mrr: 300, pmf: -3, reputation: 1 }, severity: 'neutral',
          narrative: 'من يدفع أكثر يشتكي أقل ويبقى أطول. ومن كان على الحد لن يبقى. الرقم ارتفع والصف طاب.' }) },
      { id: 'b', label: 'ثبّت السعر وزد الإنفاق لجذب المزيد', tags: 'cash↓ mrr↑ pmf↑',
        apply: () => ({ deltas: { cash: -1500, mrr: 150, pmf: 2 }, severity: 'good',
          narrative: 'اشتريت نموًا بسعر السوق. جاء أناس جدد، بعضهم سيبقى بعد أن يتوقف الإنفاق.' }) },
      { id: 'c', label: 'افتح شريحة عملاء جديدة', tags: 'pmf↑ techDebt↑ cash↓',
        apply: () => ({ deltas: { cash: -800, pmf: 3, techDebt: 3 }, severity: 'neutral',
          narrative: 'شريحة جديدة تعني أسئلة جديدة وشاشات جديدة. الباب انفتح، والباب المفتوح يحتاج صيانة.' }) },
    ],
  },
];

export const SETTLE_INTENT_BY_TEXT = new Map();
export const SETTLE_OUTCOMES = {};
for (const st of SETTLEMENTS) {
  for (const b of st.branches) {
    const id = st.id + '_' + b.id;
    b.id = id;
    SETTLE_INTENT_BY_TEXT.set(b.label, id);
    SETTLE_OUTCOMES[id] = { bookTag: null, apply: b.apply };
  }
}

// بطاقة الحسم مستحقة؟ كل ثلاثة أشهر، وبلا أزمة معلّقة. حتمية تمامًا بحسب رقم الشهر.
export function monthSettlement(state) {
  if (!state || state.gameOver) return null;
  const m = num(state.month) || 1;
  if (m < 3 || m % 3 !== 0) return null;
  if (state.pendingCrisis) return null;
  const pool = SETTLEMENTS.filter((x) => !x.when || x.when(state));
  if (!pool.length) return null;
  return pool[Math.floor(m / 3) % pool.length];
}
