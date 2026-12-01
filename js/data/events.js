// أحداث الفوضى الشهرية — بنكهة المنطقة والسوق العالمي.
// كل حدث: وزن، شرط اختياري، وإما apply مباشر أو خياران يختار اللاعب بينهما.
// bookTag: لو جمع اللاعب كتابًا يحمل الوسم، تخف الضربة (يدفع ثمن التعلم مرة واحدة).

function soften(deltas, mult) {
  const out = {};
  for (const [k, v] of Object.entries(deltas)) {
    if (typeof v !== 'number') continue;
    out[k] = v < 0 ? Math.round(v * mult) : v;
  }
  return out;
}

import { STORY_EVENTS } from './stories.js';

export const CHAOS_EVENTS = [
  {
    id: 'currency-crash', weight: 3, minMonth: 3, bookTag: 'runway',
    headline: 'البنك المركزي يخفض قيمة العملة مجددًا',
    narrative: 'استيقظت على خبر التعويم. كل خادم تدفع ثمنه بالدولار صار أغلى، وراتب فريقك بالعملة المحلية صار أخف. لا أحد سيعوضك الفارق. كيف تتحرك؟',
    choices: [
      {
        label: 'سعّر بالدولار فورًا',
        result: 'رفعت فواتيرك وربطتها بالدولار. بعض العملاء احتج، والأذكى منهم فهم: جودتك مستقرة لأن تكاليفك مغطاة. خسرت قليلًا من الملاءمة وربحت استقرار الإيراد.',
        apply: (state) => ({ mrr: -Math.round(state.mrr * 0.04), pmf: -2, reputation: 2 }),
      },
      {
        label: 'امتص الصدمة عن عملائك',
        result: 'قررت ألا يرى عملاؤك الخبر في فواتيرهم. إيرادك المحلي تبخر جزء منه وتكاليفك الدولارية قفزت، وولاء السوق لك ارتفع. الرحمة قرار غالٍ، وأنت اخترته بعلمك.',
        apply: (state, rng) => {
          state.flags.serverCostMult = (state.flags.serverCostMult || 1) + 0.2;
          return { mrr: -Math.round(state.mrr * 0.1), reputation: 4, morale: 3 };
        },
      },
      {
        label: 'اخفض كل تكلفة مرنة اليوم قبل أن يفعلها السوق',
        gate: { tone: 'cheap', min: 3 },
        result: 'عادتك في العد الدقيق انتفعت أخيرًا: كل عقد خدمة راجعته مرتين من قبل، وكل اشتراك زائد كان ميتًا بالفعل. امتصصت الصدمة بقص نظيف لا يؤلم أحدًا، وفريقك لم يشعر بشيء. البخل المنضبط يصير حصنًا عندما تهتز العملة.',
        apply: (state) => { state.flags.costCut = Math.max(state.flags.costCut || 0, 2); return { mrr: -Math.round(state.mrr * 0.02), mental: 3 }; },
      },
    ],
  },
  {
    id: 'funding-winter', weight: 3, minMonth: 4, bookTag: 'runway',
    headline: 'شتاء التمويل: صناديق المنطقة تجمّد استثماراتها',
    narrative: 'ثلاثة صناديق أعلنت إيقاف الصفقات الجديدة هذا الأسبوع. من كان ينتظر جولة سينتظر طويلًا. السيولة صارت الأكسجين الوحيد. ما خطتك؟',
    choices: [
      {
        label: 'تقشف فوري ووضع البقاء',
        result: 'أعلنتها داخل الشركة: وضع البقاء. توقف الصرف غير الضروري، والفريق فهم الرسالة — عبس قليلًا واحترم الصراحة كثيرًا. من يعترف بالشتاء مبكرًا يمتلك وقته.',
        apply: (state) => { state.flags.costCut = 2; state.flags.fundingWinter = 3; return { morale: -4, mental: 2 }; },
      },
      {
        label: 'تجاهل الضوضاء واستمر',
        result: 'قررت أن أخبار السوق لا تغير خطتك. ربما تكون محقًا، وربما تكون عنيدًا. الفريق أُعجب بثباتك، لكن الشتاء لا يقرأ خططك.',
        apply: (state) => { state.flags.fundingWinter = 3; return { mental: 3, reputation: -2 }; },
      },
      {
        label: 'فاوض مستثمرًا صديقًا على جسر تمويلي',
        result: 'اتصلت بمن يعرفك من المستثمرين قبل أن تحتاجهم رسميًا. جسر صغير بشروط مقبولة وُقّع في أسبوع، لأنك طلبته من موقع خطة لا من موقع ذعر. الجسور تُبنى قبل الفيضان.',
        apply: (state) => { state.flags.fundingWinter = 3; return { cash: 3000, reputation: 2, mental: -2 }; },
      },
    ],
  },
  {
    id: 'oss-competitor', weight: 2, minMonth: 5, bookTag: 'product',
    headline: 'مشروع مفتوح المصدر يقدّم ميزتك الأساسية مجانًا',
    narrative: 'طالب في العشرين نشر على جيت هب ما يفعل 70% من منتجك، مجانًا. النجوم تتراكم عليه بينما تقرأ أنت المستودع بذهول. المجانية أقسى منافس. كيف ترد؟',
    choices: [
      {
        label: 'تبنّه وادمج أفضل ما فيه',
        result: 'فعلت ما لم يتوقعه أحد: ساهمت في المشروع ودمجت نواته في منتجك. وفرت شهور تطوير، والطالب صار يذكرك بخير في كل مقابلة. المكوّن المجاني لا ينافس من يحتضنه.',
        apply: (state) => ({ pmf: -3, techDebt: -6, reputation: 4 }),
      },
      {
        label: 'راهن على الخدمة والدعم',
        result: 'ردك كان موقفًا: «الكود مجاني، لكن الطمأنينة ليست كذلك». ضاعفت الدعم والاستضافة المدارة. بعض العملاء التقنيين غادروا للمشروع المجاني، وعملاء الأعمال الجادين تمسكوا بك أكثر.',
        apply: (state) => ({ pmf: -5, mrr: -Math.round(state.mrr * 0.05), reputation: 5 }),
      },
    ],
  },
  {
    id: 'server-outage', weight: 3, minMonth: 2, bookTag: 'crisis',
    headline: 'انقطاع عالمي كبير في خدمات الحوسبة السحابية',
    narrative: 'مزودك السحابي سقط مع نصف الإنترنت. عملاؤك لا يميزون بين خطئك وخطأه؛ عندهم أنت من انقطع. أربع ساعات من الرسائل الغاضبة. ما ردك الرسمي؟',
    choices: [
      {
        label: 'اعتذر وعوّض المتضررين',
        result: 'بريد اعتذار صريح وتعويض تلقائي دون أن يطلب أحد. كلفك مالًا، وحوّل غاضبين إلى مروّجين: «الشركة الوحيدة التي اعتذرت قبل أن نشتكي». الأزمة لا تصنع السمعة؛ ردك عليها يصنعها.',
        apply: (state) => ({ cash: -Math.round(200 + state.mrr * 0.05), reputation: 5, mrr: -Math.round(state.mrr * 0.03) }),
      },
      {
        label: 'بيان تقني يشرح أن الخطأ ليس خطأك',
        result: 'نشرت تحليلًا دقيقًا يثبت براءتك. كان صحيحًا مئة بالمئة، وقرأه العملاء كمراوغة مئة بالمئة. في العلاقة مع العميل، أن تكون على حق أرخص شيء تملكه.',
        apply: (state) => ({ reputation: -4, pmf: -2, mrr: -Math.round(state.mrr * 0.07) }),
      },
      {
        label: 'أجّل الرد: صمت مهني حتى تتضح الأضرار',
        result: 'صمتّ يومًا كاملًا وركّزت على الإصلاح لا البيانات. بعض العملاء احترم الهدوء، وبعضهم قرأه تجاهلًا. الرد المتأخر المدروس أفضل من السريع المتسرّع، لكنه ليس مجانيًا.',
        apply: (state) => ({ reputation: -2, pmf: -1, mrr: -Math.round(state.mrr * 0.05), mental: 2 }),
      },
    ],
    variants: [
      {
        narrative: 'المزود سقط مجددًا. الفارق هذه المرة أن عملاءك يتذكرون المرة الأولى: تسامحهم أقل، وسؤالهم لم يعد «متى تعود الخدمة» بل «لماذا بقينا معكم أصلًا».',
        choices: [
          {
            label: 'اعتذر وعوّض بسخاء',
            result: 'تعويض مضاعف ورسالة شخصية منك لكل عميل متضرر. كلفك كثيرًا، لكن عملاءك قالوها صراحة: «يخطئون ويصلحون». السمعة التي تبنيها الأزمات المتكررة لا يشتريها إعلان.',
            apply: (state) => ({ cash: -Math.round(500 + state.mrr * 0.08), reputation: 7, mrr: -Math.round(state.mrr * 0.02) }),
          },
          {
            label: 'أعلن خطة بنية تحتية جديدة',
            result: 'حوّلت الأزمة إلى إعلان: خطة نقل لمراكز بيانات متعددة خلال 90 يومًا. نصف العملاء انتظروا ليروا التنفيذ، والنصف الآخر بدأ يبحث عن بديل بهدوء. الوعود تشترى وقتًا فقط.',
            apply: (state) => ({ reputation: -2, techDebt: 8, mrr: -Math.round(state.mrr * 0.05) }),
          },
        ],
      },
    ],
  },
  {
    id: 'viral-luck', weight: 2, minMonth: 2, bookTag: 'marketing',
    headline: 'مؤثر مشهور ذكر منتجك في مقطع عشوائي',
    narrative: 'مؤثر بمليوني متابع جرّب منتجك وأعجبه، دون أن تدفع قرشًا. الخوادم تلهث تحت الزوار الجدد. الحظ طرق الباب مرة واحدة؛ ماذا تفعل بالموجة؟',
    choices: [
      {
        label: 'استغلها بعروض تحويل فورية',
        result: 'صفحة هبوط جديدة في ساعات وعرض للقادمين من المقطع. التحويل تجاوز توقعك، والخوادم احتجت بطريقتها: أعطال متقطعة تحت الضغط. ضغطت كل نقطة من الموجة ودفعت ثمنها دينًا تقنيًا.',
        apply: (state) => ({ mrr: Math.round(500 + state.mrr * 0.3), pmf: 3, reputation: 6, techDebt: 6 }),
      },
      {
        label: 'ثبّت الخوادم أولًا ثم رحّب بالزوار',
        result: 'أوقفت الإعلان عن نفسك يومًا كاملًا لتثبيت البنية، ثم استقبلت الموجة بخدمة لا تسقط. كسبت أقل من النصف المحتمل، وكل من كسبتهم بقوا. النمو الذي يبقى أغلى من النمو الذي يمر.',
        apply: (state) => ({ mrr: Math.round(250 + state.mrr * 0.15), pmf: 4, reputation: 5, techDebt: -3 }),
      },
    ],
  },
  {
    id: 'new-taxes', weight: 2, minMonth: 6, bookTag: 'runway',
    headline: 'قانون ضرائب رقمية جديد يدخل حيز التنفيذ',
    narrative: 'الحكومة اكتشفت الاقتصاد الرقمي أخيرًا، بالطريقة المعتادة: ضريبة جديدة وفواتير متأخرة بأثر رجعي. محاسبك صار أهم شخص في حياتك. كيف تسوّي الموقف؟',
    choices: [
      {
        label: 'ادفع كامل المستحق فورًا',
        result: 'دفعت وأغلقت الملف. مؤلم ماليًا ومريح نفسيًا: لا شيء معلق فوق رأسك، وسجلك نظيف لأي تدقيق قادم.',
        apply: (state) => ({ cash: -Math.round(300 + state.mrr * 0.15), mental: 2 }),
      },
      {
        label: 'وظّف محاسبًا يجادل ويؤجل',
        result: 'محاسب ذكي قلّص المستحق بالتفاوض وأجل الباقي. وفّرت الآن، لكن الملف بقي مفتوحًا وورقة رسمية قد تعود في أسوأ توقيت.',
        apply: (state, rng) => {
          const fine = rng.chance(0.4) ? -Math.round(200 + state.mrr * 0.1) : 0;
          return { cash: -Math.round(150 + state.mrr * 0.07) + fine, mental: -2 };
        },
      },
      {
        label: 'تحدَّ التقدير الضريبي رسميًا مع اتحاد الشركات',
        result: 'انضممت لتظلم جماعي مع شركات ناشئة أخرى. المعركة طويلة والمحامي لا يعمل مجانًا، لكن الرسالة وصلت: لست هدفًا سهلًا. الملف تجمد وقتًا، والفريق شاهد قائدًا يقاتل بالقانون لا بالتحايل.',
        apply: (state) => ({ cash: -Math.round(250 + state.mrr * 0.05), reputation: 3, mental: -3 }),
      },
      {
        label: 'افتح دفاترك للمصلحة طوعًا قبل أن تطلبها',
        gate: { tone: 'honor', min: 3 },
        result: 'سجلّك النظيف كان رصيدًا في ذلك الاجتماع: دفاتر مرتبة، ولا غرامة، وموظف المصلحة قال ما لا يقال: «ليتهم كلهم مثلكم». دفعت المستحق الأصلي فقط، وخرجت بسمعة تفتح أبوابًا لا تُشترى.',
        apply: (state) => ({ cash: -Math.round(200 + state.mrr * 0.1), reputation: 5, mental: 4 }),
      },
    ],
  },
  {
    id: 'poach-attempt', weight: 3, minMonth: 3, needsStaff: true, bookTag: 'team',
    headline: 'شركة كبرى تفتح حملة اصطياد للمواهب',
    buildChoices(state, rng, seen = 0) {
      // التكرار: حملة اصطياد ثانية تكون أصعب، والولاء لا يُشترى مرتين بالطريقة نفسها
      if (seen > 0) {
        const targets = state.employees.filter(e => e.ego > 55 || e.trait === 'mercenary');
        const t = targets.length ? rng.pick(targets) : rng.pick(state.employees);
        return {
          narrative: `حملة اصطياد جديدة، وهذه المرة ${t.name} يعرف قيمته السوقية بدقة ويعرف أنك تعرف. المال وحده لن يحسمها؛ الرسالة وصلتك قبل أن تصله: «اعرض عليه ما لا يُرفض».`,
          choices: [
            {
              label: 'عرض مضاد + ترقية معلنة',
              result: `رفعت راتبه وقلدته لقبًا جديدًا أمام الفريق. بقي ${t.name}، لكن بشروطه هو هذه المرة. الولاء يُشترى بالمال مرة واحدة؛ بعدها يُشترى بالمعنى أو لا يُشترى.`,
              apply: (state2) => { t.salary = Math.round(t.salary * 1.35 / 10) * 10; t.loyalty = Math.min(100, t.loyalty + 10); return { cash: -1500, morale: 5 }; },
            },
            {
              label: 'ودعه باحتراف',
              result: `${t.name} غادر وهذه المرة لا أحد يلومه. الفريق سجل الدرس الحقيقي: من يبقى هنا يبقى لأنه يريد، لا لأنه لا يجد بديلًا.`,
              apply: (state2) => { state2.employees = state2.employees.filter(e => e.id !== t.id); return { morale: -8, reputation: 2, mental: -4 }; },
            },
          ],
        };
      }
      // اختر الهدف وحسم نتيجة العرض المضاد مرة واحدة (تُخزن في الأعلام حتى لا تتغير بين العرض والحسم)
      if (!state.flags.poachTarget) {
        const targets = state.employees.filter(e => e.ego > 55 || e.trait === 'mercenary');
        const t = targets.length ? rng.pick(targets) : rng.pick(state.employees);
        state.flags.poachTarget = t.id;
        state.flags.poachKeep = rng.chance(0.75) ? 1 : 0;
      }
      const t = state.employees.find(e => e.id === state.flags.poachTarget);
      if (!t) return null;
      const keep = !!state.flags.poachKeep;
      return {
        narrative: `عملاق تقني دخل السوق برواتب ثلاثة أضعاف، ورسالة لينكدإن وصلت ${t.name} قبل أن تصلك أنت أخبار الحملة. عرضوا عليه $${Math.round(t.salary * 2.2)} شهريًا. الولاء يُختبر اليوم بالأرقام. ماذا تفعل؟`,
        choices: [
          {
            label: `عرض مضاد: ارفع راتبه 30%`,
            result: keep
              ? `جلسة صريحة وعرض مضاد. بقي ${t.name}. لم يبقَ بسبب المال وحده؛ بقي لأنك قاتلت عنه يوم كان الرحيل أسهل. الفريق سمع القصة، والولاء عدوى أيضًا.`
              : `العرض المضاد جاء متأخرًا؛ ${t.name} وقّع بالفعل. دفعت الدرس كاملًا: الاحتفاظ يُبنى قبل العروض لا عندها.`,
            apply: (state2) => {
              const emp = state2.employees.find(e => e.id === state2.flags.poachTarget);
              state2.flags.poachTarget = null;
              if (!emp) return {};
              if (state2.flags.poachKeep) {
                emp.salary = Math.round(emp.salary * 1.3 / 10) * 10;
                emp.loyalty = Math.min(100, emp.loyalty + 18);
                return { morale: 4 };
              }
              state2.employees = state2.employees.filter(e => e.id !== emp.id);
              return { morale: -5, reputation: -2 };
            },
          },
          {
            label: 'دعه يذهب بكرامة',
            result: `باركت له ولم تساوم. ${t.name} غادر وهو يمدحك في كل مجلس، وفريقك رأى قائدًا لا يحبس الناس. خسرت يدًا عاملة وكسبت سمعة صاحب عمل يُحترم.`,
            apply: (state2) => {
              const emp = state2.employees.find(e => e.id === state2.flags.poachTarget);
              if (emp) state2.employees = state2.employees.filter(e => e.id !== emp.id);
              state2.flags.poachTarget = null;
              return { reputation: 4, morale: -3 };
            },
          },
          {
            label: 'نادِ الفريق لوقفة: «من يريد البناء يبقى»',
            gate: { tone: 'honor', min: 2 },
            result: `جمعت الفريق وقلتها بلا خطاب معد: «العروض ستأتي دائمًا، من يريد أن يبني شيئًا يفتخر به يبقى». بقي ${t.name}، ليس بسبب مال، بل لأن سجلّك معهم سبق كلمتك.`,
            apply: (state2) => {
              const emp = state2.employees.find(e => e.id === state2.flags.poachTarget);
              state2.flags.poachTarget = null;
              if (emp) emp.loyalty = Math.min(100, emp.loyalty + 25);
              return { morale: 8 };
            },
          },
        ],
      };
    },
  },
  {
    id: 'internet-shutdown', weight: 1, minMonth: 4, bookTag: 'crisis',
    headline: 'اضطراب واسع في خدمات الإنترنت بالمنطقة',
    narrative: 'كابل بحري انقطع أو قرار سيادي صدر، التفاصيل لا تهم. النتيجة واحدة: يومان من الإنتاجية في القمامة، والعملاء يسألون لماذا لا تعمل الخدمة. كيف تعبر اليومين؟',
    choices: [
      {
        label: 'بدائل مؤقتة مهما كلفت',
        result: 'شرائح بيانات احتياطية ومقهى بمولد ديزل وخطط عمل بديلة. كلفك مالًا وإزعاجًا، وأنجزت 60% مما خططت له. الجاهزية ليست رفاهية عندما يصبح الانقطاع فصلًا دوريًا.',
        apply: (state) => {
          state.tasks.forEach(t => { if (t.assignee) t.progress = Math.max(0, t.progress - 1); });
          return { cash: -200, mrr: -Math.round(state.mrr * 0.02) };
        },
      },
      {
        label: 'انتظر عودة الخدمة',
        result: 'يومان بلا إنتاجية حقيقية. ارتاح الفريق إجبارًا، وتأخرت المهام، وتعلمت أن خطتك التشغيلية لا تملك نسخة احتياطية.',
        apply: (state) => {
          state.tasks.forEach(t => { if (t.assignee) t.progress = Math.max(0, t.progress - 4); });
          return { mrr: -Math.round(state.mrr * 0.06), morale: 2 };
        },
      },
    ],
  },
  {
    id: 'data-leak-scare', weight: 2, minMonth: 6, needsDebt: 55, bookTag: 'product',
    headline: 'تسريب بيانات يهز شركة منافسة',
    narrative: 'منافسك الأقرب تسربت بيانات عملائه واسمه يتصدر الأخبار. السوق كله صار مذعورًا ويسأل عن أمانك أنت. دينك التقني المرتفع يجعل السؤال غير مريح إطلاقًا. كيف ترد؟',
    choices: [
      {
        label: 'تدقيق أمني فوري على حسابك',
        result: 'وظفت مختبر اختراق وأغلقت أسوأ الثغرات قبل أن يجدها أحد غيرك. مكلف ومجهد، لكنك نمت الليلة وأنت تعرف أن خبر الغد لن يكون عنك.',
        apply: (state) => ({ cash: -400, techDebt: -10, reputation: 3 }),
      },
      {
        label: 'استغل سقوطه تسويقيًا',
        result: 'حملة «بياناتك آمنة معنا» في ذروة ذعر السوق. جذبت عملاء فارين من المنافس، وبعض الأصوات وصفتك بمتصيد الحرائق. صحيح وقاسٍ في آن واحد.',
        apply: (state) => ({ mrr: Math.round(state.mrr * 0.08), reputation: -3, pmf: 2 }),
      },
      {
        label: 'اطلب من العملاء مراجعة أمنية مشتركة علنًا',
        result: 'دعوت أكبر عملائك لمراجعة أمنية مفتوحة لبنيتك، وقدمت لهم النتائج كما هي بعيوبها. الصدق المبكر كلفك اجتماعات كثيرة، لكن السؤال تحول من «هل أنتم آمنون؟» إلى «كيف نتحقق معًا؟».',
        apply: (state) => ({ cash: -300, techDebt: -5, reputation: 4, mental: -2 }),
      },
    ],
  },
  {
    id: 'karma', weight: 3, minMonth: 4, needsFlag: 'dirtySeed', bookTag: 'crisis',
    headline: 'حساب قديم يفتح: فضيحة التلاعب تطفو',
    narrative: 'البذرة التي دفنتها نبتت. أحد المتضررين القدامى ربط الخيوط ونشر القصة كاملة بالأسماء والتواريخ. فريقك يقرأ الآن ما فعلته قبل أن يقرأه السوق. كيف تواجهها؟',
    choices: [
      {
        label: 'اعترف واعتذر علنًا',
        result: 'وقفت أمام الفريق أولًا ثم أمام السوق: «فعلتها وكان خطأ». الاعتراف أوجع السمعة أيامًا ثم بدأ يبنيها من جديد على أساس أصلب. الفريق رأى قائدًا يدفع ثمن أخطائه بنفسه.',
        apply: (state) => {
          const seeds = state.flags.dirtySeed || 1;
          state.flags.dirtySeed = 0;
          return { reputation: -4 * seeds, mental: -4, morale: 4 };
        },
      },
      {
        label: 'أنكر وواجه قانونيًا',
        result: 'بيان إنكار وتهديد بملاحقة قانونية. نصف السوق لم يصدق، والنصف الآخر انتظر الدليل. الفضيحة امتدت أسابيع بدل أيام، وفريقك تعلم منك الدرس المعكوس: الأخطاء تُدار ولا تُعترف.',
        apply: (state) => {
          const seeds = state.flags.dirtySeed || 1;
          state.flags.dirtySeed = 0;
          return { reputation: -8 * seeds, mrr: -Math.round(state.mrr * 0.1 * seeds), morale: -8, mental: -6 };
        },
      },
    ],
  },
  {
    id: 'buyout-offer', weight: 3, minMonth: 6, needsMrr: 1500, bookTag: 'fundraise',
    headline: 'عملاق تقني يعرض شراء شركتك بالكامل',
    buildChoices(state, rng, seen = 0) {
      if (seen > 0) return null; // العرض يأتي مرة واحدة
      const valuation = Math.max(state.highestValuation || 0, state.mrr * 18);
      const offer = Math.round(valuation * 1.4 / 10000) * 10000;
      const strongest = [...state.rivals].sort((a, b) => b.cash - a.cash)[0];
      const buyer = strongest && strongest.cash > 40000 ? strongest : null;
      const buyerName = buyer ? `«${buyer.name}»` : 'عملاق تقني إقليمي';
      return {
        narrative: `${buyerName} يعرض ${offer.toLocaleString('en-US')}$ مقابل شركتك كاملة: فريقك ينتقل بعقود مضمونة، وأنت تخرج براتب تنفيذي وعامين التزام. الرقم أعلى من تقييمك الحالي بـ 40%. توقّع وتخرج من الوادي، أو ترفض وتقاتل مشترٍ صار خصمًا؟`,
        choices: [
          {
            label: 'وقّع البيع واخرج فائزًا',
            result: `وقّعت. ${offer.toLocaleString('en-US')}$ في الحساب، الديون وراءك، والفريق انتقل بعقود أفضل. بعضهم سماها خيانة للحلم؛ أنت تسميها خروجًا مشرفًا من وادٍ يأكل أبناءه.`,
            apply: (s) => { s.flags.acceptedBuyout = 1; return {}; },
          },
          {
            label: 'ارفض وقاتل وحدك',
            result: buyer
              ? `رفضت. رد ${buyerName} لم يتأخر: نسخة مجانية من منتجك أُطلقت هذا الأسبوع. الرسالة واضحة: من لا يُشترى يُسحق. فريقك وقف معك، والسوق صار حربًا.`
              : 'رفضت. المشتري سحب العرض وأطلق نسخة منافسة بأسعار قاتلة. من لا يُشترى يُسحق، والسوق صار حربًا.',
            apply: (s) => {
              if (buyer) { buyer.aggression = 0.95; buyer.retaliate = 3; }
              return { morale: 6, reputation: 4, mental: -5 };
            },
          },
        ],
      };
    },
  },
  {
    id: 'rival-alliance', weight: 2, minMonth: 8, needsMrr: 2000,
    headline: 'منافسوك يتحالفون ضدك: اتفاق أسعار سرّي',
    narratives: [
      'تسريب من مجلس مغلق: منافساك الأكبر اتفقا على تقاسم السوق وخنقك بالأسعار معًا. واحد يهاجم عملاءك الكبار والثاني يخطف الجدد. السوق الذي كان ثلاث جبهات صار جبهة واحدة ضدك.',
      'مصدر من داخل «نمو»: اجتماع بين منافسيك انتهى بمصافحة. من اليوم، عروضهم تتزامن وأسعارهم تتحرك معًا — ضدك أنت تحديدًا.',
    ],
    apply(state) {
      state.flags.allianceMonths = 3;
      return { mrr: -Math.round(state.mrr * 0.12), pmf: -4 };
    },
  },
  {
    id: 'final-storm', weight: 3, minMonth: 18, bookTag: 'crisis',
    headline: 'العاصفة الأخيرة: السوق كله يهتز قبل خط النهاية',
    narrative: 'على بعد أشهر من سنتك الثانية، اجتمع عليك كل شيء: موجة تسريحات في القطاع، عميلان كبيران يراجعان عقديهما، ومنافس يتقاتل على البقاء مثلك تمامًا. الوادي يقاتل أعنف ما يقاتل عندما يشعر أنك أوشكت على النجاة. كيف تعبر العاصفة الأخيرة؟',
    choices: [
      {
        label: 'ثبّت السفينة: لا قرارات كبيرة حتى تمر',
        result: 'أعلنتها بوضوح: أسابيع قادمة بلا مغامرات، فقط تنفيذ وتماسك. العاصفة ضربت وانكسرت على سفينة مستقرة. الحذر في النهاية ليس جبنًا؛ هو احترام لقرب الهدف.',
        apply: (state) => ({ mrr: -Math.round(state.mrr * 0.04), morale: 4, mental: 3 }),
      },
      {
        label: 'هاجم وسط الفوضى: وظّف من سُرّحوا واخطف العملاء القلقين',
        result: 'بينما الجميع ينكمش، توسعت: التقطت مواهب السوق الجريحة وعملاء المنافسين المرتبكين. حركتك في قلب العاصفة صارت حديث القطاع. الخطر الحقيقي هو ألا تتحرك عندما يتجمد الآخرون.',
        apply: (state) => ({ cash: -2000, mrr: Math.round(400 + state.mrr * 0.1), reputation: 6, mental: -6, morale: 5 }),
      },
      {
        label: 'فاوض منافسك المنهك على هدنة متبادلة',
        result: 'اتصلت بخصمك وقلتها ببساطة: «لن يبقى منا أحد إن استمررنا». هدنة أسعار غير مكتوبة لستة أشهر. السوق هدأ، وأنتما الاثنان عبرتما. أحيانًا أشجع قرار هو أن تمد يدك لمن يقاتلك.',
        apply: (state) => { state.flags.allianceMonths = 0; return { mrr: Math.round(state.mrr * 0.05), reputation: 3, mental: 2 };
        },
      },
      {
        label: 'اطلب من الفريق تأجيل نصف رواتب القادة مقابل حصة منك',
        gate: { tone: 'honor', min: 3 },
        result: 'لم يكن طلبًا بل عقدًا بين أناس يعرف بعضهم بعضًا: أجّل كل منهم نصف راتبه شهرين، وتنازلت أنت عن حصة صغيرة لهم. لم يغادر أحد. من بنيت ثقتهم عبر السنتين وقفوا معك حين كانت العاصفة تتطلب أغلى ما يملك الناس: الصبر.',
        apply: (state) => ({ cash: 2500, morale: 6, reputation: 3, mental: -2 }),
      },
    ],
  },
  {
    id: 'legacy-question', weight: 2, minMonth: 20, bookTag: 'marketing',
    headline: 'صحفي تقني كبير يسألك: «ما قصة شركتك الحقيقية؟»',
    narrative: 'أشهر مراسل تقني في المنطقة يعد ملفًا عن الشركات التي نجت من الوادي، وطلب مقابلتك. سؤاله الأخير معروف مسبقًا: «ما الذي تريد أن يتذكره السوق عنك؟». إجابتك ستُطبع. ماذا تقول؟',
    choices: [
      {
        label: '«منتج يحل مشكلة حقيقية، والباقي ضجيج»',
        result: 'نُشرت المقابلة بعنوان: «المؤسس الذي لا يبيع أحلامًا». عملاء الأعمال الجادون وجدوا فيك صوتهم. السوق ملّ الخطب الرنانة، وصدقك المباشر صار ميزة تسويقية.',
        apply: (state) => ({ reputation: 5, mrr: Math.round(state.mrr * 0.05), pmf: 2 }),
      },
      {
        label: '«قصة ناس بنت شيئًا أكبر منها»',
        result: 'تحدثت عن فريقك لا عن نفسك، وسميتهم واحدًا واحدًا. المقال انتشر كقصة قيادة نادرة، وصندوقان تواصلا معك بعد النشر، وفريقك طبع المقال وعلّقه على الحائط.',
        apply: (state) => ({ reputation: 6, morale: 10, mental: 3 }),
      },
    ],
  },
  {
    id: 'own-data-breach', weight: 2, minMonth: 7, needsMrr: 800, needsDebt: 45, bookTag: 'product',
    headline: 'ثغرة في نظامك: بيانات عملائك مكشوفة منذ أسبوع',
    narrative: 'باحث أمني كتب لك بأدب: قاعدة بياناتك مفتوحة منذ أسبوع. لم يستغلها أحد على حد علمه، لكنه سينشر بعد 72 ساعة. أنت الآن بين محام يقول «لا تعلن شيئًا» وفريق يقول «قل الحقيقة». ماذا تفعل؟',
    choices: [
      {
        label: 'تفاوض مع الباحث: أغلق الثغرة سرًا وأعطه مكافأة',
        result: 'أغلقتها خلال ساعات ودفعت للباحث مكافأة ووعدًا بالتنويه. وافق على تأجيل النشر. القصة لم تخرج، لكنها تعيش الآن في ملف لا يعلم عنه عملاؤك. الأسرار تُدار؛ لا تُحذف.',
        apply: (state, rng) => { const leak = rng.chance(0.25); if (leak) state.flags.dirtySeed = 1; return { cash: -600, techDebt: -6, reputation: leak ? -3 : 0 }; },
      },
      {
        label: 'أجّل الإعلان حتى يكتمل التحقيق الداخلي',
        result: 'قررت أن تعرف الحجم قبل أن تتكلم. التحقيق استغرق أسبوعًا والباحث نشر قبلك. عملاؤك قرأوا الخبر من غيرك، وهذه أسوأ طريقة لسماعه. الصمت يبدو دفاعًا حتى يسبقك أحد.',
        apply: (state) => ({ mrr: -Math.round(state.mrr * 0.1), reputation: -5, techDebt: -4, mental: -4 }),
      },
      {
        label: 'اعلن بنفسك للجميع: ما حدث وما أصلحناه وما سنفعله',
        result: 'بريد واحد بصوتك لكل عميل، بلا لغة قانونية وبلا تجميل. بعضهم غضب وبعضهم غادر، والأغلبية كتبت لك: «أول مرة نرى مزودًا يقولها». أعلى كلفة عاجلة، وأقل كلفة طويلة.',
        apply: (state) => ({ mrr: -Math.round(state.mrr * 0.05), reputation: 5, techDebt: -8, mental: -3 }),
      },
      {
        label: 'اتصل بأكبر عشرة عملاء بنفسك قبل أن ينشر أحد',
        gate: { tone: 'honor', min: 2 },
        result: 'عشر مكالمات في ليلة واحدة، بلا نص. الاعتذار شخصي والخطة واضحة. لم يغادر أحد منهم، وثلاثة منهم طلبوا توسيع التعاقد. من يسمع صوتك في الأزمة لا يبحث عن غيرك بعدها.',
        apply: (state) => ({ mrr: Math.round(state.mrr * 0.03), reputation: 6, techDebt: -8, mental: -5, health: -3 }),
      },
    ],
  },
  {
    id: 'star-engineer', weight: 2, minMonth: 5, needsReputation: 40,
    headline: 'مهندس بارز يترك عملاقًا تقنيًا ويبحث عن تحدٍ حقيقي',
    narratives: [
      'مهندس عشرة سنوات في شركة عالمية كتب تدوينة: «سئمت صيانة البيروقراطية، أريد أن أبني شيئًا يهمه أحد». سمع باسمك في السوق. متاح للتوظيف هذا الشهر في سوق العمل — لن يظل متاحًا طويلًا.',
    ],
    apply(state) {
      state.flags.starCandidate = 1;
      return {};
    },
  },
  {
    id: 'key-client-threat', weight: 2, minMonth: 5, needsMrr: 1000, needsDebt: 60, bookTag: 'product',
    headline: 'أكبر عملائك يهدد بالرحيل: «الخدمة تتدهور»',
    narrative: 'عميلك الأكبر استدعاك لاجتماع «تقييم العلاقة»، وهذه تسمية مهذبة للإنذار الأخير. الأعطال المتكررة كلفت فريقه ساعات، ومدير العمليات عندهم يعرض عليه بديلك كل أسبوع. كيف تنقذ الحساب؟',
    choices: [
      {
        label: 'فريق إنقاذ: أسبوع إصلاح مخصص له',
        result: 'حشدت المطورين أسبوعًا كاملًا لأعطاله هو تحديدًا. العميل لاحظ الفرق قبل نهاية الأسبوع، وبقي، وقصة إنقاذه صارت أقوى مرجع بيع عندك. الحسابات الكبيرة لا تُحفظ بالعقود؛ تُحفظ بالاستجابة.',
        apply: (state) => ({ techDebt: -10, mrr: -Math.round(state.mrr * 0.03), reputation: 4, health: -3 }),
      },
      {
        label: 'اعرض خصمًا اعتذاريًا وتمنَّ الأفضل',
        result: 'خصم 20% أشعر العميل بالتقدير مؤقتًا، لكن الأعطال بقيت كما هي. أجّلت الرحيل، لم تمنعه. الخصومات لا تصلح الخدمة؛ تخفض سعر خدمة سيئة فقط.',
        apply: (state) => ({ mrr: -Math.round(state.mrr * 0.12), reputation: -2 }),
      },
      {
        label: 'اطلب اجتماعًا مع مديرهم التنفيذي واعرض شراكة حقيقية',
        result: 'تجاوزت مدير العمليات بأدب وجلست مع صاحب القرار. عرضت عليه مقعدًا في خارطة المنتج مقابل عقد أطول. خرجت بعقد سنوي بدل شهري وبوعد صعب: ميزاتهم أولًا. الحساب الكبير يبقى عندما يشعر أنه شريك لا مورّد.',
        apply: (state) => ({ mrr: Math.round(state.mrr * 0.04), techDebt: 5, reputation: 2, mental: -3 }),
      },
      {
        label: 'ضع الشروط على الطاولة: «إما عقد عادل أو نفترق»',
        gate: { tone: 'smart', min: 2 },
        result: 'قرأت أرقام العلاقة قبل الاجتماع: تكلفة خدمتهم أعلى مما يدفعون. فرضت تسعيرًا جديدًا وسقفًا للطلبات الخاصة. فاجأهم الحزم وقبلوا لأن بديلك الحقيقي لا وجود له. من يعرف قيمته يفاوض من موقع قوة.',
        apply: (state) => ({ mrr: Math.round(state.mrr * 0.08), reputation: 3, techDebt: -4 }),
      },
    ],
  },
  {
    id: 'cofounder-wants-out', weight: 2, minMonth: 4, bookTag: 'team',
    headline: 'شريكك المؤسس يطلب لقاءً «جادًا» في المقهى',
    narrative: 'جلس أمامك وطلب قهوة لم يشربها. عرض عليه أحدهم راتبًا ثابتًا في شركة كبيرة، وأخبرك أنه متعب من اللايقين. لا يريد الخروج كخائن، ويريد أن يعرف رأيك قبل أن يقرر.',
    choices: [
      {
        label: 'اقترح أسهمًا مقيدة بجدول استحقاق وابقَ معًا',
        result: 'عرضت عليه إعادة هيكلة: أسهم تُستحق على سنتين، مقابل أن يبقى. بقي، وصار أكثر التزامًا لأن الباب لم يعد مفتوحًا بلا ثمن. كلفك جزءًا من حصتك، واشتريت به عقلًا في الشركة.',
        apply: (state) => ({ morale: 3, mental: -2, pmf: 1 }),
      },
      {
        label: 'اتركه يذهب بود واحتفظ بالعلاقة',
        result: 'صافحته وتمنيت له التوفيق. خرج بلا ضغينة، وترك وراءه مهام معلقة أخذتها على كتفيك. الوداع الكريم لا يملأ كرسيًا فارغًا، لكنه يحفظ بابًا قد تحتاجه لاحقًا.',
        apply: (state) => ({ mental: -5, techDebt: 4, reputation: 2 }),
      },
      {
        label: 'اضغط عليه: «إن خرجت الآن فقد خنتنا»',
        result: 'نجح الضغط يومين ثم انقلب. بقي بجسده وغاب بعقله، وسرّب لفريقك أنك لا تحتمل الصراحة. الإكراه يشتري حضورًا لا التزامًا.',
        apply: (state) => ({ morale: -4, mental: -3, reputation: -2 }),
      },
    ],
  },
  {
    id: 'payment-gateway-freeze', weight: 2, minMonth: 3, bookTag: 'runway',
    headline: 'بوابة الدفع تجمّد حسابك «للمراجعة»',
    narrative: 'وصلك بريد آلي من ثلاثة أسطر: نشاط غير معتاد، الحساب مجمّد حتى إشعار آخر. ما فيه بشر يرد على الهاتف. إيرادك الشهري عالق، ورواتب الفريق تستحق بعد عشرة أيام.',
    choices: [
      {
        label: 'قدّم كل المستندات اليوم وتابع يوميًا',
        result: 'جمعت العقد والفواتير وهوية الشركة في ملف واحد وأرسلته، ثم تابعت كل صباح. رُفع التجميد بعد تسعة أيام. الطريقة المنظمة أنقذتك من أسبوع آخر، لكن الشهر ضاع نصفه.',
        apply: (state) => ({ cash: -Math.round(300 + state.mrr * 0.08), mental: -4 }),
      },
      {
        label: 'افتح بوابة بديلة بسرعة وانقل العملاء',
        result: 'اشتغلت ليلتين لربط بوابة ثانية. العملاء الجدد دخلوا بسلاسة، والقدامى تأخر بعضهم في التحديث. تنويع مصدر التحصيل كلّفك جهدًا الآن ووفّر عليك الذعر لاحقًا.',
        apply: (state) => ({ techDebt: 5, mrr: -Math.round(state.mrr * 0.04), health: -2 }),
      },
      {
        label: 'اقترض من العائلة لتغطية الرواتب',
        result: 'اتصلت بخالك وجاء الحوالة في اليوم نفسه. الرواتب وصلت في موعدها والفريق لم يعرف شيئًا. الدين العائلي أسرع تمويل في العالم وأثقله.',
        apply: (state) => ({ cash: 4000, mental: -6, reputation: 1 }),
      },
    ],
  },
  {
    id: 'influencer-mention', weight: 2, minMonth: 3, bookTag: 'marketing',
    headline: 'مؤثر معروف يذكر منتجك بعفوية في بث مباشر',
    narrative: 'لم تدفع له. ذكر اسم منتجك في عشر ثوانٍ بين فقرتين، وبعد دقائق صار سيرفرك يلهث. الحركة تتضاعف، والتعليقات نصفها حماس ونصفها «لا يعمل». لديك ساعة قبل أن يمر الأمر.',
    choices: [
      {
        label: 'ضاعف السيرفرات الآن وانشر رسالة ترحيب',
        result: 'دفعت ثمن سيرفرات إضافية لليلة واحدة ونشرت رسالة صادقة: «أنتم أكثر مما توقعنا». ثبتت نسبة منهم. الفرصة تُشترى بالمال في ساعتها الأولى فقط.',
        apply: (state) => ({ cash: -Math.round(400 + state.mrr * 0.03), mrr: Math.round(Math.max(150, state.mrr * 0.1)), pmf: 2 }),
      },
      {
        label: 'اترك النظام كما هو وانتظر استقرار الحركة',
        result: 'سقط الموقع مرتين في الذروة، وكتب من زاروه «لا يعمل» تحت مقطع المؤثر نفسه. الفرصة مرت ولم تترك أثرًا إلا في سجلات الخطأ.',
        apply: (state) => ({ reputation: -3, pmf: -1 }),
      },
    ],
  },
  {
    id: 'key-engineer-burnout', weight: 2, minMonth: 5, bookTag: 'team',
    headline: 'أفضل مهندسيك يرسل رسالة في الثالثة فجرًا: «ما عدت أستطيع»',
    narrative: 'لم يطلب زيادة ولا إجازة. كتب فقط أنه لم يعد يشعر بشيء تجاه ما يبنيه. الإصدار القادم قائم على عمله، وأنت تعرف أن الصمت الآن هو أخطر ما يمكن أن تفعله.',
    choices: [
      {
        label: 'أوقف الإصدار أسبوعًا واجعله يرتاح فعلًا',
        result: 'أخبرته أن الإصدار ينتظر، وأن عليه أن يختفي أسبوعًا. عاد أهدأ وأبطأ قليلًا، ولم ينس أنك اخترته على الجدول. الولاء الحقيقي يُبنى حين تدفع ثمن راحته.',
        apply: (state) => ({ morale: 4, techDebt: 3, pmf: -1, mental: 2 }),
      },
      {
        label: 'اعرض عليه علاوة مقابل إنهاء الإصدار',
        result: 'قبل العلاوة وأنهى الإصدار وهو يعمل كآلة. بعد شهر استقال دون أن يشرح. المال يشتري ساعات العمل، لا يرمم الشعور بالمعنى.',
        apply: (state) => ({ cash: -1500, pmf: 1, morale: -3 }),
      },
      {
        label: 'وزّع مهامه على الفريق وغيّر دوره لاحقًا',
        result: 'قسّمت ما عليه بين ثلاثة، فتأخر الجميع قليلًا ولم ينهَر أحد. اكتشفت أن نظامك بلا نقطة فشل واحدة أفضل مما ظننت.',
        apply: (state) => ({ techDebt: 2, morale: 1, mental: -2 }),
      },
    ],
  },
  {
    id: 'bank-loan-offer', weight: 2, minMonth: 6, bookTag: 'runway',
    headline: 'بنك محلي يعرض عليك قرضًا لشركات ناشئة بضمان شخصي',
    narrative: 'مدير الفرع ابتسم وهو يقدم الورق: سيولة فورية بفائدة معقولة، والضمان بيتك العائلي. لا تخفيف للحصص ولا مستثمرين يسألون. الفاتورة تأتي كل شهر مهما حدث.',
    choices: [
      {
        label: 'اقبل القرض الصغير فقط',
        result: 'أخذت ثلث المبلغ المعروض، ووضعت الدفعات في جدول لا يخنقك. تنفست سيولة، وصار عندك التزام ثابت يطل كل أول شهر. الدين سلاح، ويصيب حامله أيضًا.',
        apply: (state) => { state.flags.loanBurden = (state.flags.loanBurden || 0) + 1; return { cash: 8000, mental: -3 }; },
      },
      {
        label: 'ارفض واحمِ بيتك',
        result: 'شكرته وخرجت بلا قرض. لن تُرهن عائلتك على فرضية لم تثبت بعد. الخزينة بقيت ضيقة، ونومك بقي أهدأ.',
        apply: (state) => ({ mental: 3, reputation: 1 }),
      },
    ],
  },
  {
    id: 'viral-bad-review', weight: 2, minMonth: 4, bookTag: 'product',
    headline: 'مراجعة غاضبة عنك تنتشر وتتجاوز عشرة آلاف مشاركة',
    narrative: 'عميل أحرجته أخطاؤك، ونشر لقطات شاشة وفاتورة. بعض ما قاله مبالغ فيه، وبعضه صحيح بدرجة مؤلمة. المحامي عندك يقول لا ترد، والتسويق يقول رد فورًا.',
    choices: [
      {
        label: 'اعتذر علنًا وأصلح الخطأ وانشر الإصلاح',
        result: 'كتبت رسالة قصيرة بلا مبررات، واتصلت به شخصيًا، ثم نشرت ما غيّرته. الموجة انقلبت جزئيًا: صار اسمك مرتبطًا بالإصلاح لا بالخطأ.',
        apply: (state) => ({ reputation: 3, pmf: 2, mental: -3 }),
      },
      {
        label: 'رد بالأرقام والحقائق وأثبت مبالغاته',
        result: 'ردك كان دقيقًا ومنطقيًا. الجمهور قرأه تعاليًا. فزت بالحجة وخسرت الغرفة.',
        apply: (state) => ({ reputation: -5, mrr: -Math.round(state.mrr * 0.05) }),
      },
      {
        label: 'اتجاهل واترك العاصفة تمر',
        result: 'مرت العاصفة في أسبوعين، لكن كل من بحث عنك بعدها وجدها في أول النتائج. التجاهل ليس حيادًا، هو اختيار ذو أثر.',
        apply: (state) => ({ reputation: -3, pmf: -2 }),
      },
    ],
  },
];
CHAOS_EVENTS.push(...STORY_EVENTS);

// معدل الأحداث يُعدَّل من «مخرج القصة» (director) إن وُجد: دالة (state, event) => معامل وزن
let directorFn = null;
export function setDirector(fn) { directorFn = fn; }

// خيار مقيد بنبرة اللاعب المسجلة: لا يظهر إلا إذا بلغت النبرة الحد المطلوب
function filterGated(state, choices) {
  if (!choices) return choices;
  return choices.filter(c => !c.gate || ((state.stats.tones || {})[c.gate.tone] || 0) >= c.gate.min);
}

function eligible(state, e) {
  return state.month >= (e.minMonth || 1) &&
    (!e.needsStaff || state.employees.length > 0) &&
    (!e.needsDebt || state.techDebt >= e.needsDebt) &&
    (!e.needsMrr || state.mrr >= e.needsMrr) &&
    (!e.needsReputation || state.reputation >= e.needsReputation) &&
    (!e.needsFlag || state.flags[e.needsFlag]) &&
    (!e.when || e.when(state));
}

function weightedPick(pool, state, rng) {
  const w = (e) => e.weight * (e.stage > 1 ? 3 : 1) * (directorFn && !e.arc ? Math.max(0.1, directorFn(state, e)) : 1);
  const total = pool.reduce((s, e) => s + w(e), 0);
  let roll = rng.next() * total;
  let picked = pool[0];
  for (const e of pool) { roll -= w(e); if (roll <= 0) { picked = e; break; } }
  return picked;
}

export function rollChaos(state, rng) {
  if (state.month < 2) return null;
  // حلقات القصص أولًا: لو حلقة جاهزة فاحتمال ظهورها 40% كل شهر
  const storyPool = STORY_EVENTS.filter(e => eligible(state, e));
  let picked = null;
  if (storyPool.length && rng.chance(0.5)) picked = weightedPick(storyPool, state, rng);
  if (!picked) {
    const baseChance = Math.min(0.12 + state.month * 0.012, 0.34);
    if (!rng.chance(baseChance)) return null;
    const pool = CHAOS_EVENTS.filter(e => !e.arc && eligible(state, e));
    if (!pool.length) return null;
    picked = weightedPick(pool, state, rng);
  }

  // حدث بخيارات: يُبنى ويُعلّق بانتظار قرار اللاعب (لا يطبق شيئًا الآن)
  if (picked.choices || picked.buildChoices) {
    const seenKey = `seen:${picked.id}`;
    const seen = state.flags[seenKey] || 0;
    state.flags[seenKey] = seen + 1;
    const built = picked.buildChoices ? picked.buildChoices(state, rng, seen) : null;
    // حدث ديناميكي لم يجد ما يبنيه (مثلًا لا هدف للاصطياد): لا شيء يحدث هذا الشهر
    if (picked.buildChoices && (!built || !built.choices || !built.choices.length)) { state.flags[seenKey] = seen; return null; }
    let choices = built ? built.choices : picked.choices;
    let narrative = built ? built.narrative : picked.narrative;
    // نسخة التكرار: الأزمة الثانية من نفس النوع تتذكر اختيارك الأول
    if (seen > 0 && picked.variants && picked.variants[Math.min(seen - 1, picked.variants.length - 1)]) {
      const v = picked.variants[Math.min(seen - 1, picked.variants.length - 1)];
      if (!built) { choices = v.choices || choices; narrative = v.narrative || narrative; }
    }
    choices = filterGated(state, choices);
    if (choices && choices.length) {
      return {
        id: picked.id, headline: picked.headline, narrative,
        choices: choices.map(c => ({ label: c.label })),
        pending: true,
      };
    }
  }

  // حدث مباشر (العواقب أو البشائر)
  if (typeof picked.apply !== 'function') return null;
  state.flags[`seen:${picked.id}`] = (state.flags[`seen:${picked.id}`] || 0) + 1;
  const deltas = picked.apply(state, rng) || {};
  const narrative = rng.pick(picked.narratives || [picked.narrative]);
  return { id: picked.id, headline: picked.headline, narrative, deltas };
}

// تخفيف الأزمات بالكتب المجموعة: لو للاعب كتاب وسمه يطابق وسم الحدث، تخف الخسائر 40%.
// يعيد { deltas, bookId }
import { BOOKS } from './books.js';
export function mitigateWithBooks(state, bookTag, deltas) {
  if (!bookTag) return { deltas, bookId: null };
  const owned = new Set(state.booksCollected || []);
  const book = BOOKS.find(b => owned.has(b.id) && b.tags.includes(bookTag));
  if (!book) return { deltas, bookId: null };
  const soft = {};
  for (const [k, v] of Object.entries(deltas)) {
    if (typeof v !== 'number' || k.startsWith('_')) { soft[k] = v; continue; }
    soft[k] = v < 0 ? Math.round(v * 0.6) : v;
  }
  return { deltas: soft, bookId: book.id };
}

// تطبيق خيار اللاعب في أزمة معلقة. يعيد { deltas, result }.
export function resolveCrisisChoice(state, rng, crisisId, choiceIdx) {
  const ev = CHAOS_EVENTS.find(e => e.id === crisisId);
  if (!ev) return null;
  // seen كانت تُحتسب عند عرض الأزمة؛ استخدم القيمة نفسها ليبقى الحسم مطابقًا للعرض
  const seen = Math.max(0, (state.flags[`seen:${ev.id}`] || 1) - 1);
  const built = ev.buildChoices ? ev.buildChoices(state, rng, seen) : null;
  let choices = built ? built.choices : ev.choices;
  if (!built && seen > 0 && ev.variants && ev.variants[Math.min(seen - 1, ev.variants.length - 1)]) {
    choices = ev.variants[Math.min(seen - 1, ev.variants.length - 1)].choices || choices;
  }
  choices = filterGated(state, choices);
  const pick = choices && choices[choiceIdx];
  if (!pick) return null;
  const deltas = pick.apply(state, rng) || {};
  return { deltas, result: pick.result };
}
