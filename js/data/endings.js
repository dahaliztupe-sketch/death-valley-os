// النهايات الأربع وتقرير تشريح الجثة.

// الأفق الطويل: خمس سنوات في أربعة فصول. الفصل الأول (12 شهرًا) هو المدخل. غيّر HORIZON إلى 24 للعودة إلى النسخة القصيرة.
export const HORIZON = 60;
export const ACTS = [
  { id: 1, from: 1, to: 12, name: 'الفصل الأول: المرآب', goal: 'انجُ سنتك الأولى' },
  { id: 2, from: 13, to: 24, name: 'الفصل الثاني: الوادي', goal: 'ابنِ إيرادًا يتجدد وفريقًا يثق' },
  { id: 3, from: 25, to: 42, name: 'الفصل الثالث: الصحراء المفتوحة', goal: 'وسّع بلا أن تفقد روح الشركة' },
  { id: 4, from: 43, to: 60, name: 'الفصل الرابع: الإرث', goal: 'اترك شركة تعيش بعدك' },
];
export const actOf = (month) => ACTS.find(a => month >= a.from && month <= a.to) || ACTS[ACTS.length - 1];

export const ENDING_TEXT = {
  bankruptcy: {
    title: 'الإفلاس النقدي',
    narrative: 'نفدت السيولة. الرواتب لم تُدفع، الخوادم ستُطفأ، والبريد الوارد مليء بمطالبات. الشركة التي بنيتها شهرًا بشهر أصبحت بين عشية وضحاها درسًا سيحفظه غيرك. أغلب من سبقوك إلى الوادي دفنوا هنا بالضبط.',
  },
  burnout: {
    title: 'الانهيار الصحي',
    narrative: 'انهار جسدك قبل أن تنهار الشركة. سيارة إسعاف، غرفة طوارئ، وطبيب يسألك متى كانت آخر مرة نمت فيها ست ساعات. بنيت شركة ودفعت ثمنها من عمرك. المستشفى لا يقبل الأسهم تعويضًا.',
  },
  clinic: {
    title: 'الانهيار النفسي',
    narrative: 'البارانويا التي ظننتها حدسًا رياديًا كانت إنذارًا أخير. وقّع أهلك أوراق دخولك مصحة نفسية بينما كان فريقك لا يعرف هل تصلى له أم للشركة. العقل أغلى أصول المؤسس، وأنت رهنته بلا رهن عائلي.',
  },
  walkout: {
    title: 'تمرد الفريق',
    narrative: 'لم يستقل واحد، استقالوا جميعًا. رسالة جماعية مهذبة البنية، قاسية المعنى: لم يعد أحد يؤمن بقيادتك. الشركة ليست كودًا وخوادم؛ الشركة أشخاص، والأشخاص غادروا للتو.',
  },
  acquired: {
    title: 'الاستحواذ',
    victory: true,
    narrative: 'العرض جاء من حيث لم تتوقع: شركة أكبر رأت في منتجك ما فاتها بناؤه. توقيع واحد، والديون تسقط، والفريق يتنفس، واسم شركتك يدخل التاريخ بصفة «قصة نجاح». خرجت من الوادي بالطريقة الوحيدة التي يعترف بها الوادي: رقم في حسابك البنكي.',
  },
  death: {
    title: 'الطريق الأخير',
    narrative: 'لم يكن هناك خصم ولا منافس ولا مستثمر. كان طريقًا هادئًا وجسدًا أُنهك فوق طاقته. لم تصل إلى البيت. تركت خلفك شركة وفريقًا وأهلًا يسألون سؤالًا واحدًا لا جواب له: ما الذي كان يستحق هذا؟ الإنذارات جاءت وتجاوزتها. هذا ليس انتصارًا ولا بطولة، هذا ثمن.',
  },
  family: {
    title: 'الغياب الذي لا يُعوَّض',
    narrative: 'أجّلت المكالمة مرة، ثم مرة. حين وصلت كان الوقت قد مضى. فقدت أحد أحبّتك وأنت منشغل بشاشة. الشركة ما زالت تعمل. لكن شيئًا فيك توقف هناك. لا مبرر يعيد ما فات، والمؤسس الذي يخسر أهله ليربح سوقًا لم يربح شيئًا.',
  },
  threat: {
    title: 'الإغلاق من أجل الأمان',
    narrative: 'لم تُفلس ولم تُهزم في السوق. أُغلقت الشركة لأن أمان أهلك كان أهم من أي رقم. غادرت وأنت تعرف أنك اخترت الصواب الوحيد. الجانب المظلم من هذا العالم حقيقي، والخروج منه حيًا ومعك أسرتك فوز لا تسجله اللوحات.',
  },
  fired: {
    title: 'الإقالة من مجلسك',
    narrative: 'لم تُفلس ولم ينهرك أحد. جلس المجلس على الطرف الآخر من الطاولة، ونظر إلى المدرج والحرق ثم إليك، وقال الجملة التي تسمعها الشركات قبل أن تتعلمها: لم نعد نثق في هذه القيادة. صوت واحد من المستثمر الذي أدخلته أنت. خرجت من شركتك من الباب الذي دخلت منه، والشركة تكمل بلا من يعرف لماذا بدأت.',
  },
  ipo: {
    title: 'الاكتتاب العام',
    victory: true,
    narrative: 'قرع الجرس في بورصة، ورقمك صار سطرًا يتحدث عنه الناس كل صباح. المال الذي دخل لم يكن لكله، والمراقبة التي جاءت ليست ضيفًا. صرت شركة عامة: كل ربع سنة محاكمة، وكل وعد مكتوب. خرجت من الوادي بأعلى صوت، ودفعت الثمن بالحرية.',
  },
  survivor: {
    title: 'الإرث: خمس سنوات في الوادي',
    victory: true,
    narrative: 'خمس سنوات كاملة. نصف المنشآت الجديدة فقط يبلغ هذا اليوم (BLS)، وأنت هنا: إيراد يتجدد، فريق يثق، ومنتج يعيش. لم تعد ناشئة تحاول ألا تموت؛ صرت شركة تخطط كيف تعيش. الوادي لم يهزمك، وهذه أقسى شهادة يمنحها.',
  },
};

export function checkEndings(state) {
  if (state.flags && state.flags.darkEnding && ENDING_TEXT[state.flags.darkEnding]) { const k = state.flags.darkEnding; return { type: k, ...ENDING_TEXT[k] }; }
  if (state.cash < 0) return { type: 'bankruptcy', ...ENDING_TEXT.bankruptcy };
  if (state.health <= 0) return { type: 'burnout', ...ENDING_TEXT.burnout };
  if (state.mental <= 0) return { type: 'clinic', ...ENDING_TEXT.clinic };
  if (state.employees.length >= 2) {
    const avgLoyalty = state.employees.reduce((s, e) => s + e.loyalty, 0) / state.employees.length;
    if (avgLoyalty < 14) return { type: 'walkout', ...ENDING_TEXT.walkout };
  }
  // نهايتا انتصار: استحواذ عند تقييم مرتفع أو قبول عرض شراء، ونجاة عند إكمال سنتين.
  if (state.flags && state.flags.boardFired) return { type: 'fired', ...ENDING_TEXT.fired };
  if (state.flags && state.flags.ipoFiled) return { type: 'ipo', ...ENDING_TEXT.ipo };
  if (state.flags && state.flags.acceptedBuyout) return { type: 'acquired', ...ENDING_TEXT.acquired };
  // الأفق الطويل: لا استحواذ تلقائي بالتقييم؛ العروض تأتي كأحداث يقرر اللاعب فيها. (للنسخة القصيرة: أعد السطر month>=14 && valuation>=8M)
  if (HORIZON <= 24 && state.month >= 14 && state.highestValuation >= 8000000) return { type: 'acquired', ...ENDING_TEXT.acquired };
  if (state.month > HORIZON) return { type: 'survivor', ...ENDING_TEXT.survivor };
  return null;
}

// نهاية بمعرّفها: تُستخدم عند إعادة فتح حفظ انتهى صاحبه بعد إغلاق اللعبة.
export function endingByType(type) {
  if (!type || !ENDING_TEXT[type]) return null;
  return { type, ...ENDING_TEXT[type] };
}

const ADVICE = {
  bankruptcy: 'المال أكسجين الشركة. من يحسب الحرق أسبوعيًا لا يفاجأ بنهايته شهريًا.',
  burnout: 'الجدول المستدام يهزم البطولة المؤقتة. من يركض ماراثونًا بسرعة عدو يموت عند الكيلومتر الثالث.',
  clinic: 'لا يوجد نمو يستحق عقلك. اطلب مساعدة مبكرًا، فالاستشارة أرخص من الانهيار.',
  walkout: 'الناس لا يتركون الشركات، يتركون القادة. الولاء يُبنى قبل العاصفة لا أثناءها.',
  acquired: 'خرجت فائزًا. تذكر من وقف معك في المرآب، فالوادي يتذكر من ينسى.',
  death: 'لا شركة تساوي ليلة نوم ولا طريقًا مظلمًا. قاعدة واحدة تنقذ: لا قيادة ولا قرار كبير بعد ثماني وأربعين ساعة يقظة.',
  family: 'الأسرة لا تنتظر الإطلاق. اتصال واحد مؤجل قد يصير ندمًا طويلًا. القرب من أهلك مؤشر أداء لا يظهر في أي لوحة.',
  threat: 'التهديد لا يُحل بالصمت ولا بالدفع. أبلغ الجهات المختصة مبكرًا، وتحقق ممن يقدم المال قبل أن تقبله.',
  fired: 'الثقة رأس مال لا يظهر في أي جدول. من يجلس في مجلسك يقرأ المدرج قبل أن يقرأ خطتك.',
  ipo: 'السوق العام لا يشتري منك الصبر. كل ربع سنة محاكمة، ومن يعد وعدًا علنًا يُحاسب عليه بالورقة. اخرج منه بشركة أقوى لا بخطاب أجمل.',
  survivor: 'النجاة ليست خط النهاية، هي بداية اللعبة الحقيقية. حافظ على ما أبقاك حيًا: انضباط الحرق وقربك من العميل.',
};

export function buildPostmortem(state, ending, valuation) {
  const log = state.decisionsLog || [];
  const scored = log.map(d => ({
    ...d,
    impact: Math.abs(d.deltas.cash || 0) + Math.abs((d.deltas.mrr || 0) * 12) + Math.abs(d.deltas.pmf || 0) * 500 + Math.abs(d.deltas.health || 0) * 100 + Math.abs(d.deltas.mental || 0) * 100,
  }));
  // قرار واحد يظهر مرة واحدة فقط في التقرير، بشهر أول حدوث له وبأقصى أثر له.
  // اللاعب الحقيقي قد يكرر نفس القرار شهورًا، فبدون ذلك تخرج «أقسى ثلاثة» ثلاثة أسطر متطابقة.
  const byText = new Map();
  for (const d of log) {
    const text = String(d.text || '').trim();
    if (!text) continue;
    const impact = Math.abs(d.deltas.cash || 0) + Math.abs((d.deltas.mrr || 0) * 12) + Math.abs(d.deltas.pmf || 0) * 500 + Math.abs(d.deltas.health || 0) * 100 + Math.abs(d.deltas.mental || 0) * 100;
    const prev = byText.get(text);
    if (!prev) byText.set(text, { month: d.month, text, impact });
    else if (impact > prev.impact) prev.impact = impact;
  }
  const distinct = [...byText.values()].sort((a, b) => b.impact - a.impact);
  const pivotal = distinct.slice(0, 3).filter(d => d.impact > 0);
  const fatalMistake = [...log].sort((a, b) => (a.deltas.cash || 0) - (b.deltas.cash || 0))[0] || null;

  const fired = (state.stats && state.stats.fired) || 0;
  const hired = (state.stats && state.stats.hired) || 0;

  const endingName = ending.title || 'نهاية غير معروفة';
  const shareText =
    `شركتي «${state.founder.company}» صمدت ${state.month} شهرًا في Death Valley OS قبل نهايتها: ${endingName}. ` +
    `أعلى تقييم وصلت له: ${valuation}. الخطأ القاتل: ${fatalMistake ? fatalMistake.text : 'لا شيء يُذكر'}. هل تصمد أطول مني؟ كود عالمي: ${state.seedCode}`;

  return {
    endingTitle: endingName,
    victory: !!ending.victory,
    narrative: ending.narrative,
    months: Math.max(0, state.month - 1), // الشهر يزيد قبل فحص النهاية: الأشهر المكتملة = month-1
    highestValuation: state.highestValuation,
    cashLeft: Math.max(0, Math.round(state.cash)),
    hired, fired,
    brokenDreams: hired,
    fatalMistake: fatalMistake ? { month: fatalMistake.month, text: fatalMistake.text } : null,
    pivotal: pivotal.map(p => ({ month: p.month, text: p.text })),
    advice: ADVICE[ending.type] || 'لا نصيحة محفوظة لهذه النهاية. المحرك يحكم، والتقرير لا يخترع.',
    shareText,
    seedCode: state.seedCode,
  };
}
