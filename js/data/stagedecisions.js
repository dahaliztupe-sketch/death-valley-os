// V2 طور 5: قرارات تتغير بتغير المرحلة. كل مرحلة لها حوض قرارات خاص بها، والقائمة تدور شهريًا.
// لا تغيّر الاقتصاد العام: أرقام صغيرة موسومة كافتراض تصميمي، وتُقاس في tools/stage-balance.mjs.
// كل قرار: إما ينجح باحتمال يتأثر بحالة الشركة أو يفشل. السرد قاسٍ ولا يجامل.
const clampP = (p) => Math.max(0.15, Math.min(0.9, p));
function gamble(p, good, bad, tg, tb) {
  return (s, rng) => {
    const ok = rng.chance(clampP(typeof p === 'function' ? p(s) : p));
    return { deltas: ok ? good : bad, narrative: ok ? tg : tb, severity: ok ? 'good' : 'bad' };
  };
}
const sk = (s, k) => (s.founder && s.founder.skills && s.founder.skills[k]) || 4;
const emp = (s) => (s.employees || []).length;

export const STAGE_DECISIONS = {
  idea: [
    { id: 'sd_interviews', label: 'قابل 20 عميلًا محتملًا قبل أي كود', ico: '🗣', tags: 'pmf↑ health↓',
      alt: [{ when: (s) => s.pmf >= 35, label: 'قابل عشرة عملاء يدفعون فعلًا لا عشرين متحمسًا', tags: 'pmf↑ cash↓' }],
      want: (s) => s.pmf < 35 ? 30 : 8,
      run: gamble((s) => 0.5 + sk(s, 'sales') / 30, { pmf: 7, health: -3 }, { pmf: 3, mental: -2 },
        'عشرون محادثة. ثلاثة منهم قالوا نفس الجملة بنفس الغضب، وهذا هو المشكلة الحقيقية. بدأت تعرف ما تبنيه.',
        'عشرون محادثة مجاملة. الناس يقولون «فكرة ممتازة» ولا يدفعون. جمعت ثناءً لا معلومات.') },
    { id: 'sd_cofounder', label: 'وقّع اتفاقية مؤسسين وحصصًا مكتوبة', ico: '📝', tags: 'reputation↑ cash↓ mental↑',
      alt: [{ when: (s) => (s.employees || []).length > 0, label: 'حوّل أول موظف إلى شريك بحصص مكتوبة', tags: 'morale↑ reputation↑ cash↓' }],
      want: (s) => (s.decisionsLog || []).length < 6 ? 22 : 6,
      run: gamble(0.75, { cash: -400, mental: 6, reputation: 3 }, { cash: -400, mental: -2 },
        'ورقة واحدة وحصص واضحة ومدة استحقاق. الخلاف الذي كان سيأتي بعد سنتين قُتل الآن بتكلفة تافهة.',
        'المحامي طلب أتعابًا وقدّم نموذجًا عامًا لا يناسب وضعكم. دفعت وبقيت الأسئلة الصعبة معلقة.') },
    { id: 'sd_landing', label: 'ابنِ صفحة هبوط واشترِ إعلانًا بسيطًا', ico: '🧪', tags: 'pmf± cash↓',
      alt: [{ when: (s) => s.cash < 2500, label: 'اصنع صفحة الهبوط بيدك وبلا إعلان مدفوع', tags: 'pmf↑ cash↓' }],
      want: (s) => s.cash > 2000 ? 18 : 2,
      run: gamble(0.55, { pmf: 5, cash: -300, reputation: 1 }, { pmf: 0, cash: -300 },
        'مئتا زائر وأربعة وعشرون سجّلوا بريدهم. ليس إيرادًا، لكنه أول رقم صادق منذ بدأت.',
        'ألف نقرة وصفر تسجيلات. إما الرسالة خاطئة أو الفكرة. اعرف أيهما قبل أن تصرف أكثر.') },
    { id: 'sd_register', label: 'سجّل الشركة وافتح حسابًا بنكيًا', ico: '🏛', tags: 'cash↓ reputation↑',
      requires: (s) => !(s.flags && s.flags.registered),
      alt: [{ when: (s) => (s.reputation || 0) > 8, label: 'سجّل فرعًا للشركة في سوقك الثاني', tags: 'cash↓ reputation↑' }],
      want: (s) => (s.flags && s.flags.registered) ? 0 : 20,
      run: (s) => { s.flags = s.flags || {}; s.flags.registered = 1;
        return { deltas: { cash: -400, reputation: 3, mental: 4 }, severity: 'neutral',
          narrative: 'ختم وسجل تجاري وحساب باسم الشركة. صرت شركة على الورق. الورق لا يجلب عملاء، لكن غيابه يطرد المستثمر والعميل الكبير.' }; } },
  ],
  mvp: [
    { id: 'sd_ship_ugly', label: 'أطلق النسخة القبيحة اليوم', ico: '🚀', tags: 'pmf↑ techDebt↑ reputation↓',
      alt: [{ when: (s) => s.techDebt > 40, label: 'نظّف أسبوعًا ثم أطلق ما لديك نظيفًا', tags: 'techDebt↓ pmf↑' }],
      want: (s) => s.features.length < 2 ? 30 : 8,
      run: gamble((s) => 0.55 + sk(s, 'dev') / 40, { pmf: 5, techDebt: 5, mrr: 150 }, { pmf: 1, techDebt: 6, reputation: -3 },
        'خرجت بأخطاء وبخط سيئ. ومع ذلك دخل أول غريب وأنهى مهمته. من يستخدم نسخة قبيحة يثبت لك أن الحاجة حقيقية.',
        'خرجت قبل أن تعمل الأزرار. أول عشرة مستخدمين لم يعودوا. الاطلاق المبكر لا يعني الاطلاق الأعمى.') },
    { id: 'sd_beta', label: 'ادعُ 30 مستخدمًا تجريبيًا بالاسم', ico: '🎟', tags: 'pmf↑ mental↓',
      alt: [{ when: (s) => s.pmf > 45, label: 'ارفع التجربة إلى مئة مستخدم واختر عشرة مراجع', tags: 'pmf↑ reputation↑ mental↓' }],
      want: (s) => s.pmf < 45 ? 24 : 8,
      run: gamble(0.65, { pmf: 6, mental: -3 }, { pmf: 2, mental: -6 },
        'كتبت لهم واحدًا واحدًا. تسعة ردّوا، وستة كتبوا ملاحظات مؤلمة ومفيدة. هذه أرخص أبحاث سوق ستحصل عليها.',
        'ثلاثون دعوة، رد اثنان، ولم يفتح أحد التطبيق. الصمت أيضًا جواب، وهو لا يعجبك.') },
    { id: 'sd_core_flow', label: 'أصلح المسار الأساسي فقط وأجّل الباقي', ico: '🎯', tags: 'techDebt↓ pmf↑ health↓',
      want: (s) => s.techDebt > 35 ? 28 : 10,
      run: gamble(0.7, { techDebt: -8, pmf: 3, health: -3 }, { techDebt: -3, health: -5 },
        'قطعت عشر ميزات من الخطة وبقي مسار واحد يعمل بسلاسة. المستخدم لا يريد عشرة أشياء، يريد شيئًا واحدًا لا ينكسر.',
        'أصلحت المسار ثم اكتشفت أن الخلل الحقيقي في مكان آخر. أسبوع كامل ذهب ولم يلاحظ أحد.') },
    { id: 'sd_launch_post', label: 'انشر قصة الإطلاق في مجتمع مطورين', ico: '📰', tags: 'reputation↑ pmf± health↓',
      want: (s) => s.reputation < 10 ? 20 : 8,
      run: gamble(0.5, { reputation: 6, pmf: 3, mrr: 200, health: -2 }, { reputation: -1, health: -3 },
        'المنشور وصل إلى الصفحة الأولى ليوم واحد. مئات الزيارات وعشرات التسجيلات، وقليل منهم سيبقى.',
        'ثلاثة تعليقات، أحدها يقول إن الفكرة موجودة منذ سنوات. تعلمت أن تبحث عن المنافسين قبل أن تعلن.') },
  ],
  revenue: [
    { id: 'sd_charge_first', label: 'اطلب الدفع من أول مستخدمين', ico: '💵', tags: 'mrr↑ pmf± mental↓',
      alt: [{ when: (s) => (s.mrr || 0) > 500, label: 'ارفع سعر المشتركين الحاليين بلطف', tags: 'mrr↑ reputation↓' }],
      want: (s) => s.mrr < 1500 ? 30 : 6,
      run: gamble((s) => 0.5 + s.pmf / 200, { mrr: 400, pmf: 2, mental: -3 }, { mrr: 60, pmf: -3, mental: -6 },
        'ثلاثة من خمسة دفعوا دون جدال. الحاجز النفسي سقط: لديك الآن عملاء لا مجرد مستخدمين.',
        'قلت لهم إن النسخة المجانية انتهت. غادر نصفهم بصمت. الخوف من السؤال لم يكن مبالغًا فيه كليًا.') },
    { id: 'sd_pricing', label: 'اختبر ثلاث خطط سعرية', ico: '🏷', tags: 'mrr± pmf±',
      alt: [{ when: (s) => (s.employees || []).length >= 2, label: 'اختبر ثلاث خطط على ستين حسابًا مع الفريق', tags: 'mrr↑ pmf↑' }],
      want: (s) => s.mrr > 800 ? 22 : 8,
      run: gamble(0.6, { mrr: 500, pmf: 1 }, { mrr: -100, pmf: -2, mental: -3 },
        'الخطة الوسطى سحبت معظم الناس وتجاوزت توقعك بنسبة ثلث. السعر كان رسالة وليس رقمًا.',
        'ثلاث خطط أربكت العملاء. نصف الزوار لم يفهم الفرق وخرج. كثرة الخيارات تشلّ القرار.') },
    { id: 'sd_onboarding', label: 'أعد بناء أول خمس دقائق للمستخدم', ico: '🧭', tags: 'pmf↑ mrr↑ techDebt↑',
      want: (s) => s.pmf < 50 ? 24 : 10,
      run: gamble(0.65, { pmf: 4, mrr: 250, techDebt: 3 }, { pmf: 1, techDebt: 4, mental: -3 },
        'قلّلت الخطوات من تسع إلى أربع. الذين يكملون التسجيل تضاعفوا تقريبًا. الأرقام لا تكذب.',
        'أعدت التصميم وانخفض الإكمال شهرًا كاملًا قبل أن تكتشف أن زرًا اختفى على الهاتف. التغيير بلا قياس رهان.') },
    { id: 'sd_collect', label: 'حصّل الفواتير المتأخرة بنفسك', ico: '📬', tags: 'cash↑ reputation± mental↓',
      alt: [{ when: (s) => s.cash < 2500, label: 'اطلب الدفعات المتأخرة بنفسك اليوم', tags: 'cash↑ health↓' }],
      want: (s) => s.mrr > 2500 ? 16 : 3,
      run: gamble(0.65, { cash: 1800, mental: -3 }, { cash: 400, reputation: -3, mental: -5 },
        'ثلاث مكالمات مهذبة وتذكيرات منظمة. دخل مال كان قد نُسي في بريد شخص ما.',
        'ضغطت على عميل صغير غاضب فكتب عنك تقييمًا سيئًا. ربحت قليلًا وخسرت اسمك.') },
  ],
  team: [
    { id: 'sd_hire_eng', label: 'وظّف مهندسًا أقوى منك', ico: '🧑‍💻', tags: 'techDebt↓ cash↓ morale±',
      alt: [{ when: (s) => s.cash > 15000, label: 'وظّف مهندسين اثنين معًا بدل واحد', tags: 'techDebt↓ cash↓' }],
      want: (s) => emp(s) < 4 ? 28 : 10,
      run: gamble(0.65, { cash: -1500, techDebt: -6, pmf: 2 }, { cash: -1000, morale: -2, mental: -2 },
        'جاءك بخبرة لا تملكها وكتب في أسبوعين ما كنت ستكتبه في شهرين. توظيف من هو أفضل منك أرخص قرار هندسي.',
        'ظهر أنه ممتاز على الورق وصعب في العمل مع الآخرين. دفعت الراتب وتوترت الأجواء.') },
    { id: 'sd_culture', label: 'اكتب قيم الفريق وقواعد العمل', ico: '📜', tags: 'morale↑ mental↑',
      want: (s) => emp(s) >= 2 ? 22 : 5,
      run: gamble(0.75, { morale: 5, mental: 4 }, { morale: 1 },
        'صفحة واحدة: كيف نقرر، كيف نختلف، متى نتوقف. الجدال القديم حول من يقرر انتهى قبل أن يبدأ.',
        'كتبت قيمًا جميلة لا يعيشها أحد. الفريق قرأها وسكت. الورقة ليست ثقافة.') },
    { id: 'sd_delegate', label: 'سلّم موظفًا مهمة كاملة دون مراقبة', ico: '🤲', tags: 'health↑ techDebt± morale↑',
      want: (s) => emp(s) >= 2 && s.health < 70 ? 28 : 12,
      run: gamble((s) => 0.5 + Math.min(0.3, emp(s) * 0.05), { health: 8, morale: 4, mental: 4 }, { techDebt: 5, health: 3, mental: -3 },
        'سلّمته المهمة وذهبت إلى النوم. عاد بنتيجة أفضل مما كنت ستفعل بعد ثلاث ليال بلا نوم.',
        'سلّمت دون وضوح فعاد بشيء مختلف عما أردت. الخطأ منك وليس منه، والدين التقني يعرف الفرق.') },
    { id: 'sd_equity', label: 'خصّص حصصًا للفريق', ico: '🧩', tags: 'morale↑ reputation↑ cash±',
      alt: [{ when: (s) => (s.morale || 0) < 45, label: 'أعطِ حصصًا لمن بقي بدل زيادة راتب', tags: 'morale↑ cash↓' }],
      want: (s) => emp(s) >= 2 && !(s.flags && s.flags.equityPool) ? 20 : 0,
      run: (s) => { s.flags = s.flags || {}; s.flags.equityPool = 1;
        return { deltas: { morale: 8, mental: 4, reputation: 2, cash: 300 }, severity: 'good',
          narrative: 'عشرة بالمئة للفريق مع استحقاق على أربع سنين. من يبقى يملك جزءًا. من يغادر يترك ما لم يستحقه. الولاء يصبح عقدًا.' }; } },
  ],
  fit: [
    { id: 'sd_churn_calls', label: 'اتصل بكل من ألغى اشتراكه', ico: '☎️', tags: 'pmf↑ mrr↑ mental↓',
      alt: [{ when: (s) => (s.mrr || 0) < 800, label: 'اتصل بمن دفع ولم يستخدم المنتج منذ شهر', tags: 'pmf↑ mrr↑' }],
      want: (s) => s.mrr > 6000 ? 26 : 10,
      run: gamble(0.65, { pmf: 5, mrr: 600, mental: -3 }, { pmf: 1, mental: -6 },
        'اتصلت بعشرين. اثنا عشر ردّوا. سبعة قالوا السبب نفسه، وسبب واحد يكفي ليقلب أولوياتك كلها.',
        'ردّ ثلاثة فقط، وكلهم بتهذيب لا يفيد. الاتصال بعد الرحيل متأخر، فتعلمت أن تسأل قبل أن يغادروا.') },
    { id: 'sd_niche', label: 'ضيّق الشريحة إلى نوع عميل واحد', ico: '🔍', tags: 'pmf↑ mrr± reputation↑',
      want: (s) => s.pmf < 60 ? 24 : 10,
      run: gamble(0.6, { pmf: 7, reputation: 3, mrr: -150 }, { pmf: -2, mrr: -400, mental: -4 },
        'قلت للجميع إنك لشركات الشحن فقط. خسرت صغارًا ربحت ضعفهم من شركة واحدة تفهمك. التركيز هو الميزة.',
        'ضيّقت على شريحة لا تدفع. خسرت عملاء قدامى ولم يأتِ بديل في الأفق. الرهان الحاد قد ينكسر.') },
    { id: 'sd_case_study', label: 'اصنع دراسة حالة مع أفضل عميل', ico: '📊', tags: 'mrr↑ reputation↑',
      want: (s) => s.mrr > 5000 ? 22 : 6,
      run: gamble(0.7, { mrr: 700, reputation: 5 }, { mrr: 50, health: -3 },
        'وافق العميل وقدّم أرقامه بنفسه: وفّر ثلاثين بالمئة من وقته. هذه الصفحة تبيع عنك ما لا تبيعه مئة مكالمة.',
        'العميل تأخر شهرين ثم اعتذر. دراسة الحالة لم تُنشر، وأسبوع من الكتابة ذهب.') },
    { id: 'sd_referral', label: 'أطلق برنامج إحالة بخصم مزدوج', ico: '🔗', tags: 'mrr↑ cash↓',
      want: (s) => s.mrr > 4000 ? 18 : 6,
      run: gamble(0.55, { mrr: 800, cash: -500, pmf: 2 }, { mrr: 200, cash: -900, reputation: -1 },
        'كل عميل أحضر عميلًا آخر. تكلفة اكتساب العميل نزلت إلى النصف، والجودة أعلى لأن الصديق لا يوصي بما لا يعجبه.',
        'الخصم استنزفه من لا يحتاجك أصلًا. اكتسبت عملاء رخيصين يغادرون عند أول زيادة في السعر.') },
  ],
  runway: [
    { id: 'sd_deck', label: 'جهّز غرفة بيانات وعرضًا للمستثمرين', ico: '📁', tags: 'cash± reputation↑ mental↓',
      alt: [{ when: (s) => (s.reputation || 0) > 20, label: 'اذهب للمستثمرين بعرض جاهز لا بمسودة', tags: 'cash↑ reputation↑' }],
      want: (s) => s.mrr > 15000 ? 24 : 8,
      run: gamble(0.5, { cash: 6000, reputation: 4, mental: -4 }, { cash: -400, mental: -3 },
        'أرقام نظيفة وغرفة بيانات مرتبة. الحديث مع المستثمرين صار شهرًا بدل ستة. من يعرف أرقامه لا يتوسل.',
        'جمعت الملفات بنصف حماس وسألوك عن رقم واحد لم تعرفه. خرجت بدرس مكلف في أبسط الأمور.') },
    { id: 'sd_credit', label: 'اطلب خط ائتمان قبل أن تحتاجه', ico: '🏦', tags: 'cash↑ reputation↑',
      want: (s) => computeRunwaySafe(s) < 8 ? 22 : 10,
      run: gamble(0.55, { cash: 8000, mental: 4 }, { mental: -2 },
        'البنك وافق لأن حساباتك تبدو سليمة، وهذا هو الوقت الوحيد الذي يوافق فيه. الائتمان يُطلب في الصحة لا في المرض.',
        'رفضوا لقلة سنوات التشغيل. الرفض يُسجَّل، ومحاولتك التالية ستكون أصعب.') },
    { id: 'sd_profit', label: 'شهر كامل لهامش الربح لا للنمو', ico: '⚖️', tags: 'cash↑ pmf↓ morale±',
      alt: [{ when: (s) => s.cash < 3000, label: 'أوقف النمو واقتل كل مصروف شهرًا كاملًا', tags: 'cash↑ pmf↓' }],
      want: (s) => s.mrr > 10000 ? 22 : 6,
      run: gamble(0.7, { cash: 3500, mental: 5, pmf: -1 }, { cash: 900, pmf: -2, morale: -2 },
        'أوقفت ثلاثة مشاريع هامشية وخفضت الإنفاق على الإعلانات. الخزينة تنفست، ولم يلحظ أحد من العملاء.',
        'قطعت ما بدا زائدًا فكان يُغذّي النمو بصمت. الإيراد تأخر في الشهر التالي.') },
    { id: 'sd_advisor', label: 'استأجر مستشارًا ماليًا بالساعة', ico: '🧮', tags: 'cash↓ mental↑',
      want: (s) => s.cash > 8000 ? 16 : 4,
      run: gamble(0.75, { cash: -700, mental: 6, reputation: 2 }, { cash: -400, mental: 2 },
        'ساعتان وأخرج لك مصروفين تدفعهما دون أن تعرف. التوفير في أول شهر غطّى الأتعاب.',
        'دفعت وسمعت نصائح معروفة. الشخص لم يفهم صناعتك، والفاتورة وصلت في موعدها.') },
  ],
  scale: [
    { id: 'sd_gulf', label: 'افتح سوق الخليج بوكيل محلي', ico: '🌍', tags: 'mrr↑ cash↓ reputation±',
      alt: [{ when: (s) => (s.employees || []).length >= 3, label: 'افتح الخليج بفريق محلي من ثلاثة', tags: 'mrr↑ cash↓' }],
      want: (s) => s.mrr > 30000 ? 28 : 12,
      run: gamble(0.55, { mrr: 2500, cash: -3000, reputation: 3, pmf: 2 }, { cash: -3000, mental: -3, reputation: -1 },
        'الوكيل يعرف من يوقّع. أول عقد خليجي وصل في ستة أسابيع، والسوق الجديد لم يأخذ من انتباهك أكثر من ساعة يوميًا.',
        'الوكيل وعد أكثر مما يعرف. أنفقت على معارض وفنادق ولم يُغلق عقد. التوسع الذي لا يملك مالكًا ينزف.') },
    { id: 'sd_enterprise', label: 'اصطد عميل مؤسسات كبيرًا', ico: '🏢', tags: 'mrr↑ health↓ techDebt↑',
      want: (s) => s.pmf > 50 ? 26 : 8,
      run: gamble((s) => 0.5 + Math.min(0.3, emp(s) * 0.04), { mrr: 4000, techDebt: 6, health: -4, reputation: 4 }, { cash: -1000, health: -2, mental: -3 },
        'ستة أشهر مفاوضات وأخيرًا توقيع. العميل الكبير يعطيك مالًا وشرفًا وطلبات مخصصة تعرقل المنتج.',
        'خسرت العقد بعد اجتماعات لا تنتهي. تعلمت أن المؤسسات تشتري من فرق تبدو كبيرة قبل أن تتأكد من أنك كذلك.') },
    { id: 'sd_api', label: 'افتح واجهة برمجية للشركاء', ico: '🔌', tags: 'mrr↑ techDebt↑ reputation↑',
      want: (s) => s.features.length >= 3 ? 22 : 6,
      run: gamble(0.6, { mrr: 1800, techDebt: 5, reputation: 3 }, { techDebt: 5, mental: -3, health: -1 },
        'ثلاثة شركاء بنوا فوق منتجك في أسبوع. المنصة تعمل لصالحك بينما تنام.',
        'الواجهة أُطلقت بوثائق ناقصة وتغيّرت مرتين. الشركاء غضبوا، وأنفقت أسبوعين على دعم لا ينتهي.') },
    { id: 'sd_acquire', label: 'استحوذ على منافس صغير يتعثر', ico: '🧲', tags: 'mrr↑ cash↓ techDebt↑',
      alt: [{ when: (s) => s.cash > 30000, label: 'اشتر منافسًا متعثرًا بأقل من قيمته', tags: 'mrr↑ cash↓' }],
      want: (s) => s.cash > 25000 ? 22 : 0,
      run: gamble(0.55, { mrr: 2200, cash: -8000, techDebt: 6, pmf: 3 }, { cash: -8000, techDebt: 7, morale: -3, mental: -4 },
        'اشتريت عملاءه وفريقه ومنتجه بسعر أقل من قيمة قاعدة المستخدمين وحدها. الدمج مؤلم لكنه نجح.',
        'اشتريت ديونًا لم تظهر في الفحص، وفريقه الذي بقي لا يندمج. دفعت ثمن الحجم لا الجودة.') },
    { id: 'sd_ops', label: 'عيّن مدير عمليات يملك التفاصيل', ico: '🗂', tags: 'health↑ morale↑ cash↓',
      want: (s) => emp(s) >= 4 ? 24 : 6,
      run: gamble(0.65, { cash: -2500, health: 8, morale: 4, mental: 5 }, { cash: -2500, morale: -4, mental: -3 },
        'أخذ منك مئة قرار صغير في أسبوع. ولأول مرة منذ عامين تفكّر في الاتجاه لا في الجداول.',
        'تعارض مع الفريق القديم وصار كل قرار صغير نزاعًا. توظيف بلا حدود واضحة للصلاحيات يكلّف مرتين.') },
  ],
  exit: [
    { id: 'sd_board', label: 'شكّل مجلس إدارة بمقعد مستقل', ico: '🪑', tags: 'reputation↑ mental↑',
      alt: [{ when: (s) => (s.reputation || 0) > 25, label: 'شكّل مجلسًا بمقعدين مستقلين لا مقعد واحد', tags: 'reputation↑ mental↑' }],
      want: (s) => !(s.flags && s.flags.board) ? 28 : 6,
      run: (s) => { s.flags = s.flags || {}; s.flags.board = 1;
        return { deltas: { reputation: 5, mental: 4, morale: 2 }, severity: 'good',
          narrative: 'مقعد مستقل يقول لك ما لا يقوله موظفوك. أول اجتماع كان محرجًا ومفيدًا. الحوكمة لا تُحب، لكنها تحميك منك.' }; } },
    { id: 'sd_successor', label: 'جهّز خليفة وسلّمه قسمًا كاملًا', ico: '🧭', tags: 'health↑ morale↑ mrr±',
      want: (s) => emp(s) >= 4 ? 24 : 8,
      run: gamble(0.65, { health: 8, mental: 6, morale: 4 }, { mrr: -500, morale: -4, mental: -3 },
        'سلّمته القسم وراقبت من بعيد. عمل أفضل مما توقعت، وصرت تستطيع أن تغيب شهرًا. هذه أول مرة تملك شركة لا شركة تملكك.',
        'تأخر في أول قرار كبير وخسرت عميلًا. التسليم لا يكون بالإعلان، يكون بتدريب طويل.') },
    { id: 'sd_banker', label: 'استعن بمصرفي استثماري لاستكشاف بيع', ico: '🤝', tags: 'cash± reputation↑ mental↓',
      want: (s) => (s.highestValuation || 0) >= 3000000 ? 24 : 8,
      run: gamble(0.5, { cash: 5000, reputation: 4, mental: -4 }, { cash: -1200, mental: -3, reputation: -1 },
        'ثلاثة مهتمين وعرضان مكتوبان. سواء بعت أو لم تبع، صرت تعرف قيمتك بالرقم لا بالإحساس.',
        'التسريبات خرجت إلى السوق قبل أن تقرر. الفريق قلق والعملاء يسألون. الاستكشاف ليس بريئًا دائمًا.') },
    { id: 'sd_dividend', label: 'وزّع جزءًا من الأرباح على الشركاء', ico: '💸', tags: 'cash↓ morale↑ mental↑',
      alt: [{ when: (s) => s.cash > 40000, label: 'وزّع أرباحًا كبيرة وأغلق ملف التمويل', tags: 'cash↓ morale↑ mental↑' }],
      want: (s) => s.cash > 40000 ? 20 : 0,
      run: gamble(0.8, { cash: -6000, morale: 5, mental: 6 }, { cash: -6000, mental: 2 },
        'أول توزيع نقدي في تاريخ الشركة. من صبر ثلاث سنوات رأى المال أخيرًا، والفريق فهم أن البقاء له معنى.',
        'وزّعت قبل أن يستقر الربع الأخير. السيولة ضاقت قليلًا، وخسرت راحة كانت في الخزينة.') },
  ],
};
// V2 طور 8ب: قرار إضافي لكل مرحلة — يخفض تكرار القائمة من 55% ويضيف طريقًا لم يكن موجودًا.
STAGE_DECISIONS.idea.push({ id: 'sd_presell', label: 'بِع قبل أن تبني: اطلب دفعة مقدّمة', ico: '💰', tags: 'cash↑ pmf↑ reputation↓',
  want: (s) => s.pmf < 40 ? 24 : 8,
  run: gamble((s) => 0.45 + sk(s, 'sales') / 35, { cash: 1200, pmf: 5, reputation: -2 }, { cash: 0, pmf: 1, mental: -4 },
    'عميل واحد دفع مقدّمًا على وعد. المال ليس كبيرًا، لكنه أثقل دليل حصلت عليه: أحدهم خاطر بماله على كلامك.',
    'طلبت دفعة مقدّمة فاعتذر الجميع بأدب. الفكرة التي لا يدفع أحد ثمنها مقدّمًا ليست فكرة بعد.') });
STAGE_DECISIONS.mvp.push({ id: 'sd_cut_half', label: 'احذف نصف الميزات المخططة قبل الإطلاق', ico: '✂️', tags: 'pmf↑ techDebt↓ mental↓',
  want: (s) => s.techDebt > 25 || s.features.length < 2 ? 22 : 8,
  run: gamble(0.7, { pmf: 4, techDebt: -6, mental: -3 }, { pmf: -1, mental: -4 },
    'شطبت نصف الخطة. النسخة التي بقيت يفهمها المستخدم من أول دقيقة، وهذا وحده يستحق كل ما حذفته.',
    'حذفت ميزات كان الناس يطلبونها فعليًا. الاقتصار ليس فضيلة في حد ذاته؛ الاقتصار على الصحيح هو الفضيلة.') });
STAGE_DECISIONS.revenue.push({ id: 'sd_raise_big', label: 'ارفع السعر على أكبر عميل وأخبره بصراحة', ico: '📈', tags: 'mrr↑ reputation±',
  want: (s) => (s.mrr || 0) > 600 ? 20 : 6,
  run: gamble(0.6, { mrr: 260, reputation: 2 }, { mrr: -180, reputation: -3, mental: -3 },
    'قلت له الرقم الجديد وسببه. وافق لأنه يحسب كلفة تغييرك، وهي أغلى من الزيادة.',
    'رفض الزيادة وهدد بالرحيل، فتراجعت. صار يعرف أن سعرك قابل للتفاوض إلى الأبد.') });
STAGE_DECISIONS.team.push({ id: 'sd_playbook', label: 'اكتب دليل عمل من صفحتين لأي مهمة جديدة', ico: '📘', tags: 'techDebt↓ morale↑ cash↓',
  want: (s) => emp(s) >= 1 ? 18 : 4,
  run: gamble(0.8, { techDebt: -3, morale: 4, cash: -200 }, { techDebt: 0, mental: -2 },
    'صفحتان: كيف تبدأ، ومتى تسأل. أول من ينضم بعدها لن يكلّفك أسبوعين من الشرح.',
    'كتبت دليلًا لا يقرأه أحد. العملية التي تُفرض من فوق تصير ورقًا، لا عادة.') });
STAGE_DECISIONS.fit.push({ id: 'sd_goto', label: 'اذهب حيث يتجمع عملاؤك واعمل من هناك أسبوعًا', ico: '🚶', tags: 'pmf↑ health↓ cash↓',
  want: (s) => s.pmf < 60 ? 20 : 8,
  run: gamble(0.65, { pmf: 6, health: -4, cash: -300 }, { pmf: 1, health: -5, cash: -300 },
    'أسبوع بينهم: تعرف كيف يتكلمون وكيف يشتكون. خرجت بثلاث جمل تبيع أكثر من كل نسخك الإعلانية.',
    'أسبوع بعيد عن الشاشة ولم يخرج بشيء. السوق لا يعطيك إجابات لأنك جئت؛ يعطيها لمن سأل بشكل صحيح.') });
STAGE_DECISIONS.runway.push({ id: 'sd_cut_own', label: 'خفّض راتبك أنت بدل تسريح أحد', ico: '⚖️', tags: 'cash↑ morale↑ health↓',
  want: (s) => s.cash < 6000 ? 22 : 6,
  run: (s) => { s.flags = s.flags || {}; s.flags.cutOwn = 1;
    return { deltas: { cash: 900, morale: 5, health: -3 }, severity: 'neutral',
      narrative: 'أعلنت تخفيض راتبك أمام الفريق. لم يصفق أحد، لكن أحدًا لم يستقل، والجميع عرف أنك تدفع الثمن أولًا.' }; } });
STAGE_DECISIONS.scale.push({ id: 'sd_say_no', label: 'ارفض عميلًا كبيرًا لا يشبه عملاءك', ico: '🚫', tags: 'pmf↑ reputation↑ mrr↓',
  want: (s) => (s.mrr || 0) > 1200 ? 18 : 6,
  run: gamble(0.7, { pmf: 4, reputation: 3, mrr: -150 }, { mrr: 0, reputation: -1, mental: -2 },
    'قلت لا لعقد كبير كان سيسحبك إلى سوق لا تريده. الألم الآن أرخص من التحول الكامل بعد سنة.',
    'رفضته ثم رأيت منافسك يأخذه. أحيانًا تكون كلفة الانضباط عالية جدًا، وتعرف ذلك بعد فوات الأوان.') });
STAGE_DECISIONS.exit.push({ id: 'sd_money_plan', label: 'اكتب ما ستفعله بالمال قبل أن يصل', ico: '🗺', tags: 'mental↑ reputation↑',
  want: (s) => (s.reputation || 0) > 15 ? 16 : 6,
  run: (s) => { s.flags = s.flags || {}; s.flags.exitPlan = 1;
    return { deltas: { mental: 6, reputation: 2 }, severity: 'good',
      narrative: 'كتبت الخطة قبل العرض: كم تأخذ، ولمن، وماذا تفعل في أول سنة بعده. الوضوح لا ينقص السعر، بل يمنعك من قرار تتذكره بالسوء.' }; } });

// V2 طور 8ج: القرار السادس لكل مرحلة — ستة خيارات في كل مرحلة بدل أربعة.
STAGE_DECISIONS.idea.push({ id: 'sd_shadow', label: 'اعمل أسبوعًا في وظيفة عميلك المستهدف', ico: '🧾', tags: 'pmf↑ health↓ cash↓',
  want: (s) => s.pmf < 45 ? 20 : 6,
  run: gamble(0.7, { pmf: 6, health: -4, cash: -250 }, { pmf: 2, health: -5, cash: -250 },
    'قفت خلف الكاونتر أسبوعًا. رأيت بعينك اللحظة التي يتوقف فيها العمل، وهي غير التي كنت تظنها.',
    'أسبوع كامل في مكان لا يشبه ما تتوقعه. ما تعلمته أن سؤالك الأول كان خاطئًا، وهذه ليست خسارة صغيرة.') });
STAGE_DECISIONS.mvp.push({ id: 'sd_five_users', label: 'أطلقها لخمسة أشخاص واجلس معهم واحدًا واحدًا', ico: '🪑', tags: 'pmf↑ mental↓',
  want: (s) => s.features.length < 2 ? 18 : 6,
  run: gamble(0.75, { pmf: 5, mental: -3 }, { pmf: 2, mental: -5 },
    'خمسة أشخاص، خمس جلسات، وسبع نقاط ألم لم تكن في أي خطة. هذه أرخص أبحاث ستحصل عليها في حياتك.',
    'جلسات قصيرة ومجاملة. أحدهم قال إنه سيعود ولم يعد. الصمت بعد التجربة أثقل من أي انتقاد.') });
STAGE_DECISIONS.revenue.push({ id: 'sd_no_discount', label: 'أوقف كل الخصومات شهرًا كاملًا', ico: '🚫', tags: 'mrr↑ pmf↓',
  want: (s) => (s.mrr || 0) > 400 ? 18 : 6,
  run: gamble(0.6, { mrr: 180, pmf: -2 }, { mrr: -220, pmf: -3, mental: -2 },
    'بعت بسعرك الكامل لمن جاء. البعض مشى، والباقي دفع ولم يسأل عن خصم مرة أخرى.',
    'توقف الداخلون بعد إغلاق الخصم. كنت تبيع السعر لا القيمة، وهذا درس مكلف.') });
STAGE_DECISIONS.team.push({ id: 'sd_weekly', label: 'اعقد مراجعة أسبوعية قصيرة وثابتة', ico: '📅', tags: 'morale↑ techDebt↓',
  want: (s) => emp(s) >= 2 ? 16 : 4,
  run: gamble(0.8, { morale: 4, techDebt: -2 }, { morale: -2, mental: -2 },
    'خمس عشرة دقيقة كل أحد: ما تحرك، وما عطّل، وما يحتاج قرارًا. المشاكل صارت تُقال قبل أن تنفجر.',
    'الاجتماع صار قراءة تقارير. من عنده مشكلة يعرف أن الوقت لا يكفي لقولها، فيسكت.') });
STAGE_DECISIONS.fit.push({ id: 'sd_one_customer', label: 'اختر عميلًا واحدًا وابنِ ما يطلبه حرفيًا', ico: '🎯', tags: 'pmf↑ mrr↓',
  want: (s) => s.pmf < 55 ? 18 : 6,
  run: gamble(0.65, { pmf: 5, mrr: -120 }, { pmf: 1, mrr: -120, techDebt: 2 },
    'بنيت له وحده. صار يستخدم المنتج كل يوم ويقول اسمك لغيره، وهذا أصدق من أي حملة.',
    'بنيت طلبه حرفيًا فصار منتجًا لا يناسب أحدًا سواه. طلب عميل واحد ليس سوقًا.') });
STAGE_DECISIONS.runway.push({ id: 'sd_sell_stuff', label: 'بِع ما لا تحتاجه من أصول الشركة', ico: '📦', tags: 'cash↑ reputation↓',
  want: (s) => s.cash < 5000 ? 20 : 4,
  run: gamble(0.85, { cash: 800, reputation: -1, mental: -2 }, { cash: 200, mental: -3 },
    'طاولة زائدة وجهازان ومقعد. بِعتهم بثلث الثمن، ودفعت راتبًا كاملًا بالفرق.',
    'لم يشتر أحد شيئًا. السوق المستعمل مليء بمن يفعل ما تفعله الآن.') });
STAGE_DECISIONS.scale.push({ id: 'sd_train_manager', label: 'درّب مديرًا من داخل الفريق بدل توظيف خارجي', ico: '🧑‍🏫', tags: 'morale↑ techDebt↓ cash↓',
  want: (s) => emp(s) >= 2 ? 18 : 5,
  run: gamble(0.65, { morale: 5, techDebt: -3, cash: -400 }, { morale: -3, cash: -400, mental: -3 },
    'أعطيت أحدهم الإدارة وتابعت معه أسبوعًا. صار يفكّ عنك ما كنت تحمله وحدك.',
    'درّبته ثم وجدت أنه لا يريدها. المهارة لا تُصنع بالتدريب إن لم يكن هناك رغبة.') });
STAGE_DECISIONS.exit.push({ id: 'sd_refuse_offer', label: 'ارفض أول عرض شراء سريع', ico: '🛑', tags: 'reputation↑ mental↓',
  want: (s) => (s.reputation || 0) > 25 ? 16 : 5,
  run: gamble(0.6, { reputation: 4, mental: -4 }, { reputation: -2, mrr: -200, mental: -2 },
    'قلت لا لعرض سريع. من كان جادًا عاد برقم أفضل، ومن كان يصطاد ذهب. صار عندك وقت.',
    'قلت لا فعرضوا على منافسك. أحيانًا تكون الفرصة الأولى هي الوحيدة، والانتظار قرار بثمن.') });

function computeRunwaySafe(s) {
  const burn = Math.max(0, (s.lastBurn || 0) - (s.mrr || 0));
  return burn <= 0 ? 99 : s.cash / burn;
}

export const STAGE_BY_ID = new Map();
export const STAGE_INTENT_BY_TEXT = new Map();
export const STAGE_TEXTS = [];
for (const [stage, list] of Object.entries(STAGE_DECISIONS)) for (const d of list) {
  d.stage = stage; d.text = d.label;
  STAGE_BY_ID.set(d.id, d);
  STAGE_INTENT_BY_TEXT.set(d.label, d.id);
  STAGE_TEXTS.push(d.label);
  // V2 طور 8: نص بديل بحسب الحالة — يُسجَّل بنفس المعرّف حتى يصل القرار إلى ناتجه.
  if (d.alt) for (const v of d.alt) { STAGE_INTENT_BY_TEXT.set(v.label, d.id); STAGE_TEXTS.push(v.label); }
}

// نواتج القرارات بنفس شكل OUTCOMES (ثابتة النص، تقرأ الحالة)
export const STAGE_OUTCOMES = {};
for (const d of STAGE_BY_ID.values()) STAGE_OUTCOMES[d.id] = { bookTag: null, apply: d.run };

// V2 طور 8: نص القرار حسب حالة الشركة. أول بديل يتحقق شرطه يفوز، وإلا النص الأساسي.
export function stageView(d, state) {
  if (d && d.alt) for (const v of d.alt) {
    if (!v.when || v.when(state)) return { label: v.label, ico: v.ico || d.ico, tags: v.tags || d.tags };
  }
  return { label: d.label, ico: d.ico, tags: d.tags };
}

// قائمة الشهر: قراران من حوض المرحلة (تدور شهريًا، لا تكرر ما اختير في آخر ثلاثة أشهر)، حتميًا بلا rng.
export function stageMenu(state, stageId, count = 2) {
  const pool = (STAGE_DECISIONS[stageId] || []).filter(d => !d.requires || d.requires(state));
  const recent = new Set((state.decisionsLog || []).slice(-3).map(x => x.intent));
  const k = state.month || 1;
  return pool.map((d, i) => ({ d, sc: (d.want ? d.want(state) : 10) * 0.5 + ((((i - 2 * k) % pool.length) + pool.length) % pool.length) * 9 + 1 - (recent.has(d.id) ? 40 : 0) }))
    .filter(x => x.sc > 0 || pool.length <= count)
    .sort((a, b) => b.sc - a.sc).slice(0, count).map(x => x.d);
}
