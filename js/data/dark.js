// الجانب المظلم من ريادة الأعمال: سلاسل بشائر ثم تصعيد ثم عاقبة. خيالية بالكامل، بلا أسماء حقيقية، بلا تفاصيل صادمة.
// قاعدة العدالة: لا نهاية مأساوية إلا بعد بشارتين على الأقل، وكل خيار يعرض وسوم أسهم صادقة، وفي كل بطاقة تصعيد مخرج آمن دائمًا.
// قابل للعكس: احذف DARK_EVENTS من events.js وشرط darkEnding من endings.js.
const E = (id, minMonth, weight, headline, narrative, choices, extra = {}) => ({ id, minMonth, weight, headline, narrative, choices, dark: true, ...extra });
const once = (id, fn) => (s) => !s.flags['done:' + id] && (!fn || fn(s));
const due = (key) => (s) => s.flags[key] && s.month >= s.flags[key];
const done = (s, id) => { s.flags['done:' + id] = 1; };
const later = (s, key, n) => { s.flags[key] = s.month + n; };
const bump = (s, k, n = 1) => { s.flags[k] = (s.flags[k] || 0) + n; return s.flags[k]; };
const HELP = ' (إن مرّ بك شيء شبيه في الواقع فكلّم شخصًا تثق به أو جهة مساعدة في بلدك.)';

export const DARK_EVENTS = [
  // ---- سلسلة 1: الإرهاق القاتل (بشارة، بشارة، قرار الطريق) ----
  E('dark-sleepless', 14, 4, 'ثلاث ليالٍ بلا نوم حقيقي',
    'الكوب الرابع من القهوة قبل الظهر. يدك ترتجف قليلًا وأنت تكتب، وعيناك تعيدان قراءة السطر نفسه. زميلك لاحظ وسكت. الجسد يرسل إنذاره بهدوء قبل أن يرسله بصوت عالٍ.',
    [
      { label: 'نم ثماني ساعات الليلة وأجّل ما يؤجَّل', tags: 'health↑ mental↑ mrr±', result: 'نمت. الدنيا لم تنهَر. اكتشفت أن نصف ما ظننته عاجلًا كان قلقًا فقط.', apply: (s) => { done(s, 'dark-sleepless'); return { health: 8, mental: 5, mrr: -80 }; } },
      { label: 'قلّل الجدول وفوّض مهمتين فعليًا', tags: 'health↑ morale± cash↓', result: 'سلّمت مهمتين لشخصين يستحقانهما. ارتاحت ساعاتك، وارتفعت ثقتهما.', apply: (s) => { done(s, 'dark-sleepless'); return { health: 5, morale: 3, cash: -600 }; } },
      { label: 'كمّل بالقهوة، الإطلاق قريب', tags: 'mrr↑ health↓ mental↓ risk!', result: 'أنجزت أكثر هذا الأسبوع. والجسد سجّل الدين باسمك.', apply: (s) => { done(s, 'dark-sleepless'); bump(s, 'darkFatigue'); later(s, 'dueRoad', 3); return { mrr: 150, health: -9, mental: -4 }; } },
    ]),
  E('dark-road', 16, 8, 'الثالثة فجرًا، والطريق إلى البيت طويل',
    'أنهيت العرض بعد أربع وأربعين ساعة تقريبًا بلا نوم. مفاتيح السيارة في يدك والعالم يتمايل قليلًا. زميل يعرض أن يوصلك، وسيارة أجرة تنتظر في الأسفل، والمكتب فيه أريكة.',
    [
      { label: 'نم على أريكة المكتب واترك السيارة', tags: 'health↑ mental±', result: 'استيقظت على ضوء الصباح وقهوة من زميلك. لا بطولة هنا، فقط حياة تستمر.', apply: (s) => { done(s, 'dark-road'); s.flags.dueRoad = 0; return { health: 6, mental: 1 }; } },
      { label: 'خذ سيارة أجرة وغيّر عادتك فورًا', tags: 'cash↓ health↑', result: 'دفعت أجرة صغيرة. بعدها وضعت قاعدة: لا قيادة بعد منتصف الليل في أيام الإطلاق.', apply: (s) => { done(s, 'dark-road'); s.flags.dueRoad = 0; return { cash: -40, health: 4, mental: 2 }; } },
      { label: 'قُد بنفسك، الطريق قصير', tags: 'health↓ risk!', result: 'غفوة ثانية واحدة. ثم صوت فرامل لا ينتهي.', apply: (s) => {
        done(s, 'dark-road'); s.flags.dueRoad = 0;
        // عدالة: النهاية فقط بعد إنذارات متراكمة وصحة منخفضة؛ غير ذلك حادث ينقذك بأعجوبة وبثمن
        if ((s.flags.darkFatigue || 0) >= 1 && s.health <= 45) { s.flags.darkEnding = 'death'; return { health: -100 }; }
        return { health: -28, mental: -8, cash: -4500 };
      } },
    ], { chain: true, when: (s) => due('dueRoad')(s) && !s.flags['done:dark-road'] }),

  // ---- سلسلة 2: الفراغ الداخلي (بشارتان ثم مسار علاج إلزامي) ----
  E('dark-hollow', 17, 14, 'لم تعد تشعر بشيء حين يحدث الجيد',
     'أغلقت عقدًا كبيرًا وانتظرت الفرحة فلم تأتِ. صارت الأيام رمادية، والأفكار أسود قليلًا في آخر الليل. ليس ضعفًا. هذا نمط معروف عند من يحمل شركة وحده سنوات.' + HELP,
    [
      { label: 'احجز موعدًا مع مختص واحكِ بصراحة', tags: 'mental↑ cash↓ health↑', result: 'قالت لك الطبيبة جملة بسيطة: ما يحدث له اسم وعلاج. لأول مرة منذ أشهر نمت بلا كوابيس.', apply: (s) => { done(s, 'dark-hollow'); s.flags.therapy = 1; return { mental: 12, cash: -500, health: 3 }; } },
      { label: 'احكِ لأقرب صديق أو لأحد أفراد أسرتك', tags: 'mental↑ morale±', result: 'سمعك دون أن يصلح شيئًا. هذا كان المطلوب بالضبط.', apply: (s) => { done(s, 'dark-hollow'); return { mental: 8, health: 2 }; } },
      { label: 'اكتمها، لا وقت للضعف', tags: 'mental↓ risk!', result: 'ابتسمت في الاجتماع التالي كأن شيئًا لم يكن. ما لا يُقال يكبر في العتمة.', apply: (s) => { done(s, 'dark-hollow'); bump(s, 'darkHollow'); later(s, 'dueHollow2', 3); return { mental: -7, morale: -1 }; } },
    ], { when: once('dark-hollow', (s) => s.mental < 45) }),
  E('dark-hollow-2', 20, 8, 'شريكك يطرق باب مكتبك ويغلقه خلفه',
    'قال إنه لاحظ أنك لا تأكل ولا تضحك ولا تنهي جملك. لم يتهمك ولم يحاضر. سألك سؤالًا مباشرًا: هل أنت بخير فعلًا؟ ثم انتظر.' + HELP,
    [
      { label: 'قل الحقيقة واقبل مساعدته في ترتيب العلاج', tags: 'mental↑ cash↓ morale↑', result: 'بكيت أمامه خمس دقائق. بعدها رتّبتما أسبوعًا أخف وموعدًا طبيًا. هذه ليست نهاية الشركة، هذه بداية رجل ينجو.', apply: (s) => { done(s, 'dark-hollow-2'); s.flags.dueHollow2 = 0; s.flags.therapy = 1; return { mental: 16, cash: -800, morale: 3 }; } },
      { label: 'خذ إجازة أسبوعين فورًا وسلّمه القيادة', tags: 'mental↑ mrr↓ morale↑', result: 'سلّمته المفاتيح وهدأت. الشركة تدبّرت أمرها. وأنت تعلمت أن الغياب المنظم أرخص من الانهيار.', apply: (s) => { done(s, 'dark-hollow-2'); s.flags.dueHollow2 = 0; return { mental: 14, mrr: -150, morale: 3 }; } },
      { label: 'قل إنك بخير وأعد فتح اللابتوب', tags: 'mental↓↓ risk!', result: 'صدّقك احترامًا لك. وبعد أسبوعين لم يعد الأمر قابلًا للإخفاء: اتصلت أسرتك بالطبيب وطلبوا منك التوقف الفوري.', apply: (s) => { done(s, 'dark-hollow-2'); s.flags.dueHollow2 = 0; s.mental = Math.min(s.mental, 0); return { mental: -10 }; } },
    ], { chain: true, when: (s) => due('dueHollow2')(s) && !s.flags['done:dark-hollow-2'] }),

  // ---- سلسلة 3: المال المشبوه (عرض، طلب، تهديد) ----
  E('dark-shady-money', 20, 16, 'مستثمر بلا مكتب يعرض مالًا بلا أسئلة',
    'رجل هادئ يرتدي ساعة غالية يعرض ستين ألفًا خلال يومين: بلا مجلس إدارة ولا فحص مستندات ولا نسبة حاكمة. يقول إنه «يحب الفرق التي لا تتأخر». لم يقل من أين المال.',
    [
      { label: 'ارفض واطلب مستشارًا قانونيًا يتحقق من الأمر', tags: 'cash↓ reputation↑', result: 'المستشار فحص اسم الشركة الوسيطة ووجد ثلاث شكاوى سابقة. شكرته وانتهى الأمر.', apply: (s) => { done(s, 'dark-shady-money'); return { cash: -700, reputation: 2, mental: 2 }; } },
      { label: 'ارفض ببساطة وابحث عن سيولة أخرى', tags: 'cash± mental↓', result: 'رفضت. لم يغضب. قال إن الباب يبقى مفتوحًا، وتلك الجملة بقيت في رأسك.', apply: (s) => { done(s, 'dark-shady-money'); bump(s, 'shadyKnows'); return { mental: -2 }; } },
      { label: 'خذ المال، الوقت ضيق والمخاطرة محسوبة', tags: 'cash↑ reputation↓ risk!', result: 'وصل التحويل في يومين. لم يُطلب منك شيء. حتى الآن.', apply: (s) => { done(s, 'dark-shady-money'); bump(s, 'shady'); later(s, 'dueShady2', 3); return { cash: 60000, reputation: -2, mental: -2 }; } },
    ], { when: once('dark-shady-money', (s) => s.cash < 700000) }),
  E('dark-shady-call', 23, 8, 'الصديق الجديد يطلب خدمة صغيرة',
    'يريد أن تمرّر شركتك فواتير «استشارات» لا وجود لها، أو أن تعطيه قاعدة بيانات عملائك «للتعاون». يقول إن الأمر شكلي. ونبرته لم تعد ودّية كما كانت.',
    [
      { label: 'ارفض وأعد المال أو الحصة كاملة وبلّغ محاميك', tags: 'cash↓↓ reputation↑ mental↑', result: 'أعدت المبلغ من سيولتك وسجّلت كل شيء مع المحامي. كان ثمنًا موجعًا وليلة نوم عميقة.', apply: (s) => { done(s, 'dark-shady-call'); s.flags.dueShady2 = 0; s.flags.shady = 0; later(s, 'dueThreat', 2); return { cash: -30000, reputation: 4, mental: 6 }; } },
      { label: 'ماطل واكسب وقتًا', tags: 'mental↓ risk!', result: 'قلت «بعد التدقيق». ابتسم ابتسامة لا تصل إلى عينيه.', apply: (s) => { done(s, 'dark-shady-call'); s.flags.dueShady2 = 0; bump(s, 'shady'); later(s, 'dueThreat', 2); return { mental: -5 }; } },
      { label: 'نفّذ ما يطلب مرة واحدة فقط', tags: 'cash↑ reputation↓ mental↓ risk!', result: 'مرّرت الفواتير. وصار في يده ما يثبت أنك شريك.', apply: (s) => { done(s, 'dark-shady-call'); s.flags.dueShady2 = 0; bump(s, 'shady', 2); later(s, 'dueThreat', 2); return { cash: 8000, reputation: -4, mental: -7 }; } },
    ], { chain: true, when: (s) => due('dueShady2')(s) && !s.flags['done:dark-shady-call'] }),
  E('dark-threat', 25, 9, 'رسالة تذكر اسم أختك وعنوان أمك',
    'لا تهديد صريح في النص. فقط تفاصيل صغيرة جدًا عن عائلتك: مدرسة أختك، وبوابة بيت أمك، ثم عبارة هادئة: «العائلة تهمّنا جميعًا». يدك باردة وأنت تقرأ.',
    [
      { label: 'أبلغ الشرطة والمحامي واحمِ أهلك بترتيبات فورية', tags: 'cash↓ mental↑ reputation↑', result: 'نقلتَ أهلك أيامًا إلى مكان آمن وسلّمت الرسائل للجهات المختصة. الشركة تأذّت، لكن أهلك بخير. هذا الحساب الوحيد الذي يهم.', apply: (s) => { done(s, 'dark-threat'); s.flags.dueThreat = 0; s.flags.shady = 0; s.flags.reportedThreat = 1; return { cash: -7000, mental: -2, reputation: 3, morale: -2 }; } },
      { label: 'ادفع ما يطلبون هذه المرة', tags: 'cash↓↓ mental↓ risk!', result: 'دفعت. لم ينتهِ الأمر. الدفع الأول عنوان الدفع الثاني.', apply: (s) => { done(s, 'dark-threat'); s.flags.dueThreat = 0; later(s, 'dueThreatEnd', 2); bump(s, 'shady'); return { cash: -20000, mental: -8 }; } },
      { label: 'تجاهل، هذه مجرد حرب أعصاب', tags: 'mental↓ risk!', result: 'أغلقت الهاتف. بعد يومين وجدت على سيارة أخيك ورقة واحدة: صورة بيتكم.', apply: (s) => { done(s, 'dark-threat'); s.flags.dueThreat = 0; later(s, 'dueThreatEnd', 2); bump(s, 'shady'); return { mental: -9 }; } },
    ], { chain: true, when: (s) => due('dueThreat')(s) && !s.flags['done:dark-threat'] }),
  E('dark-threat-end', 27, 10, 'اللحظة التي تقرر فيها ما تحميه',
    'لم يعد الأمر عن المال. أهلك خائفون، وأمك لا تنام، وأحدهم يراقب. تحتاج قرارًا واحدًا يضع العائلة قبل الشركة.',
    [
      { label: 'سلّم كل الأدلة للجهات المختصة وانقل العائلة مؤقتًا', tags: 'cash↓ mental↑ reputation↑', result: 'تحركت الجهات المختصة. كان الأسبوع الأصعب في حياتك، لكنه انتهى بأهلك سالمين وبملف مغلق.', apply: (s) => { done(s, 'dark-threat-end'); s.flags.dueThreatEnd = 0; return { cash: -9000, mental: 4, reputation: 5 }; } },
      { label: 'أغلق الشركة طوعًا مقابل أمان عائلتك', tags: 'risk! mrr↓↓', result: 'وقّعت إغلاق الشركة في صباح بارد وغادرت المدينة مع أهلك. فعلتَ الصواب الوحيد الممكن، والوادي لا يضع هذا على لافتة النجاح.', apply: (s) => { done(s, 'dark-threat-end'); s.flags.dueThreatEnd = 0; s.flags.darkEnding = 'threat'; return {}; } },
      { label: 'قاتل بمفردك وأخفِ الأمر عن أسرتك', tags: 'mental↓↓ health↓ risk!', result: 'أخفيت. لكنهم رأوا أنك تخفي، وصاروا يخافون منك ومنهم. الصمت لم يحمِ أحدًا.', apply: (s) => { done(s, 'dark-threat-end'); s.flags.dueThreatEnd = 0; return { mental: -12, health: -6 }; } },
    ], { chain: true, when: (s) => due('dueThreatEnd')(s) && !s.flags['done:dark-threat-end'] }),

  // ---- سلسلة 4: العائلة التي تؤجل ----
  E('dark-family-call', 18, 4, 'أمك تتصل للمرة الرابعة هذا الأسبوع',
    'الاتصال الأول فاتك وكنت في عرض. الثاني تجاهلته. الثالث رددت عليه برسالة «بعدين». هذه المرة صوتها حذر: أبوك لم يعد يأكل جيدًا، والطبيب يريد فحصًا. قالت «ليس عاجلًا، لا تقلق». كل أمّ تقول ذلك حين يكون الأمر مهمًا.',
    [
      { label: 'اترك كل شيء واذهب إليهم اليوم', tags: 'mental↑ morale± mrr↓', result: 'سافرت. وجدت أباك أضعف مما توقعت وأسرع في الابتسام حين رآك. رتّبتم الفحوص. هذه الأيام لا تُشترى بعدها.', apply: (s) => { done(s, 'dark-family-call'); s.flags.familyPresent = 1; return { mental: 6, mrr: -120, morale: -1, cash: -600 }; } },
      { label: 'ابعث لهم المال واتصل كل يوم، وزرهم نهاية الأسبوع', tags: 'cash↓ mental± health↓', result: 'التزمت بالمكالمات. والزيارة جاءت في موعدها. لم تكن مثالية، لكنها كانت حاضرة.', apply: (s) => { done(s, 'dark-family-call'); s.flags.familyPresent = 1; return { cash: -900, mental: 2 }; } },
      { label: 'قل لها: بعد الإطلاق، أعدك', tags: 'mrr↑ mental↓ risk!', result: 'قلت «بعد الإطلاق». وعدت إلى الشاشة وفي صدرك ثقل صغير لم تسمّه.', apply: (s) => { done(s, 'dark-family-call'); bump(s, 'familyNeglect'); later(s, 'dueFamily2', 3); return { mrr: 120, mental: -4 }; } },
    ], { when: once('dark-family-call', (s) => s.month >= 18) }),
  E('dark-family-hospital', 21, 9, 'مكالمة من المستشفى في منتصف الليل',
    'أخوك هذه المرة. صوته مكسور. الطبيب قال إن الحالة تدهورت وإن الأهل يطلبونك. بين يديك خدمة معطلة وعميل غاضب وإطلاق بعد غد. الشركة قادرة على الانتظار يومًا. لكن هل البقية قادرون؟',
    [
      { label: 'اذهب الآن وفوّض الشركة لفريقك', tags: 'mental↑ morale↑ mrr↓', result: 'وصلت في الوقت. كنت حاضرًا في الغرفة. بعد ثلاثة أيام عاد أبوك إلى البيت، وأنت أول من حمل حقيبته. الشركة بخير، وأنت أيضًا.', apply: (s) => { done(s, 'dark-family-hospital'); s.flags.dueFamily2 = 0; s.flags.familyNeglect = 0; s.flags.familyPresent = 1; return { mental: 8, morale: 4, mrr: -200, cash: -800 }; } },
      { label: 'اذهب بعد حل الأزمة الحرجة فقط', tags: 'mental↓ health↓ mrr±', result: 'وصلت متأخرًا ست ساعات. لم تعد ولا تلك الست. عدت بعدها مدينًا لنفسك بأكثر مما ظننت.', apply: (s) => { done(s, 'dark-family-hospital'); s.flags.dueFamily2 = 0; if ((s.flags.familyNeglect || 0) >= 1) { s.flags.darkEnding = 'family'; return {}; } return { mental: -8, health: -4 }; } },
      { label: 'ابعث المال واستمر بالعمل، لا فائدة من حضورك', tags: 'mrr↑ mental↓↓ risk!', result: 'بقيت. أنهيت الإطلاق. وفي الصباح جاءتك رسالة قصيرة لن تقرأها كما تقرأ غيرها.', apply: (s) => { done(s, 'dark-family-hospital'); s.flags.dueFamily2 = 0; if ((s.flags.familyNeglect || 0) >= 1) { s.flags.darkEnding = 'family'; return {}; } return { mrr: 150, mental: -14, morale: -2 }; } },
    ], { chain: true, when: (s) => due('dueFamily2')(s) && !s.flags['done:dark-family-hospital'] }),

  // ---- بقية الجانب المظلم: الشركاء والفساد والابتزاز ----
  E('dark-partner-leak', 22, 3, 'شريك سابق يسرّب قاعدة عملائك لمنافس',
    'اكتشفت أن ملفًا واحدًا خرج من حسابه قبل أسبوعين. لا تعرف إن كان غضبًا أم صفقة. العملاء يبدأون بتلقي عروض مشبوهة تعرف أسماءهم ومشكلاتهم.',
    [
      { label: 'وثّق الأدلة وارفع قضية، وأخبر عملاءك بشفافية', tags: 'cash↓ reputation↑ mental↓', result: 'كلّفتك القضية أعصابك ومالك، لكن العملاء بقوا لأنك قلت الحقيقة قبل غيرك.', apply: (s) => { done(s, 'dark-partner-leak'); return { cash: -9000, reputation: 5, mental: -4 }; } },
      { label: 'تفاوض بهدوء على تسوية خاصة', tags: 'cash↓ mental↑ reputation±', result: 'تسوية بلا ضجيج. استعدت الملف ووقّع الشريك على عدم التكرار. العلاقة ماتت، والشركة نجت.', apply: (s) => { done(s, 'dark-partner-leak'); return { cash: -4000, mental: 2 }; } },
      { label: 'ردّ بتسريب مضاد يفضحه', tags: 'reputation↓ mental↓ morale↓', result: 'فضحته ففضحت نفسك. لم يعد أحد يثق بأي من الطرفين.', apply: (s) => { done(s, 'dark-partner-leak'); return { reputation: -9, mental: -5, morale: -4 }; } },
    ], { when: once('dark-partner-leak') }),
  E('dark-corruption', 24, 3, 'موظف رسمي يطلب «رسوم تسهيل»',
    'ترخيص الخدمة الجديدة عالق. موظف مبتسم يقول إن الملف يتحرك أسرع «لو تعاونا». لم يذكر رقمًا، لكنه كتبه على ورقة صغيرة ثم مزقها.',
    [
      { label: 'ارفض وتابع المسار الرسمي مهما طال', tags: 'mrr↓ mental↑ reputation↑', result: 'تأخر الترخيص ثلاثة أشهر. خسرت إيرادًا وكسبت اسمًا لا يمكن شراؤه.', apply: (s) => { done(s, 'dark-corruption'); return { mrr: -150, reputation: 4, mental: 3 }; } },
      { label: 'ارفض وبلّغ الجهة الرقابية بحذر', tags: 'cash↓ reputation↑ mental↓', result: 'فتح البلاغ ملفًا لا تحب أن تكون طرفًا فيه، لكنه أغلق الباب على المساومة.', apply: (s) => { done(s, 'dark-corruption'); return { cash: -2000, reputation: 5, mental: -3 }; } },
      { label: 'ادفع، الجميع يفعل', tags: 'mrr↑ reputation↓ risk!', result: 'تحرك الملف في أسبوع. والرجل صار يعرف رقم هاتفك.', apply: (s) => { done(s, 'dark-corruption'); bump(s, 'corrupt'); later(s, 'dueBlackmail', 4); return { mrr: 220, reputation: -3, mental: -3 }; } },
    ], { when: once('dark-corruption') }),
  E('dark-blackmail', 28, 9, 'تسجيل صغير يُرسل لك بلا كلمة',
    'مقطع صوتي من اللقاء الذي دفعت فيه. المرسل لا يطلب شيئًا الآن. ثم تصل رسالة ثانية بعد ساعة: «نريد حصة شهرية، وإلا فللصحافة».',
    [
      { label: 'اعترف علنًا وسلّم نفسك للمحاسبة القانونية', tags: 'reputation↓ mental↑ cash↓', result: 'اعترفت قبل أن يفعلوا. أُغلق الباب على الابتزاز، وفُتح باب آخر لا يقل خطرًا: القانون. لكنك أصبحت رجلًا بلا سر يُباع.', apply: (s) => { done(s, 'dark-blackmail'); s.flags.dueBlackmail = 0; s.flags.corrupt = 0; s.flags.confessed = 1; return { reputation: -10, mental: 8, cash: -8000 }; } },
      { label: 'استشر محاميًا جنائيًا قبل أي رد', tags: 'cash↓ mental± reputation±', result: 'نصحك المحامي بتوثيق كل شيء وعدم الدفع. استغرق الأمر شهورًا، لكنه أنقذك من حفرة أعمق.', apply: (s) => { done(s, 'dark-blackmail'); s.flags.dueBlackmail = 0; s.flags.corrupt = 0; return { cash: -6000, mental: -3, reputation: -2 }; } },
      { label: 'ادفع الحصة الشهرية بصمت', tags: 'cash↓↓ mental↓↓ risk!', result: 'دفعت. ولا ينتهي هذا النوع من الأحاديث بالدفع.', apply: (s) => { done(s, 'dark-blackmail'); s.flags.dueBlackmail = 0; s.flags.blackmailPaid = 1; return { cash: -12000, mental: -9 }; } },
    ], { chain: true, when: (s) => due('dueBlackmail')(s) && !s.flags['done:dark-blackmail'] }),
  E('dark-overwork-collapse', 30, 3, 'زميل يسقط في الممر، وكلكم كنتم تعرفون',
    'مهندسك الأقرب نام في المكتب خمس ليالٍ. وقع مغشيًا عليه عند آلة القهوة. سيارة الإسعاف حملته، وهو بخير، لكن لا أحد في المكتب كان بخير حين رآه.',
    [
      { label: 'أوقف العمل أسبوعًا، وضع حدًا رسميًا لساعات العمل', tags: 'morale↑ health↑ mrr↓', result: 'خسرت إيرادًا صغيرًا وكسبت فريقًا يعرف أنه ليس وقودًا.', apply: (s) => { done(s, 'dark-overwork-collapse'); return { morale: 10, health: 3, mrr: -180, reputation: 2 }; } },
      { label: 'ادفع تكاليف علاجه وامنحه إجازة طويلة', tags: 'cash↓ morale↑', result: 'عاد بعد شهر أهدأ. والفريق سجّل في ذاكرته كيف تعاملت.', apply: (s) => { done(s, 'dark-overwork-collapse'); return { cash: -5000, morale: 7 }; } },
      { label: 'أرسل له أطيب الأماني وأكمل الإطلاق', tags: 'morale↓↓ reputation↓ mrr↑', result: 'أكملتم. أول من استقال بعد أسبوع كان أقرب أصدقائه. تعلمتم أن الإرهاق لا يُحسب في الجداول بل في الوجوه.', apply: (s) => { done(s, 'dark-overwork-collapse'); return { morale: -10, reputation: -3, mrr: 150 }; } },
    ], { when: once('dark-overwork-collapse', (s) => s.morale < 60 || s.health < 60) }),

  // ---- ما بعد الظلام: أحداث تذكر ما اخترته سابقًا ----
  E('dark-after-therapy', 30, 5, 'مؤسس شاب يكتب لك: «سمعتك تتكلم عن التعب»',
    'رسالة من مؤسس في أول طريقه. قال إنه قرأ حديثًا قديمًا لك عن الإرهاق، وإنه لم يجد أحدًا يقول ذلك بصراحة. يسألك إن كنت تقبل أن تتحدث معه ساعة.',
    [
      { label: 'قابله وكن صادقًا بلا بطولات', tags: 'mental↑ reputation↑ mrr↓', result: 'ساعة تحولت إلى ثلاث. خرج وهو يكتب شيئًا في دفتره، وخرجت أنت أخف قليلًا. أن تحكي تجربتك يعني أنها لم تعد تملكك.', apply: (s) => { done(s, 'dark-after-therapy'); return { mental: 6, reputation: 4, mrr: -40 }; } },
      { label: 'اعتذر بلطف، لست جاهزًا بعد', tags: 'mental±', result: 'قلت لا بلطف. لا بأس. بعض الجروح تحتاج وقتًا قبل أن تصير درسًا.', apply: (s) => { done(s, 'dark-after-therapy'); return { mental: 1 }; } },
    ], { when: once('dark-after-therapy', (s) => s.flags.therapy) }),
  E('dark-after-family', 26, 5, 'عشاء الجمعة الذي تحرص عليه الآن',
    'صار لك موعد ثابت مع أهلك كل جمعة. الشركة تحاول أن تأخذه منك أحيانًا. اليوم عميل كبير يطلب اجتماعًا في الموعد نفسه.',
    [
      { label: 'ابقَ مع أهلك وانقل الاجتماع', tags: 'mental↑ mrr± morale↑', result: 'العميل تفهّم أكثر مما توقعت. وأمك لاحظت أنك لم تنظر إلى هاتفك مرة واحدة.', apply: (s) => { done(s, 'dark-after-family'); return { mental: 7, morale: 2, mrr: -30 }; } },
      { label: 'احضر الاجتماع وتعوّضهم السبت', tags: 'mrr↑ mental↓', result: 'ربحت العقد. والسبت جاء وأنت متعب جدًا. الوعود تتراكم بهدوء.', apply: (s) => { done(s, 'dark-after-family'); return { mrr: 120, mental: -4 }; } },
    ], { when: once('dark-after-family', (s) => s.flags.familyPresent) }),
  E('dark-after-threat', 33, 5, 'بعد شهور: الملف أُغلق، والخوف لم يُغلق',
    'الجهات المختصة أنهت التحقيق وأُدين شخصان. أهلك عادوا إلى بيتهم. لكنك ما زلت تنظر في المرآة الخلفية في كل طريق، وأختك تسأل: هل نحن آمنون الآن؟',
    [
      { label: 'استثمر في أمن رقمي وبدني معقول لأسرتك وللشركة', tags: 'cash↓ mental↑ reputation↑', result: 'أنفقت على الأقفال والنسخ الاحتياطية والتدريب. الأمان لا يعني الأمان المطلق، لكنه يعيد النوم.', apply: (s) => { done(s, 'dark-after-threat'); return { cash: -6000, mental: 7, reputation: 2 }; } },
      { label: 'اكتفِ بما حدث وعد إلى عملك', tags: 'mental↓ mrr↑', result: 'عدت إلى العمل بسرعة. وفي الليل بقيت ترى الورقة التي وُضعت على السيارة.', apply: (s) => { done(s, 'dark-after-threat'); return { mental: -5, mrr: 80 }; } },
    ], { when: once('dark-after-threat', (s) => s.flags.reportedThreat) }),
  E('dark-after-confession', 34, 5, 'المحكمة تحدد جلسة، والصحافة تنتظر',
    'اعترافك العلني فتح ملفًا. ينصحك المحامي بالصراحة والتعاون. الفريق قلق، والعملاء يسألون. وصحفي واحد على الأقل يريد القصة كاملة.',
    [
      { label: 'قدّم رواية صادقة وتحمّل المسؤولية كاملة', tags: 'reputation↑ cash↓ mental↑', result: 'قلت كل شيء. خرجت بغرامة وسمعة تتعافى ببطء. الصدق قدّم لك رصيدًا لا يُشترى.', apply: (s) => { done(s, 'dark-after-confession'); return { cash: -7000, reputation: 6, mental: 5 }; } },
      { label: 'قلّل من دورك وانتظر أن تمرّ العاصفة', tags: 'reputation↓↓ mental↓', result: 'وجد الصحفي تناقضًا واحدًا. ثم بدأت القصة تكبر.', apply: (s) => { done(s, 'dark-after-confession'); return { reputation: -9, mental: -6 }; } },
    ], { when: once('dark-after-confession', (s) => s.flags.confessed) }),
];
