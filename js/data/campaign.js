// حملة «الوادي يتذكر»: أربع شخصيات خيالية تعود عبر التشغيلات. الفصل 1 (تعارف) والفصل 2 (عودة بحسب ما فعلته).
// الحالات: trusted (تعاملت بعدل)، used (استغللت أو استُغلّ)، betrayed (نقضت اتفاقًا)، saved (حميتها بكلفة)، unmet.
// قابل للعكس: احذف CAMPAIGN_EVENTS من events.js. لا شيء هنا يمس لوحة الصدارة، وكل بطاقة فيها مخرج إنساني.
import { activeLegacy } from '../engine/legacy.js';
const pct = (n, p) => Math.round(n * p);
const E = (id, minMonth, weight, headline, narrative, choices, extra = {}) => ({ id, minMonth, weight, headline, narrative, choices, camp: true, ...extra });
const camp = (s) => (s.flags.camp = s.flags.camp || { salma: 'unmet', tariq: 'unmet', rania: 'unmet', amin: 'unmet' });
const set = (s, who, st, id) => { camp(s)[who] = st; s.flags['done:' + id] = 1; };
// حالة الشخصية: ما فعلته في هذا التشغيل أولًا، ثم ما تتذكره الذاكرة من التشغيلات السابقة.
export const standing = (s, who) => { const c = camp(s)[who]; return c !== 'unmet' ? c : (activeLegacy().chars[who] || 'unmet'); };
const good = (st) => st === 'trusted' || st === 'saved';
const once = (id, fn) => (s) => !s.flags['done:' + id] && (!fn || fn(s));
// تعارف الفصل 1 يظهر فقط لمن لا تعرفه الذاكرة بعد؛ من تعرفه يعود في الفصل 2 مباشرة.
const fresh = (who) => () => activeLegacy().chars[who] === 'unmet';
// بطاقة العودة: النص يتغير بحسب الحالة، والمكافأة والعقوبة تكبران مع الذاكرة.
const back = (id, who, minMonth, headline, byState, choices) => E(id, minMonth, 6, headline, byState.unmet, choices, {
  when: once(id, (s) => standing(s, who) !== 'unmet' || (s.flags['done:camp-' + who + '-1'])),
  buildChoices: (s) => ({ narrative: byState[standing(s, who)] || byState.unmet, choices }),
});

export const CAMPAIGN_EVENTS = [
  // ---------- الفصل 1: التعارف ----------
  E('camp-salma-1', 4, 6, 'سلمى تعمل ليالي كاملة ولا تشتكي',
    'أول موظفة عندك تسلّم قبل الموعد كل مرة. لاحظتَ أنها لم تأخذ يوم راحة منذ شهرين، ولم تطلب شيئًا. الفريق يراقب كيف ستتصرف.',
    [
      { label: 'قدّرها علنًا واعرض عليها حصة صغيرة', tags: 'cash↓ morale↑', result: 'قلتَ اسمها أمام الجميع وكتبتَ الحصة في ورقة. ابتسمت قليلًا وقالت: لن أنسى هذا.', apply: (s) => { set(s, 'salma', 'trusted', 'camp-salma-1'); return { cash: -2500, morale: 5, reputation: 1 }; } },
      { label: 'خذ الفضل في العرض القادم وأبقها في الظل', tags: 'cash↑ morale↓ risk!', result: 'نجح العرض باسمك. هي صمتت، لكن الفريق رأى.', apply: (s) => { set(s, 'salma', 'used', 'camp-salma-1'); return { cash: 5000, morale: -5, reputation: -1 }; } },
      { label: 'أجبرها على أسبوع راحة وغطِّ عملها بنفسك', tags: 'mental↓ cash↓ morale↑', result: 'غضبت ثم نامت أربعة عشر ساعة. عادت أهدأ، وأنت أنهكت نفسك قليلًا.', apply: (s) => { set(s, 'salma', 'saved', 'camp-salma-1'); return { mental: -3, cash: -3000, morale: 4 }; } },
    ], { needsStaff: true, when: (s) => once('camp-salma-1')(s) && fresh('salma')() }),
  E('camp-tariq-1', 7, 6, 'طارق يعرض مالًا بشروطين مختلفين',
    'مستثمر هادئ اسمه طارق قرأ أرقامك. يقدّم لك ورقتين: واحدة صغيرة بشروط نظيفة، وأخرى أكبر بكثير بحق مراجعة كل قرار. قال إنه سيحترم أيًّا اخترت.',
    [
      { label: 'خذ الورقة الصغيرة النظيفة', tags: 'cash↑ reputation↑', result: 'صافحك وكتب شيكًا أصغر. «الصغير الذي يُوفى به يكبر»، قال.', apply: (s) => { set(s, 'tariq', 'trusted', 'camp-tariq-1'); return { cash: 40000, reputation: 2 }; } },
      { label: 'خذ الورقة الكبيرة وتحمّل المراجعة', tags: 'cash↑↑ mental↓ risk!', result: 'المال كثير ووصل بسرعة. وأول اجتماع بعده فهمتَ أن لكل ريال ثمنًا في الجدول.', apply: (s) => { set(s, 'tariq', 'used', 'camp-tariq-1'); return { cash: 90000, mental: -4, pmf: 1 }; } },
      { label: 'اشكره وأكمل بلا مستثمر', tags: 'pmf↑ cash±', result: 'لم يغضب. قال إن بابه يبقى مفتوحًا ولن يضغط.', apply: (s) => { s.flags['done:camp-tariq-1'] = 1; return { pmf: 2, mental: 1 }; } },
    ], { when: once('camp-tariq-1', (s) => s.cash < 900000 && fresh('tariq')()) }),
  E('camp-rania-1', 9, 6, 'صحفية تسأل الأسئلة الصعبة',
    'رانيا تكتب عن شركات المرآب. سألتك سؤالًا مباشرًا عن مشكلة لم تعلنها: لماذا غادر أحد الموظفين؟ ستنشر بكل حال، والسؤال هل تجيب.',
    [
      { label: 'أجب بصدق وأذكر أخطاءك', tags: 'reputation↑ mental↑', result: 'كتبت كل شيء بإنصاف. ظهرتَ إنسانًا يتعلم، لا واجهة لامعة.', apply: (s) => { set(s, 'rania', 'trusted', 'camp-rania-1'); return { reputation: 3, mental: 2, pmf: 1 }; } },
      { label: 'قدّم رواية مصقولة تتجنب السؤال', tags: 'reputation↑ risk!', result: 'نُشرت القصة لامعة. وهي كتبت في هامش دفترها كلمة لم تقرأها.', apply: (s) => { set(s, 'rania', 'used', 'camp-rania-1'); return { reputation: 2, mrr: pct(s.mrr, 0.01) }; } },
      { label: 'اعتذر بأدب عن المقابلة', tags: 'reputation±', result: 'كتبت عنك فقرة قصيرة. لا ضرر ولا فائدة، والباب مفتوح.', apply: (s) => { s.flags['done:camp-rania-1'] = 1; return { reputation: 0 }; } },
    ], { when: once('camp-rania-1', (s) => s.reputation >= 25 && fresh('rania')()) }),
  E('camp-amin-1', 11, 6, 'أمين، صديق الطفولة، يطلب مكانًا بجانبك',
    'أمين فقد عمله ويرى فيك فرصته. مهارته متوسطة، لكنه صادق ويعرفك منذ كنتما صغيرين. لا أحد في الفريق يعرف إن كان وجوده سيساعد أو سيربك.',
    [
      { label: 'وظّفه بعقد تجريبي واضح لثلاثة أشهر', tags: 'cash↓ morale↑', result: 'قبل بالشروط. في الشهر الثالث ثبّتّه بعد أن عرف كل واحد ما له وما عليه.', apply: (s) => { set(s, 'amin', 'trusted', 'camp-amin-1'); return { cash: -5000, morale: 2, pmf: 1 }; } },
      { label: 'وظّفه بأمان كامل وحصة كبيرة بدافع الوفاء', tags: 'cash↓↓ morale↓ risk!', result: 'فرح كثيرًا. وبدأ بعض الزملاء يسألون لماذا؟', apply: (s) => { set(s, 'amin', 'saved', 'camp-amin-1'); return { cash: -6000, morale: -3, mental: 3 }; } },
      { label: 'اعتذر وقل له إن الشركة لا تناسب صداقتكما', tags: 'mental↓ reputation±', result: 'فهم، أو قال إنه فهم. صمتٌ بينكما تعرف أنه سيطول.', apply: (s) => { set(s, 'amin', 'betrayed', 'camp-amin-1'); return { mental: -4 }; } },
    ], { when: once('camp-amin-1', (s) => s.cash > 15000 && fresh('amin')()) }),

  // ---------- الفصل 2: الوادي يتذكر ----------
  back('camp-salma-2', 'salma', 15, 'سلمى تعود بسؤال',
    {
      unmet: 'سلمى، موظفة قديمة، تطرق بابك. لا تعرفان بعضكما جيدًا بعد.',
      trusted: 'سلمى تعرض أن تقود فريقًا صغيرًا. تقول إنها تذكر من قدّرها حين لم يكن ذلك سهلًا. وجودها يرفع الفريق، وتطلب مقابلًا عادلًا.',
      used: 'سلمى تدخل مكتبك بملف مرتب: عرض عمل من شركة أخرى. تقول بهدوء إنها تذكر من أخذ الفضل. لا تهديد في صوتها، فقط حسابات.',
      saved: 'سلمى لم تنسَ الأسبوع الذي أنقذتها فيه من الإنهاك. عرضت أن تبقى بلا زيادة، وأنت تعرف أن هذا غير عادل لها.',
      betrayed: 'سلمى ترسل رسالة قصيرة: تريد أن تعرف هل الشركة ما زالت تحفظ ما تقول.',
    },
    [
      { label: 'ارفع راتبها وامنحها قيادة فريق', tags: 'cash↓ morale↑ pmf↑', result: 'اشتغل الفريق بروح أعلى. من يُقدَّر يُقدِّر.', apply: (s) => { const st = standing(s, 'salma'); set(s, 'salma', 'trusted', 'camp-salma-2'); return { cash: -(good(st) ? 5000 : 11000), morale: good(st) ? 7 : 4, pmf: 2 }; } },
      { label: 'وعدها بخطة واضحة وحافظ على الراتب', tags: 'morale± mental±', result: 'قبلت بنصف رضا. الوعد بلا تنفيذ دين مؤجل.', apply: (s) => { s.flags['done:camp-salma-2'] = 1; return { morale: standing(s, 'salma') === 'used' ? -4 : 1, mental: -1 }; } },
      { label: 'دعها ترحل بكرامة وابنِ بديلًا', tags: 'pmf↓ techDebt↑', result: 'رحلت بسلام وأخذت معها فهمًا لا يُكتب في وثيقة.', apply: (s) => { set(s, 'salma', standing(s, 'salma') === 'used' ? 'betrayed' : 'unmet', 'camp-salma-2'); return { pmf: -2, techDebt: 4, morale: -2 }; } },
    ]),
  back('camp-tariq-2', 'tariq', 17, 'طارق يتصل بك',
    {
      unmet: 'طارق، مستثمر تعرفه من بعيد، يسأل إن كنت تبحث عن تمويل.',
      trusted: 'طارق يتصل: يعرض جولة بشروط أنظف من السوق «لأنك وفيت بالمرة الماضية».',
      used: 'طارق يذكّرك بحقه في مراجعة القرارات. لديه ملاحظة على إنفاقك، وبنبرة ودّية تعرف أنها ليست ودّية.',
      saved: 'طارق يذكر أنك أبقيته على اطلاع حين كان الأمر مؤلمًا. يعرض خط ائتمان بلا شروط ثقيلة.',
      betrayed: 'طارق لا يتصل. وصلتك رسالة قصيرة من مكتبه: يفضّل ألا تتواصلوا حتى تتضح الأمور.',
    },
    [
      { label: 'اقبل العرض وأعطه قراءة كاملة للأرقام', tags: 'cash↑ reputation↑', result: 'قرأ الأرقام كلها وسكت قليلًا ثم قال: حسنًا. فتح الباب.', apply: (s) => { const st = standing(s, 'tariq'); set(s, 'tariq', 'trusted', 'camp-tariq-2'); return { cash: good(st) ? 70000 : 35000, reputation: 2 }; } },
      { label: 'ارفض بأدب وحافظ على استقلالك', tags: 'mental↑ cash±', result: 'قلت لا وبقيت واقفًا. بعض الأبواب تبقى مفتوحة لأنها لم تُغلق بقوة.', apply: (s) => { s.flags['done:camp-tariq-2'] = 1; return { mental: 2, pmf: 1 }; } },
      { label: 'استخدم عرضه ورقة مساومة مع غيره', tags: 'cash↑ risk!', result: 'نجحت المساومة جزئيًا. وصل الخبر إليه قبل أن تخبره أنت.', apply: (s) => { set(s, 'tariq', 'betrayed', 'camp-tariq-2'); return { cash: 20000, reputation: -3, mental: -2 }; } },
    ]),
  back('camp-rania-2', 'rania', 19, 'رانيا تكتب عن الشركات الصاعدة',
    {
      unmet: 'رانيا تعدّ مقالًا عن شركات المرحلة الثانية وتطلب لقاءً.',
      trusted: 'رانيا تعود لأنك أجبت بصدق قبل ذلك. تعدّ مقالًا طويلًا وتريد رأيك في ما يتعلمه المؤسسون.',
      used: 'رانيا تعود بأسئلة أدق. تقول إنها تحققت من أرقام قلتَها قبل أشهر، وتريد توضيحًا.',
      saved: 'رانيا تذكر أنك حميتها من ضغط الاستغلال في مرة. تعرض أن تسمعك بلا تسجيل أولًا.',
      betrayed: 'رانيا تنشر سطورًا قصيرة بحذر عن الشركات التي لا تفي بالوعود، دون أن تسمّيك.',
    },
    [
      { label: 'أجب بالتفصيل واعترف بما أخطأت فيه', tags: 'reputation↑ mental↑', result: 'خرج المقال هادئًا ومنصفًا. الصدق يتراكم كالفائدة.', apply: (s) => { const st = standing(s, 'rania'); set(s, 'rania', 'trusted', 'camp-rania-2'); return { reputation: good(st) ? 5 : 3, mental: 2 }; } },
      { label: 'اطلب مراجعة النص قبل النشر', tags: 'reputation± risk!', result: 'رفضت بلطف: الاتفاق لا يشمل ذلك. احترمتك أقل قليلًا.', apply: (s) => { s.flags['done:camp-rania-2'] = 1; return { reputation: -1 }; } },
      { label: 'تجاهل الرسالة', tags: 'reputation↓', result: 'كتبت المقال بدونك. لم تكن فيه، وهذا بحد ذاته قول.', apply: (s) => { set(s, 'rania', standing(s, 'rania') === 'used' ? 'betrayed' : 'unmet', 'camp-rania-2'); return { reputation: -2 }; } },
    ]),
  back('camp-amin-2', 'amin', 21, 'أمين يعود بعد غياب',
    {
      unmet: 'أمين يمرّ بالمكتب مصادفة ويقول إن الأمور تغيرت.',
      trusted: 'أمين يعرض أن يتولى ملف الدعم. أداؤه تحسن، ويطلب أن يُقيَّم كما يُقيَّم الجميع.',
      used: 'أمين يتساءل بهدوء عن حصته وعن وعود قيلت له بسرعة.',
      saved: 'أمين يعترف بأن وجوده أثقل عليك مما قال. يعرض أن يغيّر دوره ليخدم الشركة فعلًا.',
      betrayed: 'أمين يمرّ بلا موعد. لا يطلب شيئًا. يقول إنه فقط أراد أن يرى المكان الذي لم يدخله.',
    },
    [
      { label: 'ادعه لحديث صريح وأعد تعريف دوره', tags: 'mental↑ morale↑', result: 'تحدثتما ساعتين وخرجتما بخطة. صداقة يُعاد بناؤها بالعقود والصدق معًا.', apply: (s) => { set(s, 'amin', 'trusted', 'camp-amin-2'); return { mental: 3, morale: 3, cash: -2000 }; } },
      { label: 'اعرض عليه تعويضًا عادلًا ووداعًا محترمًا', tags: 'cash↓ mental±', result: 'قبل التعويض وصافحك. انتهى الأمر بنظافة لا بدفء.', apply: (s) => { set(s, 'amin', 'saved', 'camp-amin-2'); return { cash: -8000, mental: 1 }; } },
      { label: 'أجّل الحديث لوقت أنسب', tags: 'mental↓', result: 'ما لم يُقل يُسدد لاحقًا بفائدة.', apply: (s) => { s.flags['done:camp-amin-2'] = 1; return { mental: -2 }; } },
    ]),
  // ---------- الفصل 3: التقاء الطرق ----------
  E('camp-collide-1', 26, 6, 'صفقة طارق تحتاج صمت سلمى',
    'مستثمر اسمه طارق جاهز لجولة كبيرة، لكن بندًا فيها يعني تسريح فريق تقوده سلمى أو إسكات اعتراضها علنًا. ما بينك وبين كل منهما من ذاكرة سيُحسب هنا، وما لم يكن بينكما شيء بعد سيبدأ من هذا القرار.',
    [
      { label: 'فاوض على حماية الفريق ولو بمال أقل', tags: 'cash↓ morale↑ reputation↑', result: 'تأخر التمويل وتقلّص. سلمى عرفت وقالت كلمتين فقط: شكرًا. وطارق احترم الحدّ الذي وضعته.', apply: (s) => { set(s, 'salma', 'saved', 'camp-collide-1'); if (standing(s, 'tariq') !== 'unmet') set(s, 'tariq', good(standing(s, 'tariq')) ? 'trusted' : 'used', 'camp-collide-1'); return { cash: 20000, morale: 6, reputation: 3, pmf: 1 }; } },
      { label: 'اقبل الصفقة كاملة وسرّح الفريق بتعويض عادل', tags: 'cash↑↑ morale↓↓ risk!', result: 'وصل المال بسرعة، ورحل الفريق بتعويض محترم. سلمى لم تعلّق. وجه المكتب تغيّر.', apply: (s) => { set(s, 'salma', 'betrayed', 'camp-collide-1'); return { cash: 110000, morale: -10, reputation: -3, mental: -3 }; } },
      { label: 'ارفض الجولة وابقَ بما تملك', tags: 'cash± mental↑', result: 'رفضت. الطريق أبطأ لكنه طريقك. طارق قال إن بابه مفتوح، وهذه المرة صدّقته.', apply: (s) => { s.flags['done:camp-collide-1'] = 1; return { mental: 3, pmf: 2, morale: 3 }; } },
    ], { when: once('camp-collide-1', (s) => (standing(s, 'tariq') !== 'unmet' || standing(s, 'salma') !== 'unmet')) }),
  E('camp-collide-2', 30, 6, 'مقال رانيا يلمس قصة أمين',
    'رانيا، الصحفية، تكتب عن الصداقة والمال في الشركات الصغيرة، وفي مسودتها قصة تشبه قصتك مع صديقك أمين. أرسلت لك الفقرة لتتأكد من الوقائع فقط. القرار لك: ماذا ستقول، ولمن أولًا.',
    [
      { label: 'اتصل بأمين أولًا ثم أكّد الوقائع لرانيا', tags: 'mental↑ reputation↑', result: 'تحدثتما قبل النشر. القصة خرجت صادقة ومنصفة، وأمين شكرك لأنك لم تفاجئه.', apply: (s) => { set(s, 'amin', 'trusted', 'camp-collide-2'); set(s, 'rania', 'trusted', 'camp-collide-2'); return { mental: 3, reputation: 4 }; } },
      { label: 'أكّد الوقائع لرانيا بدقة دون إخبار أمين', tags: 'reputation↑ mental↓ risk!', result: 'خرجت القصة دقيقة. أمين قرأها من الصحيفة، وهذا ما أزعجه لا ما كُتب.', apply: (s) => { set(s, 'rania', 'trusted', 'camp-collide-2'); set(s, 'amin', 'betrayed', 'camp-collide-2'); return { reputation: 3, mental: -3 }; } },
      { label: 'اطلب حذف الفقرة', tags: 'reputation↓ mental±', result: 'حذفتها رانيا لكنها لاحظت ما طلبت. الصمت له ثمن أيضًا.', apply: (s) => { set(s, 'rania', 'used', 'camp-collide-2'); return { reputation: -2, mental: 1 }; } },
    ], { when: once('camp-collide-2', (s) => (standing(s, 'rania') !== 'unmet' || standing(s, 'amin') !== 'unmet')) }),

  // ---------- الفصل 4: الإرث ----------
  E('camp-epilogue', 46, 8, 'الوادي يتذكر',
    'تجلس وحدك في المكتب. أسماء أربعة تمرّ في بالك.',
    [
      { label: 'اكتب لكل واحد منهم رسالة شكر صادقة', tags: 'mental↑ reputation↑', result: 'كتبتها بيدك، قصيرة وصادقة. لم تنتظر ردًا، وجاء بعضها.', apply: (s) => { s.flags['done:camp-epilogue'] = 1; return { mental: 5, reputation: 3 }; } },
      { label: 'اترك الماضي خلفك وتابع العمل', tags: 'mental±', result: 'الشركة لا تتوقف. والوادي لا ينسى لكنه لا يطالب.', apply: (s) => { s.flags['done:camp-epilogue'] = 1; return { mental: 1 }; } },
      { label: 'خذ إجازة قصيرة مع من تحب', tags: 'mental↑↑ cash↓', result: 'ثلاثة أيام بلا هاتف. عدتَ أخف، وتعرف الآن ما الذي يستحق أن تحميه.', apply: (s) => { s.flags['done:camp-epilogue'] = 1; return { mental: 7, cash: -3000, health: 3 }; } },
    ], {
      chain: true,
      when: once('camp-epilogue', (s) => ['salma', 'tariq', 'rania', 'amin'].some(w => standing(s, w) !== 'unmet')),
      buildChoices: (s) => {
        const LM = { trusted: 'وثق بك', used: 'شعر أنك استعملته', betrayed: 'لم تفِ له', saved: 'حميتَه ذات مرة', unmet: 'لم تعرفه جيدًا' };
        const LF = { trusted: 'وثقت بك', used: 'شعرت أنك استعملتها', betrayed: 'لم تفِ لها', saved: 'حميتَها ذات مرة', unmet: 'لم تعرفها جيدًا' };
        const line = (w, n, f) => `${n}: ${(f ? LF : LM)[standing(s, w)]}.`;
        const narrative = 'تجلس وحدك في المكتب والأسماء تمرّ في بالك. ' + [line('salma', 'سلمى', true), line('tariq', 'طارق'), line('rania', 'رانيا', true), line('amin', 'أمين')].join(' ') + ' الوادي لا يحكم عليك، لكنه يتذكر.';
        return { narrative, choices: CAMPAIGN_EVENTS.find(e => e.id === 'camp-epilogue').choices };
      },
    }),
];
