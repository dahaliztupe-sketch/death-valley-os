// ردود فعل الفريق على القرارات والأزمات: سطر واحد من موظف عشوائي.
// النبرة (tone) توصف بها كل نتيجة قرار: honor / cheap / bold / cautious / harsh / smart.

const TONE_LINES = {
  honor: [
    '«قرار نضيف. محدش قالها، بس الكل حس بيها.»',
    '«ده اللي يخلي الواحد يفضل هنا.»',
    '«الشركات كتير بتكسب فلوس، قليل منها يكسب احترام موظفيه.»',
  ],
  cheap: [
    '«وفرنا كام على حساب إيه بالظبط؟»',
    '«حاسس إن كل قرار بيتاخد بالآلة الحاسبة مش بالقلب.»',
    '«تمام... هنشوف الرقم ده هيرجعلنا فين.»',
  ],
  bold: [
    '«حركة جريئة. يا تكسر الدنيا يا تكسرنا.»',
    '«على الأقل محدش هيقول علينا جبانين.»',
    '«بحب القرارات الكبيرة، بس بحبها أكتر لما تنجح.»',
  ],
  cautious: [
    '«الأمان مهم، بس السوق مش بيستنى الحذرين.»',
    '«قرار مريح. مريح زيادة؟ هنعرف بعدين.»',
    '«ماشي، نلعبها بهدوء. بس خلينا فاكرين إن المنافس مش نايم.»',
  ],
  harsh: [
    '«النهارده حاسس إننا أرقام في إكسل مش ناس.»',
    '«فاهم الضرورة، بس الفاهم برضه بيتوجع.»',
    '«القائد اللي ياخد القرار البشع في وقته أحسن من اللي يأجله. بس سيبنا نهضم.»',
  ],
  smart: [
    '«حركة شاطرة، مش بس صح. في فرق.»',
    '«ده تفكير اللي بيلعب الشطرنج مش الطاولة.»',
    '«عجبني إننا كسبناها من غير ما ندفع التمن كامل.»',
  ],
};

// سمات تغير رد الفعل: صانع الدراما يضخم، والمخلص يبرر، والمرتزق يحسبها مادية
const TRAIT_FLAVOR = {
  drama: ' (قالها بصوت مسموع للجميع، كعادته)',
  loyal: '، وأضاف: «أنا معاك فيها مهما كانت»',
  mercenary: '، ثم سأل عن مستقبل الحوافز',
};

export function teamReaction(state, rng, tone) {
  if (!state.employees.length || !TONE_LINES[tone]) return null;
  const emp = rng.pick(state.employees);
  const line = rng.pick(TONE_LINES[tone]);
  const flavor = TRAIT_FLAVOR[emp.trait] || '';
  return `${emp.name}: ${line}${flavor}`;
}

// نبرة كل قرار شهري (تُستخدم لرد فعل الفريق بعد القرار)
export const INTENT_TONES = {
  launch_feature: 'bold', marketing: 'bold', refactor: 'cautious', pivot: 'bold',
  rest: 'cautious', overwork: 'harsh', raise_prices: 'bold', cut_costs: 'cheap',
  sales_push: 'bold', dirty_trick: 'harsh', expand: 'bold', fundraise: 'bold',
  layoff: 'harsh', partnership: 'cautious', focus_retention: 'honor',
};

// نبرة خيارات الأزمات: crisisId -> [tone1, tone2]
export const CRISIS_CHOICE_TONES = {
  'open-dropout': ['honor', 'cheap', 'smart'], 'open-corporate': ['bold', 'smart', 'honor'], 'open-rich-kid': ['cheap', 'honor', 'bold'],
  'payment-gateway-down': ['smart', 'honor', 'honor', 'smart'], 'key-client-delay': ['cheap', 'cautious', 'bold', 'smart'],
  'community-answer': ['honor', 'cautious', 'cheap'], 'karma-door': ['bold', 'bold', 'cautious'],
  'shortcut-release': ['cheap', 'honor', 'bold'], 'debt-quake': ['honor', 'cheap', 'smart'],
  'first-review': ['honor', 'cautious', 'harsh'], 'refund-request': ['honor', 'smart', 'harsh'],
  'price-dilemma': ['smart', 'bold', 'cautious'],
  // قصص الفريق: الخيار الغاضب وحده يُسجَّل نبرة (يفتح خيار «أطفئه» في حدث الساعات الإضافية)
  'team-raise': [null, null, null, 'harsh'], 'team-poach': [null, null, null, 'bold'],
  'team-intern': [null, null, null, 'harsh'], 'team-feud': [null, null, null, 'harsh'],

  'enterprise-questionnaire': ['honor', 'bold', 'cautious'], 'remote-drift': ['smart', 'cautious', 'harsh'],
  'camp-collide-1': ['honor', 'cheap', 'cautious'], 'camp-collide-2': ['honor', 'cautious', 'cheap'], 'camp-epilogue': ['honor', 'cautious', 'smart'],
  'camp-salma-1': ['honor', 'cheap', 'cautious'], 'camp-tariq-1': ['smart', 'bold', 'cautious'],
  'camp-rania-1': ['honor', 'smart', 'cautious'], 'camp-amin-1': ['cautious', 'honor', 'harsh'],
  'camp-salma-2': ['honor', 'cautious', 'cheap'], 'camp-tariq-2': ['smart', 'cautious', 'bold'],
  'camp-rania-2': ['honor', 'cautious', 'cheap'], 'camp-amin-2': ['honor', 'honor', 'cautious'],
  'dark-after-therapy': ['honor', 'cautious'],
  'dark-after-family': ['honor', 'bold'],
  'dark-after-threat': ['cautious', 'cheap'],
  'dark-after-confession': ['honor', 'cheap'],
  'dark-sleepless': ['cautious', 'honor', 'harsh'],
  'dark-road': ['cautious', 'cautious', 'bold'],
  'dark-hollow': ['honor', 'honor', 'cheap'],
  'dark-hollow-2': ['honor', 'cautious', 'cheap'],
  'dark-shady-money': ['smart', 'cautious', 'bold'],
  'dark-shady-call': ['honor', 'cheap', 'harsh'],
  'dark-threat': ['honor', 'cheap', 'cheap'],
  'dark-threat-end': ['honor', 'honor', 'cheap'],
  'dark-family-call': ['honor', 'cautious', 'cheap'],
  'dark-family-hospital': ['honor', 'cheap', 'cheap'],
  'dark-partner-leak': ['honor', 'smart', 'harsh'],
  'dark-corruption': ['honor', 'honor', 'cheap'],
  'dark-blackmail': ['honor', 'smart', 'cheap'],
  'dark-overwork-collapse': ['honor', 'honor', 'harsh'],
  'late-class-action': ['cautious', 'harsh', 'honor'],
  'late-anchor-churn': ['cheap', 'smart', 'bold'],
  'late-tax-reckoning': ['honor', 'cautious', 'harsh'],
  'late-cash-hoard-activist': ['bold', 'honor', 'harsh'],
  'late-fx-shock': ['smart', 'honor', 'cheap'],
  'living-anniversary': ['honor', 'smart', 'harsh'], 'living-feud': ['harsh', 'honor', 'smart'], 'living-mirror': ['honor', 'smart', 'harsh'],
  'living-side-project': ['honor', 'smart', 'harsh'], 'living-mentor-ask': ['honor', 'smart', 'harsh'], 'living-exit-whisper': ['honor', 'cautious', 'harsh'],
  'living-rival-echo': ['honor', 'smart', 'cautious'],
  'living-rival-confront': ['honor', 'smart', 'harsh'],
  'living-defector': ['honor', 'smart', 'harsh'],
  'living-defector-poach': ['honor', 'smart', 'harsh'],
  'living-defector-return': ['honor', 'smart', 'harsh'],
  'living-defector-shield': ['honor', 'smart', 'harsh'],
  'living-rival-playbook': ['honor', 'smart', 'harsh'],
  'late-free-tier-shock': ['honor', 'smart', 'bold'],
  'late-consolidation-shift': ['honor', 'smart', 'bold'],
  'late-layoff-wave': ['honor', 'smart', 'harsh'],
  'late-algorithm-shift': ['honor', 'smart', 'cheap'],
  'late-algorithm-reckoning': ['honor', 'cautious', 'bold'],
  'late-consolidation-farewell': ['bold', 'cautious', 'cheap'],
  'late-wage-squeeze-echo': ['honor', 'cautious', 'harsh'],
  'late-giant-silence': ['smart', 'cautious', 'cheap'],
  'late-press-knock': ['honor', 'cautious', 'smart'],
  'late-inflated-reckoning': ['honor', 'bold', 'cheap'],
  'late-drawer-file': ['honor', 'smart', 'harsh'],
  'late-deepfake-invoice': ['honor', 'smart', 'harsh'],
  'late-dependency-drama': ['bold', 'cheap', 'cautious'],
  'late-clone-flood': ['smart', 'harsh', 'bold'],
  'late-employee-letter': ['honor', 'smart', 'harsh'],
  'late-poisoned-metric': ['honor', 'smart', 'cheap'],
  'late-open-source-gift': ['smart', 'cautious', 'cheap'],
  'late-payment-freeze': ['smart', 'bold', 'cheap'],
  'late-second-product': ['smart', 'cautious', 'bold'],
  'late-rebrand-backlash': ['honor', 'harsh', 'smart'],
  'late-esop-revolt': ['honor', 'smart', 'harsh'],
  'late-patent-troll': ['bold', 'smart', 'cheap'],
  'late-sunset-question': ['honor', 'smart', 'cheap'],
  'late-key-client-bankruptcy': ['honor', 'smart', 'bold'],
  'late-visa-crunch': ['honor', 'smart', 'cautious'],
  'late-founder-health': ['honor', 'cautious', 'harsh'],
  'late-letter-second': ['honor', 'cautious', 'harsh'],
  'late-dual-books': ['honor', 'harsh', 'cheap'],
  'late-sole-source-demand': ['cheap', 'smart', 'honor'],
  'late-hero-quits': ['honor', 'cautious', 'bold'],
  'late-acquihire-offer': ['honor', 'cheap', 'cautious'],
  'late-transparency-report': ['honor', 'cautious', 'cheap'],
  'living-board-growth': ['honor', 'smart', 'bold'],
  'living-investor-metrics': ['honor', 'smart', 'cheap'],
  'living-bridge-offer': ['cautious', 'smart', 'cheap'],
  'living-board-hire': ['honor', 'smart', 'cautious'],
  'late-rival-truce': ['honor', 'cautious', 'harsh'],
  'late-trust-tested': ['honor', 'smart', 'harsh'],
  'late-veteran-founder': ['honor', 'smart', 'harsh'],
  'late-talent-war': ['honor', 'cheap', 'cautious'],
  'late-acquirer-ultimatum': ['smart', 'honor', 'bold'],
  'late-product-fatigue': ['bold', 'cautious', 'cheap'],
  'late-founder-legacy': ['honor', 'smart', 'cautious'],
  'late-final-quarter-run': ['cautious', 'cheap', 'honor'],
  'late-old-friend-lawsuit': ['honor', 'harsh', 'smart'],
  'late-security-breach': ['honor', 'cheap', 'harsh'],
  'late-board-coup': ['bold', 'smart', 'honor'],
  'late-first-big-client-demand': ['cheap', 'smart', 'bold'],
  'late-viral-moment': ['bold', 'cautious', 'cheap'],
  'late-cofounder-drift': ['honor', 'cheap', 'smart'],
  'late-expansion-bleed': ['cautious', 'bold', 'smart'],
  'late-regulatory-audit': ['honor', 'cautious', 'bold'],
  'late-ipo-window': ['bold', 'cautious', 'smart'],
  'late-growth-plateau': ['bold', 'cautious', 'smart'],
  'late-supplier-shock': ['cautious', 'smart', 'bold'],
  'late-founder-succession': ['smart', 'honor', 'harsh'],
  'late-key-person-exit': ['honor', 'smart', 'harsh'],
  'late-market-crash': ['cautious', 'bold', 'harsh'],
  'late-culture-drift': ['honor', 'cheap', 'harsh'],
  'late-mega-acquirer': ['cautious', 'smart', 'bold'],
  'late-legacy-choice': ['honor', 'smart', 'harsh'],
  'late-competitor-clone': ['honor', 'smart', 'bold'],
  'late-burnout-wave': ['honor', 'smart', 'harsh'],
  'late-partner-betrayal': ['bold', 'harsh', 'smart'],
  'late-data-sovereignty': ['bold', 'cautious', 'smart'],
  'late-tech-obsolescence': ['bold', 'smart', 'cautious'],
  'late-generation-gap': ['smart', 'harsh', 'bold'],
  'late-insurance-shock': ['smart', 'bold', 'cautious'],
  'late-benefits-revolt': ['honor', 'smart', 'cheap'],
  'currency-crash': ['bold', 'honor', 'cheap'],
  'funding-winter': ['cautious', 'bold', 'smart'],
  'oss-competitor': ['smart', 'bold'],
  'server-outage': ['honor', 'cheap', 'cautious'],
  'cofounder-wants-out': ['smart', 'honor', 'harsh'],
  'payment-gateway-freeze': ['cautious', 'bold', 'cheap'],
  'influencer-mention': ['bold', 'cheap'],
  'key-engineer-burnout': ['honor', 'cheap', 'smart'],
  'bank-loan-offer': ['bold', 'cautious'],
  'viral-bad-review': ['honor', 'smart', 'cheap'],
  'competitor-clone': ['bold', 'smart', 'cautious'],
  'legal-letter': ['cautious', 'cheap', 'cheap'],
  'pivot-whisper': ['smart', 'honor', 'bold'],
  'competitor-poach': ['honor', 'smart', 'cheap'],
  'pr-feature': ['bold', 'cautious'],
  'security-audit': ['honor', 'bold', 'cautious'],
  'payroll-gap': ['honor', 'smart', 'cheap'],
  'bad-hire': ['harsh', 'honor', 'cheap'],
  'cloud-bill-spike': ['smart', 'cautious', 'cheap'],
  'investor-ghost': ['bold', 'cautious', 'smart'],
  'support-flood': ['cautious', 'smart', 'cheap'],
  'tax-surprise': ['smart', 'cheap', 'cautious'],
  'partner-integration': ['bold', 'smart', 'honor'],
  'founder-burnout': ['honor', 'cautious', 'bold'],
  'viral-bug': ['bold', 'cautious', 'harsh'],
  'big-customer-churn': ['honor', 'cheap', 'harsh'],
  'open-office-noise': ['smart', 'honor', 'cheap'],
  'acqui-whisper': ['smart', 'honor', 'bold'],
  'refund-wave': ['honor', 'smart', 'cheap'],
  'beta-flop': ['smart', 'bold', 'cautious'],
  'rival-leak': ['honor', 'harsh', 'cautious'],
  'mentor-offer': ['smart', 'cautious', 'cheap'],
  'data-loss-scare': ['smart', 'cheap', 'harsh'],
  'price-hike': ['smart', 'bold', 'honor'],
  'team-conflict': ['honor', 'smart', 'cheap'],
  'grant-chance': ['smart', 'cheap', 'cautious'],
  'partner-trust': ['smart', 'bold', 'cautious'],
  'media-interview': ['bold', 'cautious', 'cheap'],
  'domain-lapse': ['cheap', 'smart', 'bold'],
  'feature-creep': ['smart', 'cautious', 'bold'],
  'customer-love': ['bold', 'smart', 'honor'],
  'hosting-outage-vendor': ['honor', 'smart', 'cheap'],
  'salary-ask': ['honor', 'smart', 'bold'],
  'bad-press': ['honor', 'harsh', 'smart'],
  'pricing-test': ['bold', 'smart', 'cautious'],
  'cofounder-vision': ['smart', 'honor', 'harsh'],
  'late-delivery': ['honor', 'cheap', 'harsh'],
  'seasonal-dip': ['smart', 'cautious', 'bold'],
  'intern-idea': ['bold', 'smart', 'cautious'],
  'data-request': ['smart', 'bold', 'harsh'],
  'api-abuse': ['smart', 'harsh', 'bold'],
  'ceo-burnout-friend': ['honor', 'cautious', 'honor'],
  'bank-freeze': ['smart', 'cautious', 'cheap'],
  'open-source-fork': ['honor', 'bold', 'cautious'],
  'office-lease': ['smart', 'cheap', 'cautious'],
  'referral-program': ['smart', 'bold', 'cautious'],
  'onboarding-fix': ['smart', 'cheap', 'cautious'],
  'legal-contract': ['smart', 'bold', 'cautious'],
  'team-offsite': ['honor', 'cautious', 'cheap'],
  'founder-media-deal': ['bold', 'cautious', 'harsh'],
  'chargeback-wave': ['smart', 'cheap', 'honor'],
  'time-zone-bug': ['honor', 'cheap', 'bold'],
  'talent-referral': ['smart', 'honor', 'bold'],
  'stolen-laptop': ['cautious', 'cheap', 'harsh'],
  'review-site': ['cheap', 'bold', 'smart'],
  'partner-exclusive': ['smart', 'bold', 'cautious'],
  'customer-lawsuit-threat': ['honor', 'smart', 'harsh'],
  'innovation-day': ['smart', 'bold', 'cautious'],
  'overseas-client': ['smart', 'bold', 'cautious'],
  'mood-slump': ['smart', 'honor', 'harsh'],
  'rival-hire': ['smart', 'cautious', 'cheap'],
  'viral-luck': ['bold', 'cautious'],
  'new-taxes': ['honor', 'cheap', 'bold', 'honor'],
  'poach-attempt': ['honor', 'smart', 'honor'],
  'internet-shutdown': ['cautious', 'cheap'],
  'data-leak-scare': ['honor', 'smart', 'cautious'],
  'own-data-breach': ['cheap', 'cautious', 'honor', 'honor'],
  'key-client-threat': ['honor', 'cheap', 'smart', 'smart'],
  'karma': ['honor', 'harsh'],
  'buyout-offer': ['smart', 'bold'],
  'final-storm': ['cautious', 'bold', 'smart', 'honor'],
  'legacy-question': ['smart', 'honor'],
  'arc-angel-1': ['bold', 'smart', 'cautious'], 'arc-angel-2': ['honor', 'smart', 'smart'], 'arc-angel-3': ['bold', 'cautious', 'honor'],
  'arc-tender-1': ['smart', 'cautious', 'cautious'], 'arc-tender-2': ['honor', 'cautious', 'smart'], 'arc-tender-3': ['smart', 'bold', 'cautious'],
  'arc-clone-1': ['harsh', 'bold', 'honor'], 'arc-clone-2': ['honor', 'cheap', 'smart'], 'arc-clone-3': ['cheap', 'honor', 'cautious'],
  'arc-friend-1': ['smart', 'honor', 'cautious'], 'arc-friend-2': ['bold', 'smart', 'harsh'], 'arc-friend-3': ['honor', 'smart', 'cautious'],
  'arc-genius-1': ['honor', 'cheap', 'harsh'], 'arc-genius-2': ['honor', 'cautious', 'harsh'], 'arc-genius-3': ['honor', 'smart', 'cheap'],
  'arc-family-1': ['honor', 'cautious', 'cheap'], 'arc-family-2': ['honor', 'cautious', 'cheap'], 'arc-family-3': ['honor', 'cautious'],
  'arc-mentor-1': ['smart', 'honor', 'cheap'], 'arc-mentor-2': ['honor', 'bold', 'cheap'], 'arc-mentor-3': ['smart', 'cautious', 'honor'],
  'arc-press-1': ['honor', 'smart', 'cautious'], 'arc-press-2': ['bold', 'cautious'], 'arc-press-3': ['honor', 'smart', 'cheap'],
  'arc-why-1': ['cheap', 'bold', 'honor'], 'arc-home-1': ['honor', 'cautious', 'smart'], 'arc-home-2': ['honor', 'cheap'], 'arc-home-3': ['cautious', 'bold'], 'arc-agents-1': ['smart', 'cautious'], 'arc-simple-1': ['smart', 'bold'], 'arc-nos-1': ['smart', 'cautious'],
  'arc-crash-1': ['bold', 'cautious'], 'arc-rebuild-1': ['smart', 'cautious'], 'arc-region-1': ['smart', 'cautious'],
  'arc-buyer-1': ['bold', 'cautious', 'cautious'], 'arc-salvage-1': ['smart', 'cautious', 'smart'], 'arc-license-1': ['honor', 'smart', 'cautious'], 'arc-cereal-1': ['bold', 'cheap', 'cautious'],
};

// ذاكرة النبرات: لو نفس النبرة اتكررت 3 مرات، الفريق يبدأ يبني صورة عنك
export const PATTERN_LINES = {
  honor: 'الفريق بدأ يعرفك: قائد يدفع ثمن المبدأ. سمعتك الداخلية تسبق قراراتك.',
  cheap: 'الفريق بدأ يلاحظ النمط: الحل الأرخص أولًا. البعض صار يجهز سيرته الذاتية «احتياطًا».',
  bold: 'الفريق اعتاد إيقاعك: قرارات كبيرة ومتتالية. الحماس مرتفع، والقلق أيضًا.',
  cautious: 'صاروا يقرأونك: قائد حذر. الاستقرار مطمئن، وبعض الطموحين بدأوا يضجرون.',
  harsh: 'الفريق تعلم أن يخافك قليلًا. الاحترام موجود، لكن الأحاديث الجانبية قلّت في حضرتك.',
  smart: 'الفريق صار يثق بحدسك التكتيكي: «خليه يفكر، هو بيلعبها صح غالبًا».',
};

// سمعة القيادة: تُقرأ من سجل النبرات وتظهر في تبويب الفريق، وتحدد الخيارات المفتوحة لاحقًا
export const TONE_LABELS = {
  honor: 'الشرف', cheap: 'التقشف', bold: 'الجرأة', cautious: 'الحذر', harsh: 'الصرامة', smart: 'الدهاء',
};
const LEADER_TITLES = {
  honor: ['قائد يُؤتمن', 'الفريق يثق بك حين يشتد الضغط، وهذا يفتح خيارات لا تظهر لغيرك (مصارحة، تضحيات مشتركة).'],
  cheap: ['حارس الميزانية', 'تعرف أين ذهب كل قرش. القص النظيف يصبح سلاحك في الأزمات المالية، لكن الطموحين يشمّون الاقتصاد.'],
  bold: ['مقامر محسوب', 'قراراتك تُحرّك الغرفة. الحماس يسبقك، والفريق يعرف أن السقوط وارد.'],
  cautious: ['قائد الاستقرار', 'تبني ببطء وتنجو طويلًا. الفرص الصاخبة تمر بك، والعواصف تمر عليك.'],
  harsh: ['قائد بلا مجاملة', 'يُنفَّذ ما تقول في الموعد، لكن الخوف يُنتج صمتًا، والصمت يخفي المشاكل.'],
  smart: ['لاعب شطرنج', 'تقرأ الطاولة قبل الجلوس إليها. المفاوضات وقراءة الخصوم تفتح لك أبوابًا لا يراها غيرك.'],
};
// الخيارات المقيدة المتاحة: tone -> وصف مختصر لما ينتظرك عند بلوغ الحد
export const GATE_HINTS = [
  { tone: 'honor', min: 4, text: 'اتصال شخصي بكبار العملاء عند الاختراق' },
  { tone: 'honor', min: 4, text: 'وقفة الفريق حين يُغريه عملاق تقني' },
  { tone: 'honor', min: 4, text: 'فتح الدفاتر للمصلحة طوعًا؛ وتأجيل الرواتب المشترك في العاصفة الأخيرة' },
  { tone: 'cheap', min: 4, text: 'قص التكاليف النظيف عند انهيار العملة' },
  { tone: 'smart', min: 4, text: 'فرض الشروط على العميل الكبير' },
];
export function leadershipProfile(state) {
  const t = (state.stats && state.stats.tones) || {};
  const entries = Object.keys(TONE_LABELS).map(k => [k, t[k] || 0]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, n]) => s + n, 0);
  if (total < 2) return null;
  const [top] = entries[0];
  const [title, desc] = LEADER_TITLES[top];
  const open = GATE_HINTS.filter(g => (t[g.tone] || 0) >= g.min);
  const near = GATE_HINTS.filter(g => (t[g.tone] || 0) < g.min && (t[g.tone] || 0) >= g.min - 1);
  return { top, title, desc, total, entries: entries.map(([k, n]) => ({ k, label: TONE_LABELS[k], n })), open, near };
}

// أصداء النمط: حين يتكرر القرار نفسه ثلاث مرات في آخر ستة قرارات، يقرأ لك الوادي النمط. نص فقط: لا يغيّر أي رقم ولا أي احتمال.
export const ECHO_LINES = {
  launch_feature: 'ثلاث إطلاقات في ستة أشهر. المنتج يكبر وأنت تسبقه، لكن الدين التقني لا ينسى من يتجاهله. السؤال: متى تتوقف لتسدد؟',
  marketing: 'الحملة الثالثة. الأرقام تتحرك طالما تدفع. اسأل نفسك ماذا يبقى حين يتوقف الصرف.',
  refactor: 'تنظيف بعد تنظيف. الكود أنقى، لكن العملاء لا يرون الكود. توازن النظافة والسرعة قرارك.',
  pivot: 'ثالث انعطاف قريب. المرونة قوة، والتشتت أيضًا. هل ما تغيّره هو الاتجاه أم الصبر؟',
  rest: 'راحة متكررة. العقل يشكرك، والمدرج يقصر. الراحة جزء من اللعبة حين تُؤخذ بوعي.',
  overwork: 'ثلاثة أشهر بلا نوم تقريبًا. الجسد يسجّل كل شيء ويحاسب لاحقًا. الحظ لا يحمي من هذا.',
  raise_prices: 'رفعت الأسعار مرة بعد مرة. من بقي يدفع لأنه يرى قيمة، ومن غادر لن يخبرك لماذا.',
  cut_costs: 'ثالث قصّ للتكاليف. المدرج أطول، والفريق يشعر. التقشف أداة وليس هوية.',
  sales_push: 'ثلاث دفعات مبيعات. الهاتف يصنع إيرادًا، لكنه يستهلكك. من سيبيع حين تتعب؟',
  dirty_trick: 'اللعبة القذرة تتكرر. السوق صغير، والذاكرة فيه طويلة. الحظ هنا يعمل ضدك أكثر مما تظن.',
  expand: 'توسع بعد توسع. الأسواق تفتح، والانتباه ينقسم. هل لديك ما يكفي من السيولة لتتحمل ريح معاكسة؟',
  layoff: 'ثالث تسريح. من بقي يحسب موعده. الفريق الخائف لا يبني.',
  partnership: 'شراكة بعد شراكة. الكبار يفتحون أبوابًا ويأخذون حصتهم من القرار. راقب من يملك الخيط.',
  focus_retention: 'ثلاثة أشهر لعملائك الحاليين. الأساس يتماسك، والجديد ينتظر. الصمود يُبنى هكذا.',
  fundraise: 'جولة ثالثة. المال يُشترى بجزء منك. تذكّر من يجلس حول الطاولة.',
};
// يعيد سطر الصدى إن بلغ القرار تكراره الثالث في آخر ستة قرارات ولم يُعرض في هذا التشغيل؛ وإلا null.
export function echoFor(state, intent) {
  const line = ECHO_LINES[intent]; if (!line) return null;
  const recent = (state.decisionsLog || []).slice(-6);
  const n = recent.filter((d) => d.intent === intent).length;
  const key = 'echo:' + intent;
  if (n < 3 || (state.flags && state.flags[key])) return null;
  state.flags = state.flags || {}; state.flags[key] = 1;
  return line;
}
