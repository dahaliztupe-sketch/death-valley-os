// أحداث الفوضى الشهرية — بنكهة المنطقة والسوق العالمي.
// كل حدث: وزن، شرط اختياري، وتطبيق يعدّل الحالة ويعيد الخبر.

export const CHAOS_EVENTS = [
  {
    id: 'currency-crash', weight: 3, minMonth: 3,
    headline: 'البنك المركزي يخفض قيمة العملة مجددًا',
    narratives: [
      'استيقظت على خبر التعويم. كل خادم تدفع ثمنه بالدولار صار أغلى، وراتب فريقك بالعملة المحلية صار أخف. لا أحد سيعوضك الفارق.',
      'العملة انهارت بين عشية وضحاها. تكاليفك الدولارية قفزت وإيرادك المحلي تبخر جزء منه. هكذا تتعلم أن السوق لا يوقّع عقود رحمة.',
    ],
    apply(state, rng) {
      state.flags.serverCostMult = (state.flags.serverCostMult || 1) + 0.25;
      return { mrr: -Math.round(state.mrr * 0.08), reputation: 0 };
    },
  },
  {
    id: 'funding-winter', weight: 3, minMonth: 4,
    headline: 'شتاء التمويل: صناديق المنطقة تجمّد استثماراتها',
    narratives: [
      'ثلاثة صناديق أعلنت إيقاف الصفقات الجديدة هذا الأسبوع. من كان ينتظر جولة سينتظر طويلًا. السيولة صارت الأكسجين الوحيد.',
      'رسائل «سنعود إليكم قريبًا» من المستثمرين صارت القالب الرسمي للسوق. من لا يعيش من إيراده، لن يعيش.',
    ],
    apply(state) {
      state.flags.fundingWinter = 3;
      return { reputation: -3 };
    },
  },
  {
    id: 'oss-competitor', weight: 2, minMonth: 5,
    headline: 'مشروع مفتوح المصدر يقدّم ميزتك الأساسية مجانًا',
    narratives: [
      'طالب في العشرين نشر على جيت هب ما يفعل 70% من منتجك، مجانًا. النجوم تتراكم عليه بينما تقرأ أنت المستودع بذهول. المجانية أقسى منافس على الإطلاق.',
    ],
    apply(state) { return { pmf: -6, mrr: -Math.round(state.mrr * 0.12) }; },
  },
  {
    id: 'server-outage', weight: 3, minMonth: 2,
    headline: 'انقطاع عالمي كبير في خدمات الحوسبة السحابية',
    narratives: [
      'مزودك السحابي سقط مع نصف الإنترنت. عملاؤك لا يميزون بين خطئك وخطأه؛ عندهم أنت من انقطع. أربع ساعات من الرسائل الغاضبة وانتهى اليوم.',
    ],
    apply(state) {
      const hit = Math.round(state.mrr * 0.1);
      return { mrr: -hit, reputation: -4, pmf: -2 };
    },
  },
  {
    id: 'viral-luck', weight: 2, minMonth: 2,
    headline: 'مؤثر مشهور ذكر منتجك في مقطع عشوائي',
    narratives: [
      'مؤثر بمليوني متابع جرّب منتجك وأعجبه، دون أن تدفع قرشًا. الخوادم تلهث تحت الزوار الجدد. الحظ موجود، لكنه لا يرسل إنذارًا مسبقًا أبدًا.',
    ],
    apply(state, rng) {
      return { mrr: Math.round(400 + state.mrr * 0.25), pmf: 3, reputation: 6 };
    },
  },
  {
    id: 'new-taxes', weight: 2, minMonth: 6,
    headline: 'قانون ضرائب رقمية جديد يدخل حيز التنفيذ',
    narratives: [
      'الحكومة اكتشفت الاقتصاد الرقمي أخيرًا، بالطريقة المعتادة: ضريبة جديدة وفواتير متأخرة بأثر رجعي. محاسبك صار أهم شخص في حياتك.',
    ],
    apply(state) {
      return { cash: -Math.round(300 + state.mrr * 0.15) };
    },
  },
  {
    id: 'poach-attempt', weight: 3, minMonth: 3, needsStaff: true,
    headline: 'شركة كبرى تفتح حملة اصطياد للمواهب',
    narratives: [
      'عملاق تقني دخل السوق المحلي برواتب ثلاثة أضعاف. رسائل لينكدإن وصلت فريقك قبل أن تصلك أنت أخبار الحملة. الولاء يُختبر اليوم بالأرقام.',
    ],
    apply(state, rng) {
      const targets = state.employees.filter(e => e.ego > 55 || e.trait === 'mercenary');
      if (!targets.length) return {};
      const t = rng.pick(targets);
      if (rng.chance(0.5)) {
        state.employees = state.employees.filter(e => e.id !== t.id);
        state.flags.lastPoached = t.name;
        return { reputation: -2 };
      }
      t.loyalty -= 10;
      return {};
    },
  },
  {
    id: 'internet-shutdown', weight: 1, minMonth: 4,
    headline: 'اضطراب واسع في خدمات الإنترنت بالمنطقة',
    narratives: [
      'كابل بحري انقطع أو قرار سيادي صدر، التفاصيل لا تهم. النتيجة واحدة: يومان من الإنتاجية في القمامة، والعملاء يسألون لماذا لا تعمل الخدمة.',
    ],
    apply(state) {
      state.tasks.forEach(t => { if (t.assignee) t.progress = Math.max(0, t.progress - 4); });
      return { mrr: -Math.round(state.mrr * 0.06) };
    },
  },
  {
    id: 'data-leak-scare', weight: 2, minMonth: 6, needsDebt: 55,
    headline: 'تسريب بيانات يهز شركة منافسة',
    narratives: [
      'منافسك الأقرب تسربت بيانات عملائه واسمه يتصدر الأخبار. السوق كله صار مذعورًا ويسأل عن أمانك أنت. دينك التقني المرتفع يجعل السؤال غير مريح إطلاقًا.',
    ],
    apply(state) { return { reputation: -5, pmf: -3 }; },
  },
  {
    id: 'karma', weight: 3, minMonth: 4, needsFlag: 'dirtySeed',
    headline: 'حساب قديم يفتح: فضيحة التلاعب تطفو',
    narratives: [
      'البذرة التي دفنتها نبتت. أحد المتضررين القدامى ربط الخيوط ونشر القصة كاملة بالأسماء والتواريخ. الاعتذار المتأخر يقرأه السوق كاعتراف، والصمت يقرأه كذنب. اخترت الطريق المختصر يومًا؛ هذا حساب الطريق.',
    ],
    apply(state) {
      const seeds = state.flags.dirtySeed || 1;
      state.flags.dirtySeed = 0;
      return { reputation: -8 * seeds, mrr: -Math.round(state.mrr * 0.1 * seeds), morale: -6 };
    },
  },
  {
    id: 'star-engineer', weight: 2, minMonth: 5, needsReputation: 40,
    headline: 'مهندس بارز يترك عملاقًا تقنيًا ويبحث عن تحدٍ حقيقي',
    narratives: [
      'مهندس عشرة سنوات في شركة عالمية كتب تدوينة: «سئمت صيانة البيروقراطية، أريد أن أبني شيئًا يهمه أحد». سمع باسمك في السوق. متاح للتوظيف هذا الشهر في سوق العمل — لن يظل متاحًا طويلًا.',
    ],
    apply(state, rng) {
      state.flags.starCandidate = 1;
      return {};
    },
  },
  {
    id: 'key-client-threat', weight: 2, minMonth: 5, needsMrr: 1000, needsDebt: 60,
    headline: 'أكبر عملائك يهدد بالرحيل: «الخدمة تتدهور»',
    narratives: [
      'عميلك الأكبر استدعاك لاجتماع «تقييم العلاقة»، وهذه تسمية مهذبة للإنذار الأخير. الأعطال المتكررة كلفت فريقه ساعات، ومدير العمليات عندهم يعرض عليه بديلك كل أسبوع. الدين التقني لم يعد رقمًا في لوحتك؛ صار مكالمة غاضبة.',
    ],
    apply(state) {
      return { mrr: -Math.round(state.mrr * 0.15), reputation: -3 };
    },
  },
];

export function rollChaos(state, rng) {
  if (state.month < 2) return null;
  const baseChance = Math.min(0.12 + state.month * 0.012, 0.34);
  if (!rng.chance(baseChance)) return null;
  const pool = CHAOS_EVENTS.filter(e =>
    state.month >= (e.minMonth || 1) &&
    (!e.needsStaff || state.employees.length > 0) &&
    (!e.needsDebt || state.techDebt >= e.needsDebt) &&
    (!e.needsMrr || state.mrr >= e.needsMrr) &&
    (!e.needsReputation || state.reputation >= e.needsReputation) &&
    (!e.needsFlag || state.flags[e.needsFlag])
  );
  if (!pool.length) return null;
  const total = pool.reduce((s, e) => s + e.weight, 0);
  let roll = rng.next() * total;
  let picked = pool[0];
  for (const e of pool) { roll -= e.weight; if (roll <= 0) { picked = e; break; } }
  const deltas = picked.apply(state, rng) || {};
  const narrative = rng.pick(picked.narratives);
  return { id: picked.id, headline: picked.headline, narrative, deltas };
}
