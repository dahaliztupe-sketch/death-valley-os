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
  loyal: ' — وأضاف: «أنا معاك فيها مهما كانت»',
  mercenary: ' — ثم سأل عن مستقبل الحوافز',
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
  'currency-crash': ['bold', 'honor'],
  'funding-winter': ['cautious', 'bold', 'smart'],
  'oss-competitor': ['smart', 'bold'],
  'server-outage': ['honor', 'cheap', 'cautious'],
  'viral-luck': ['bold', 'cautious'],
  'new-taxes': ['honor', 'cheap'],
  'poach-attempt': ['honor', 'smart', 'honor'],
  'internet-shutdown': ['cautious', 'cheap'],
  'data-leak-scare': ['honor', 'smart'],
  'karma': ['honor', 'harsh'],
  'buyout-offer': ['smart', 'bold'],
  'final-storm': ['cautious', 'bold', 'smart'],
  'legacy-question': ['smart', 'honor'],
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
