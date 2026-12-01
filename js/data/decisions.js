// نتائج القرارات: كل نية لها منطق مشروط بحالة الشركة وسرد قاسٍ بلا مجاملة.
// deltas المفاتيح: cash, mrr, pmf, techDebt, health, mental, morale(يخصم من ولاء الجميع), reputation

function collectBuffs(state) {
  const b = {};
  for (const id of state.booksCollected || []) b[id] = true;
  return b;
}

export const SUGGESTIONS = [
  'أطلق ميزة جديدة طلبها العملاء',
  'حملة تسويقية كبيرة هذا الشهر',
  'أعد هيكلة الكود وسدد الدين التقني',
  'اعمل بلا توقف طوال الشهر',
  'ارفع الأسعار على العملاء الجدد',
  'قلص التكاليف وأجل كل صرف غير ضروري',
  'انعطف: غيّر اتجاه المنتج نحو شريحة أخرى',
  'دورة مبيعات مكثفة: 20 مكالمة هذا الشهر',
  'انشر إشاعة تضرب سمعة المنافس',
  'خذ إجازة واستعد صحتك',
];

export const OUTCOMES = {
  launch_feature: {
    bookTag: 'launch_feature',
    apply(state, rng) {
      const buffs = collectBuffs(state);
      const devSkill = state.founder.skills.dev;
      const teamDev = state.employees.filter(e => e.role === 'dev').length;
      const speed = 1 + teamDev * 0.5 + devSkill / 12;
      const pmfGain = Math.round((rng.int(2, 5) + (state.pmf < 40 ? 2 : 0)) * (buffs['mom-test'] ? 1.15 : 1));
      const debt = rng.int(3, 7);
      const good = state.techDebt < 60 && speed >= 1.3;
      const deltas = good
        ? { pmf: pmfGain, techDebt: debt, health: -rng.int(3, 6), mental: -rng.int(2, 5), mrr: rng.int(100, 400) }
        : { pmf: Math.round(pmfGain / 2), techDebt: debt + 4, health: -rng.int(5, 9), mental: -rng.int(3, 6), mrr: rng.int(0, 150) };
      const narrative = good
        ? rng.pick([
          'أطلقت الميزة. ليست مثالية، لكنها حقيقية ويعمل بها العملاء اليوم. الإطلاق المبكر علّمك أكثر من شهر تخطيط إضافي كان سيحرقه على الورق.',
          'الميزة خرجت للنور. العملاء الأوائل بدأوا يستخدمونها، وأول بريد شكر وصل قبل أول بريد شكوى. هذه لحظات نادرة في الوادي.',
        ])
        : rng.pick([
          'أطلقت الميزة فوق كود يتشقق أصلًا. تعمل، نعم، لكن كل مستخدم جديد يكشف عيبًا جديدًا، وفريقك صار يخاف الاقتراب من المستودع. اشتريت سرعة ودفعتها دينًا تقنيًا.',
          'أصررت على الإطلاق رغم أن البنية لا تحمل. الميزة موجودة اسميًا؛ عمليًا هي لغم مؤجل. سجل هذا اليوم، سيسألك عنه post-mortem لاحقًا.',
        ]);
      return { deltas, narrative, severity: good ? 'good' : 'bad' };
    },
  },

  marketing: {
    bookTag: 'marketing',
    apply(state, rng) {
      const buffs = collectBuffs(state);
      const cost = rng.int(2000, 4000);
      if (state.cash < cost) {
        return {
          deltas: {},
          narrative: 'خططت لحملة كبيرة ثم نظرت إلى الرصيد. لا تملك ثمن الحملة التي تخيلتها. الوادي لا يقبل الشيكات الآجلة.',
          severity: 'bad',
        };
      }
      const mult = buffs['zero-to-one'] ? 1.15 : 1;
      if (state.pmf < 35) {
        return {
          deltas: { cash: -cost, mrr: Math.round(rng.int(30, 120) * mult), reputation: 2, pmf: -1 },
          narrative: `صرفت $${cost} على إعلانات لمنتج لا يتمسك به أحد. جاء زوار كثر، ورحلوا أسرع. سكب الماء في دلو مثقوب لا يملأ الدلو، يفرغ جيبك فقط.`,
          severity: 'bad',
        };
      }
      const gain = Math.round(rng.int(300, 900) * mult);
      state.marketingBoost = 2;
      return {
        deltas: { cash: -cost, mrr: gain, reputation: 4, pmf: 1 },
        narrative: `الحملة اشتغلت لأن المنتج يستحق الحديث عنه. $${cost} عادت زوارًا تحولوا عملاء يدفعون. التسويق مكبّر صوت؛ هذه المرة كان لديك ما يستحق التكبير.`,
        severity: 'good',
      };
    },
  },

  refactor: {
    bookTag: 'product',
    apply(state, rng) {
      const cut = rng.int(10, 18);
      const deltas = { techDebt: -cut, health: -rng.int(2, 4), mental: -rng.int(1, 3) };
      const narrative = state.techDebt > 50
        ? rng.pick([
          'شهر كامل بلا ميزات جديدة، فقط تنظيف للخراب المتراكم. قرار لا يبهر أحدًا، وهذا بالضبط ما يجعله قرار قائد. السرعة القادمة ستكون حقيقية هذه المرة.',
          'أوقفت قطار الميزات وأصلحت القضبان. المنافسون أطلقوا ثلاث ميزات أثناء ذلك، وسينهار اثنان منها. أنت الآن تملك أرضية تبني عليها.',
        ])
        : 'أصلحت ما لم يكد يفسد بعد. وقاية جيدة، لكن الصراحة تقتضي القول: لم يكن الدين التقني أخطر مشاكلك هذا الشهر.';
      return { deltas, narrative, severity: 'neutral' };
    },
  },

  pivot: {
    bookTag: 'pivot',
    apply(state, rng) {
      const buffs = collectBuffs(state);
      const costMult = buffs['lean-startup'] ? 0.8 : 1;
      const cost = Math.round(rng.int(1500, 3000) * costMult);
      if (state.pmf < 30) {
        return {
          deltas: { cash: -cost, pmf: rng.int(6, 12), techDebt: 6, mental: -rng.int(4, 8), reputation: -2 },
          narrative: 'اعترفت أخيرًا أنك تبني الشيء الخطأ. الانعطاف مؤلم ومكلف ومحرج، ومع ذلك هو أرخص قرار ممكن: أن تكتشف الحقيقة في شهرك الرابع خير من اكتشافها في إفلاسك الأول.',
          severity: 'good',
        };
      }
      return {
        deltas: { cash: -cost, pmf: -rng.int(4, 9), techDebt: 8, reputation: -4, morale: -8 },
        narrative: 'انعطفت والمنتج كان يسير. الفريق الذي بنى بإيمان يعيد البناء بلا إيمان، والعملاء الأوائل يسألون أين ذهب المنتج الذي أحبوا. الانعطاف دواء، وتناوله بلا مرض تسمم.',
        severity: 'bad',
      };
    },
  },

  rest: {
    bookTag: 'runway',
    apply(state, rng) {
      const mult = state.founder.stressTakenMult || 1;
      const deltas = {
        health: Math.round(rng.int(12, 20) / mult),
        mental: Math.round(rng.int(10, 16) / mult),
      };
      const narrative = rng.pick([
        'نمت. مشيت. رأيت بشرًا لا يعملون معك. عقلك عاد يفكر بوضوح، وقراراتك القادمة ستكون أرخص أخطاءً. الراحة ليست ترفًا، هي صيانة لأهم أصل في الشركة: أنت.',
        'أغلقت الحاسوب أيامًا ولم ينهر شيء. عرفت الآن أن الشركة لا تنهار بغيابك، وهذه بشارة وليست إهانة.',
      ]);
      return { deltas, narrative, severity: 'good' };
    },
  },

  overwork: {
    bookTag: 'runway',
    apply(state, rng) {
      const mult = state.founder.stressTakenMult || 1;
      state.flags.overworkBoost = 1;
      const deltas = {
        health: -Math.round(rng.int(14, 22) * mult),
        mental: -Math.round(rng.int(12, 18) * mult),
      };
      const narrative = rng.pick([
        'عملت كأن الشهر ثلاثة أشهر. أنجزت فعلًا، ودفعت من جسدك وعقلك فاتورة لا تظهر في الميزانية الآن. ستظهر، تظهر دائمًا، وبفائدة.',
        'ضاعفت الإنتاجية بعناد مراهق. المشكلة أنك لست آلة، والفاتورة الصحية تتراكم بصمت. البطولة المؤقتة لها سعر تأجيل قاسٍ.',
      ]);
      return { deltas, narrative, severity: 'bad' };
    },
  },

  raise_prices: {
    bookTag: 'pmf',
    apply(state, rng) {
      if (state.pmf >= 45) {
        const gain = Math.round(state.mrr * 0.18) + rng.int(50, 200);
        return {
          deltas: { mrr: gain, reputation: 2 },
          narrative: 'رفعت الأسعار ولم يغادر إلا من كان سيغادر أصلًا. العملاء الحقيقيون دفعوا لأن منتجك يستحق. كنت تترك مالًا على الطاولة خوفًا، والخوف ليس استراتيجية تسعير.',
          severity: 'good',
        };
      }
      return {
        deltas: { mrr: -Math.round(state.mrr * 0.12), pmf: -3, reputation: -3 },
        narrative: 'رفعت الأسعار على منتج لم يثبت قيمته بعد. العملاء صوتوا بأقدامهم، وأقدامهم سريعة. السعر رسالة ثقة، وأنت بعت ثقة لا تملك رصيدها.',
        severity: 'bad',
      };
    },
  },

  cut_costs: {
    bookTag: 'cut_costs',
    apply(state, rng) {
      state.flags.costCut = 2;
      const deltas = { morale: -6, reputation: -2, techDebt: 2 };
      const narrative = rng.pick([
        'أوقفت الاشتراكات الزائدة وأجلت الصرف غير الضروري. السيولة تمددت شهرًا تقريبًا، والفريق لاحظ أن البن قارب على النفاد مع المعنويات. التقشف يشتري وقتًا، لا حبًا.',
        'شددت الحزام. الأرقام تحسنت قليلًا والوجوه عبست قليلًا. مقبول الآن، خطير لو صار عادة؛ الشركات لا تُقتطع طريقها إلى العظمة.',
      ]);
      return { deltas, narrative, severity: 'neutral' };
    },
  },

  sales_push: {
    bookTag: 'discovery',
    apply(state, rng) {
      const salesSkill = state.founder.skills.sales + state.employees.filter(e => e.role === 'sales').length * 2;
      if (state.pmf < 30) {
        return {
          deltas: { mrr: rng.int(50, 200), health: -rng.int(4, 8), pmf: 2 },
          narrative: 'عشرون مكالمة باردة أعادت ثلاثة عملاء مترددين ودرسًا ذهبيًا: الناس لا يريدون ما تبيعه بصيغته الحالية. المبيعات علّمتك ما كان يجب أن تتعلمه من بحث العملاء قبل كتابة الكود.',
          severity: 'neutral',
        };
      }
      const gain = Math.round(rng.int(250, 700) * (1 + salesSkill / 15));
      return {
        deltas: { mrr: gain, health: -rng.int(3, 6), reputation: 3 },
        narrative: `مكالمات وعروض ومتابعات لا تنتهي، وفي النهاية عقود موقعة بقيمة $${gain} شهريًا. البيع المباشر متعب ومذل أحيانًا، ويعمل دائمًا أكثر مما يعترف المؤسسون التقنيون.`,
        severity: 'good',
      };
    },
  },

  dirty_trick: {
    bookTag: 'crisis',
    apply(state, rng) {
      const caught = rng.chance(0.45);
      if (caught) {
        return {
          deltas: { reputation: -15, mental: -8, morale: -10 },
          narrative: 'لعبتها قذرة وانكشفت. لقطة شاشة واحدة وصلت للمجموعات المغلقة، واسم شركتك صار نكتة الأسبوع. السمعة تُبنى سنوات وتُحرق بتغريدة. سجلت هذه البذرة، وستنبت في أسوأ توقيت ممكن.',
          severity: 'crisis',
        };
      }
      const r = state.rivals.length ? rng.pick(state.rivals) : null;
      if (r) r.pmf = Math.max(0, r.pmf - 5);
      return {
        deltas: { reputation: -4, mental: -5, mrr: rng.int(150, 400) },
        narrative: `نجحت المناورة ولم يعرف أحد. منافسك تعثر قليلًا وأنت كسبت قليلًا. لكنك تعرف، والذي يعرف يتغير. هذه بذرة دفنتها في أرض شركتك، والبذور في هذا الوادي تنبت دائمًا.`,
        severity: 'crisis',
      };
    },
  },

  expand: {
    bookTag: 'expand',
    apply() {
      return {
        deltas: {},
        narrative: 'التوسع العالمي يحتاج سيولة وملاءمة سوق لا تملكهما بعد، وسوقك المحلي لم يُحسم. احسم مدينتك أولًا؛ الإمبراطوريات تُبنى حيًا بحي. (تُفتح خريطة التوسع في مرحلة قادمة من اللعبة.)',
        severity: 'neutral',
      };
    },
  },

  fundraise: {
    bookTag: 'runway',
    apply(state, rng) {
      if (state.flags?.fundingWinter) {
        return {
          deltas: { reputation: -2, mental: -4 },
          narrative: 'طرقت أبواب الصناديق في عز شتاء التمويل. الردود مهذبة وباردة ومتشابهة. توقيتك سيئ؛ السوق جامد وأنت تحتاج رقمًا أقوى قبل الطرق.',
          severity: 'bad',
        };
      }
      if (state.pmf < 40) {
        return {
          deltas: { reputation: -3, mental: -5 },
          narrative: 'عرضت على مستثمرين وملاءمة منتجك للسوق ضعيفة. سألوك أسئلة لم تملك إجاباتها، وخرجت بعبارة «سنتابع داخليًا ونعود إليك»، أي لا. المستثمرون يشمون الضعف كما تشم أسماك القرش الدم. (جولات التمويل الكاملة تُفتح في المرحلة الثانية.)',
          severity: 'bad',
        };
      }
      return {
        deltas: { reputation: 3 },
        narrative: 'جسست نبض مستثمرين وملاءمتك قوية، فسمعت أول «حدثني أكثر» حقيقي. لم يُغلق شيء بعد؛ العروض الجدية ومجالس الإدارة تُفتح في المرحلة الثانية من اللعبة.',
        severity: 'good',
      };
    },
  },

  unknown: {
    bookTag: null,
    apply() {
      return {
        deltas: {},
        narrative: 'لم يفهم النظام قرارك. صِغه بوضوح: ماذا ستفعل فعلًا هذا الشهر؟ (مثال: أطلق ميزة، حملة تسويق، سدد الدين التقني، ارفع الأسعار، قلص التكاليف، انعطف، بِع مباشرة، استرح، اعمل بلا توقف)',
        severity: 'neutral',
      };
    },
  },
};
