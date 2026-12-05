// نتائج القرارات: كل نية لها منطق مشروط بحالة الشركة وسرد قاسٍ بلا مجاملة.
// deltas المفاتيح: cash, mrr, pmf, techDebt, health, mental, morale(يخصم من ولاء الجميع), reputation
import { remember } from '../engine/relations.js';
import { STAGE_OUTCOMES } from './stagedecisions.js';

function collectBuffs(state) {
  const b = {};
  for (const id of state.booksCollected || []) b[id] = true;
  return b;
}

export const SUGGESTIONS = [
  'أطلق الميزة التي يطلبها العملاء',
  'أحرق ميزانية على حملة تسويقية',
  'أسدد الدين التقني قبل أن يخنق المنتج',
  'أعمل بلا نوم طوال الشهر',
  'أرفع الأسعار وأرى من يبقى',
  'قلص التكاليف: أقطع كل صرف لا يبقينا أحياء',
  'انعطف كاملًا: شريحة أخرى',
  '20 مكالمة مبيعات بنفسي',
  'العبها قذرة: إشاعة عن المنافس',
  'استرح أسبوعًا لأستعيد عقلي',
  'سرّح أضعف حلقة لتمديد المدرج',
  'اعقد شراكة مع شركة أكبر',
  'شهر كامل مع العملاء الحاليين فقط',
  'اطلب جولة تمويل من المستثمرين',
  'توسع إلى سوق خليجي',
  'انشر أداة داخلية مفتوحة المصدر',
  'كلّم منافسًا على قهوة',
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
          'أصررت على الإطلاق رغم أن البنية لا تحمل. الميزة موجودة اسميًا؛ عمليًا هي لغم مؤجل. سجّل هذا اليوم؛ سيسألك عنه تشريح ما بعد الإطلاق لاحقًا.',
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
        for (const e of state.employees || []) remember(e, 'weathered-pivot', state.month);
        return {
          deltas: { cash: -cost, pmf: rng.int(6, 12), techDebt: 6, mental: -rng.int(4, 8), reputation: -2 },
          narrative: 'اعترفت أخيرًا أنك تبني الشيء الخطأ. الانعطاف مؤلم ومكلف ومحرج، ومع ذلك هو أرخص قرار ممكن: أن تكتشف الحقيقة في شهرك الرابع خير من اكتشافها في إفلاسك الأول.',
          severity: 'good',
        };
      }
      for (const e of state.employees || []) remember(e, 'pivot-wound', state.month);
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
      state.flags.resting = 1;
      for (const e of state.employees || []) remember(e, 'saw-rest', state.month);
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
      state.flags.dirtySeed = (state.flags.dirtySeed || 0) + 1;
      const caught = rng.chance(0.45);
      if (caught) {
        for (const rv of state.rivals) { rv.relation = Math.max(-100, (rv.relation || 0) - 10); if (rv.truceMonths) { rv.truceMonths = 0; rv.betrayed = state.month; state.flags.betrayalCount = (state.flags.betrayalCount || 0) + 1; } }
        return {
          deltas: { reputation: -15, mental: -8, morale: -10 },
          narrative: 'لعبتها قذرة وانكشفت. لقطة شاشة واحدة وصلت للمجموعات المغلقة، واسم شركتك صار نكتة الأسبوع. السمعة تُبنى سنوات وتُحرق بتغريدة. سجلت هذه البذرة، وستنبت في أسوأ توقيت ممكن.',
          severity: 'crisis',
        };
      }
      const r = state.rivals.length ? rng.pick(state.rivals) : null;
      if (r) { r.pmf = Math.max(0, r.pmf - 5); r.cash -= 4000; r.retaliate = 2; r.relation = Math.max(-100, (r.relation || 0) - 30); if (r.truceMonths) { r.truceMonths = 0; r.betrayed = state.month; state.flags.betrayalCount = (state.flags.betrayalCount || 0) + 1; } } // الهدنة المكتوبة لا تنجو من حيلة قذرة ناجحة، وصاحبها يواجهك
      return {
        deltas: { reputation: -4, mental: -5, mrr: rng.int(150, 400) },
        narrative: `نجحت المناورة ولم يعرف أحد. منافسك تعثر قليلًا وأنت كسبت قليلًا. لكنك تعرف، والذي يعرف يتغير. هذه بذرة دفنتها في أرض شركتك، والبذور في هذا الوادي تنبت دائمًا.`,
        severity: 'crisis',
      };
    },
  },

  expand: {
    bookTag: 'expand',
    apply(state, rng) {
      const buffs = collectBuffs(state);
      if (state.pmf < 55 || state.stage === 'garage') {
        return {
          deltas: { cash: -rng.int(400, 900), reputation: -2 },
          narrative: 'فتحت قناة مبيعات في سوق خليجي ومنتجك لم يُحسم محليًا بعد. تذاكر ومكالمات وتجهيزات قانونية أكلت مالًا ووقتًا، والعائد صفر تقريبًا. التوسع يضخّم ما هو موجود؛ وما لا يعمل في مدينتك لن يعمل في مدينتين.',
          severity: 'bad',
        };
      }
      const cost = rng.int(2500, 4500);
      if (state.cash < cost) {
        return {
          deltas: {},
          narrative: 'درست التوسع الخليجي ثم أغلقت الملف: السيولة لا تحمل تذاكر ومستشارين قانونيين الآن. قرار تأجيل صائب، وليس جبنًا.',
          severity: 'neutral',
        };
      }
      const win = state.pmf >= 70 || rng.chance(0.55);
      if (win) {
        const gain = Math.round(rng.int(600, 1400) * (buffs['crossing-chasm'] ? 1.2 : 1));
        return {
          deltas: { cash: -cost, mrr: gain, reputation: 6, pmf: -2, health: -4 },
          narrative: `أول عقد خليجي وُقّع. عملاء يدفعون بالدولار وإيراد جديد +$${gain}/شهر. لكن منتجك الآن يخدم سوقين بفريق واحد، والملاءمة المحلية بدأت تتوه قليلًا. التوسع مكافأة وفخ في عقد واحد.`,
          severity: 'good',
        };
      }
      return {
        deltas: { cash: -cost, reputation: -3, pmf: -4, mental: -5 },
        narrative: 'ثلاثة أشهر لاحقًا: لا عقد واحد. السوق الخليجي أرحب بالاجتماعات وأبخل بالتوقيع، وثقافة الشراء مختلفة عما قرأت في التقارير. خسرت مالًا وتعلمت أن الخرائط لا تصنع السوق.',
        severity: 'bad',
      };
    },
  },

  layoff: {
    bookTag: 'layoff',
    apply(state, rng) {
      const buffs = collectBuffs(state);
      if (!state.employees.length) {
        return {
          deltas: {},
          narrative: 'لا يوجد من تسرّحه. أنت وحدك في المرآب؛ الطرد الوحيد المتاح هو أن تطرد نفسك، وقد جرّبها كثيرون قبلك بلا فائدة.',
          severity: 'neutral',
        };
      }
      // أضعف حلقة: أقل ولاء ثم أقل مهارة
      const sorted = [...state.employees].sort((a, b) => (a.loyalty - b.loyalty) || (a.skill - b.skill));
      const target = sorted[0];
      state.employees = state.employees.filter(e => e.id !== target.id);
      const moraleMult = buffs['hard-thing'] ? 0.7 : 1;
      const moraleHit = -Math.round(rng.int(8, 14) * moraleMult);
      state.stats.fired += 1;
      return {
        deltas: { morale: moraleHit, reputation: -3, mental: -4 },
        narrative: `سرّحت ${target.name}. الحرق نزل والمدرج امتد أسابيع ثمينة. لكن من بقي ينظر إليك الآن نظرة مختلفة: كل واحد يحسب ترتيبه في قائمتك القادمة. التسريح يشتري وقتًا بعملة لا تُطبع: الثقة.`,
        severity: 'neutral',
      };
    },
  },

  partnership: {
    bookTag: 'expand',
    apply(state, rng) {
      if (state.pmf < 35) {
        return {
          deltas: { mental: -3, reputation: -2 },
          narrative: 'عرضت شراكة على شركة أكبر فسألتك: ماذا تملك لنشارك عليه؟ ملاءمة ضعيفة لا تصنع شراكات، تصنع اجتماعات مجاملة. ابنِ قيمة أولًا ثم اطلب التحالف.',
          severity: 'bad',
        };
      }
      const upfront = rng.int(1500, 3000);
      const mrrCut = Math.round(state.mrr * 0.1);
      state.flags.partnership = 1;
      const rv = state.rivals.length ? state.rivals[state.month % state.rivals.length] : null;
      if (rv) rv.relation = Math.min(100, (rv.relation || 0) + 30);
      return {
        deltas: { cash: upfront, mrr: -mrrCut, reputation: 5, pmf: 2 },
        narrative: `شراكة توزيع مع شركة راسخة: دفعة مقدمة $${upfront} وقناة عملاء جاهزة، مقابل عمولة تأكل ~$${mrrCut}/شهر من إيرادك واسمك يظهر بجانب اسمهم بخط أصغر. بعت جزءًا من المستقبل لشراء الحاضر؛ حساب صحيح أحيانًا، وندم مؤجل أحيانًا.`,
        severity: 'good',
      };
    },
  },

  rival_talk: {
    apply(state, rng) {
      const rivals = state.rivals || [];
      if (!rivals.length) {
        return {
          deltas: {},
          narrative: 'بحثت عن منافس تكلمه فوجدت الساحة فارغة؛ من كانوا هنا أفلسوا أو غادروا. الوحدة في السوق راحة، لكنها أيضًا علامة سؤال.',
          severity: 'bad',
        };
      }
      const warm = [...rivals].sort((a, b) => (b.relation || 0) - (a.relation || 0))[0];
      const rel = warm.relation || 0;
      if (rel <= -50) {
        warm.relation = Math.min(100, rel + 4);
        return {
          deltas: { mental: -2 },
          narrative: `اتصلت بمؤسس «${warm.name}» بعد كل ما بينكما. سمعك ثلاثين ثانية ثم قال جملة واحدة وأغلق الخط. العداء لم يزدد، وأنت خرجت بمعلومة لم تكن تملكها: أين يقف الطرف الآخر بدقة. بعض الأبواب تحتاج أكثر من طرقة، وبعضها يحتاج اعتذارًا قبل الطرق.`,
          severity: 'bad',
        };
      }
      if (rel < 15) {
        warm.relation = Math.min(100, rel + rng.int(8, 13));
        return {
          deltas: { mental: -1, reputation: 1 },
          narrative: `قهوة حذرة مع مؤسس «${warm.name}»: حديث عن السوق بلا أرقام، وعن كل شيء بلا عمق. خرجتما بلا اتفاق، لكنكما خرجتما بأسماء حقيقية بدل أسماء الحرب. الخطوة الأولى لا تُقاس بما حققت، بل بأنها حدثت أصلًا.`,
          severity: 'good',
        };
      }
      if (rel < 35) {
        warm.relation = Math.min(100, rel + rng.int(10, 16));
        return {
          deltas: { reputation: 2, mental: 1 },
          narrative: `جلست مع مؤسس «${warm.name}» ساعة كاملة هذه المرة. تبادلتما شكاوى العملاء وضحكتما على الأخطاء نفسها التي وقعتما فيها منفردين. السوق يلاحظ منافسَين يجلسان معًا دون محامين، والملاحظة وحدها رأس مال.`,
          severity: 'good',
        };
      }
      warm.relation = Math.min(100, rel + rng.int(5, 9));
      return {
        deltas: { morale: 2, reputation: 2, pmf: 1 },
        narrative: `حديث المنافسين القدامى: مؤسس «${warm.name}» فتح لك دفتر ملاحظاته عن السوق — ما جرّبه وفشل، وما سمعه عن حركة العملاء هذه الأيام. عدت بفكرة واحدة تصلح لمنتجك، وفريقك رأى أن قائده يكسب احترام حتى خصومه.`,
        severity: 'good',
      };
    },
  },

  focus_retention: {
    bookTag: 'pmf',
    apply(state, rng) {
      const buffs = collectBuffs(state);
      if (state.mrr < 100) {
        return {
          deltas: { pmf: 3, mental: 2 },
          narrative: 'جلست مع عملائك القلائل المحتملين وسألت وسمعت دوّنت. لا إيراد يُحتفظ به بعد، لكنك عرفت أخيرًا لماذا يتردد الناس. المعرفة التي اشتريتها بأسبوع سماع أرخص من سنة بناء أعمى.',
          severity: 'good',
        };
      }
      state.flags.retentionFocus = 2;
      const saved = Math.round(state.mrr * 0.05);
      const pmfGain = buffs['four-steps'] ? 3 : 2;
      return {
        deltas: { mrr: saved, pmf: pmfGain, health: -2 },
        narrative: `شهر كامل بلا مطاردة جديدة: مكالمات احتفاظ، إصلاح ما يزعج، رد على كل تذكرة. من كان سيغادر بقي، ومن بقي أوصى غيره (+$${saved}/شهر). النمو الحقيقي يبدأ بسد الثقوب لا بفتح صنابير جديدة.`,
        severity: 'good',
      };
    },
  },

  fundraise: {
    bookTag: 'runway',
    apply(state, rng) {
      if (state.flags && state.flags.fundingWinter) {
        return {
          deltas: { reputation: -2, mental: -4 },
          narrative: 'طرقت أبواب الصناديق في عز شتاء التمويل. الردود مهذبة وباردة ومتشابهة. توقيتك سيئ؛ السوق جامد وأنت تحتاج رقمًا أقوى قبل الطرق.',
          severity: 'bad',
        };
      }
      if (state.flags.funded) {
        return {
          deltas: { reputation: -2, mental: -2 },
          narrative: 'ذهبت لجولة ثانية وأرقامك لم تتضاعف بعد. المستثمر الذي وقّع معك أول مرة يراقب بحذر، والجديد يسأل لماذا تحتاج مالًا جديدًا بهذه السرعة. التمويل إدمان مؤسسي؛ كل جولة ترفع سقف التوقعات.',
          severity: 'bad',
        };
      }
      if (state.pmf < 40) {
        return {
          deltas: { reputation: -3, mental: -5 },
          narrative: 'عرضت على مستثمرين وملاءمة منتجك للسوق ضعيفة. سألوك أسئلة لم تملك إجاباتها، وخرجت بعبارة «سنتابع داخليًا ونعود إليك»، أي لا. المستثمرون يشمون الضعف كما تشم أسماك القرش الدم.',
          severity: 'bad',
        };
      }
      // جولة ملاكية صغيرة: نجاح مشروط بملاءمة قوية
      if (state.pmf >= 55 || rng.chance(0.5)) {
        const raise = rng.int(12000, 22000);
        state.flags.funded = 1;
        return {
          deltas: { cash: raise, reputation: 8, mental: -6, health: -4 },
          narrative: `بعد 14 عرضًا و11 رفضًا: شيك ملاكي بقيمة $${raise} دخل الحساب. المدرج امتد سنة تقريبًا، ومعه امتدت التوقعات. صار لك مجلس يسألك كل ربع سنة لماذا لم تكبر أسرع. المال وقود وسوط في آن واحد.`,
          severity: 'good',
        };
      }
      return {
        deltas: { mental: -6, health: -4, reputation: 2 },
        narrative: 'شهران من العروض والسفر والـ «نعود إليك». لم يُغلق شيء. التمويل وظيفة بدوام كامل تسرق منك وظيفتك الحقيقية: بناء شركة تستحق التمويل.',
        severity: 'bad',
      };
    },
  },

  open_source: {
    bookTag: 'marketing',
    apply(state, rng) {
      const devSkill = state.founder.skills.dev || 0;
      const teamDev = state.employees.filter(e => e.role === 'dev').length;
      const strength = devSkill + teamDev * 4;
      const good = strength >= 12;
      const deltas = good
        ? { reputation: rng.int(3, 5), pmf: 1, techDebt: -2, health: -rng.int(1, 3), mental: -1, morale: 2 }
        : { health: -3, mental: -3, morale: -2, reputation: -1 };
      const narrative = good
        ? rng.pick([
          'نظّفت الأداة الداخلية ونشرتها برخصة مفتوحة. في أسبوع واحد جمعت نجومًا أكثر من كل منشوراتك التسويقية، ومطورون بدأوا يسألون: هل توظفون؟ الهندسة التي تُرى تجلب من لا يجلبه الإعلان.',
          'أخرجت الأداة من المستودع الخاص إلى العلن. أول طلب دمج من غريب وصل في اليوم الثالث، ومعه شيء لا يُشترى: اسم تقني يُحترم.',
        ])
        : 'نشرت أداة نصف جاهزة بلا توثيق يستحق القراءة؛ مرّ عليها المجتمع مرور الكرام. أسبوع هندسة تبخر، وفريقك تساءل بصمت عن الأولويات. المفتوح يحتاج شيئًا يستحق أن يُفتح.';
      return { deltas, narrative, severity: good ? 'good' : 'bad' };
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

// V2 طور 5: قرارات المراحل (تُحدَّد بالمعرّف لا بالمحلل اللغوي)
Object.assign(OUTCOMES, STAGE_OUTCOMES);
