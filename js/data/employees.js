// الموظفون: الأدوار، السمات، توليد المرشحين، والوجوه التوليدية SVG.
import { remember } from '../engine/relations.js';

// V2: مسميات العصر الحالي. الرواتب مضبوطة بحيث يبقى متوسط القائمة 810$ كما كان،
// فإضافة المسميات لا ترفع كتلة الرواتب ولا تُحرّك المعايرة.
export const ROLES = [
  { id: 'dev', name: 'مطور', baseSalary: 900 },
  { id: 'design', name: 'مصمم', baseSalary: 750 },
  { id: 'marketing', name: 'تسويق', baseSalary: 700 },
  { id: 'sales', name: 'مبيعات', baseSalary: 700 },
  { id: 'legal', name: 'قانوني', baseSalary: 1000 },
  { id: 'ai', name: 'مهندس ذكاء اصطناعي', baseSalary: 1200 },
  { id: 'data', name: 'عالم بيانات', baseSalary: 1100 },
  { id: 'analyst', name: 'محلل بيانات', baseSalary: 800 },
  { id: 'devops', name: 'مهندس DevOps', baseSalary: 1000 },
  { id: 'security', name: 'أمن سيبراني', baseSalary: 1050 },
  { id: 'product', name: 'مدير منتج', baseSalary: 1150 },
  { id: 'ux', name: 'باحث تجربة مستخدم', baseSalary: 800 },
  { id: 'growth', name: 'نمو', baseSalary: 750 },
  { id: 'cs', name: 'نجاح عملاء', baseSalary: 650 },
  { id: 'ops', name: 'عمليات', baseSalary: 700 },
  { id: 'accounting', name: 'محاسب', baseSalary: 700 },
  { id: 'recruiting', name: 'توظيف', baseSalary: 700 },
  { id: 'qa', name: 'ضمان جودة', baseSalary: 700 },
  { id: 'content', name: 'محتوى', baseSalary: 550 },
  { id: 'intern', name: 'متدرب', baseSalary: 300 },
];

// V2: مستويات الهيكل. المتدرب رخيص وبطيء ويتعلم، والقائد يرفع إنتاجية من حوله ويكلّف أكثر.
// multiplier على الراتب الأساسي، speed على سرعة إنجاز المهام، leadBonus أثر على الفريق كله.
export const LEVELS = [
  { id: 'intern', name: 'متدرب', salaryMult: 0.55, speed: 0.55, learns: 0.9, leadBonus: 0 },
  { id: 'junior', name: 'موظف', salaryMult: 1.0, speed: 1.0, learns: 0.4, leadBonus: 0 },
  { id: 'senior', name: 'موظف أول', salaryMult: 1.45, speed: 1.3, learns: 0.2, leadBonus: 0 },
  { id: 'lead', name: 'قائد فريق', salaryMult: 1.9, speed: 1.15, learns: 0.1, leadBonus: 0.12 },
  { id: 'manager', name: 'مدير', salaryMult: 2.6, speed: 0.9, learns: 0.05, leadBonus: 0.2 },
];

export function levelById(id) {
  return LEVELS.find(l => l.id === id) || LEVELS[1];
}

export const TRAITS = [
  {
    id: 'toxic-genius', name: 'العبقري السام',
    desc: 'ينهي المهام بسرعة مضاعفة، لكنه يسمم ولاء الفريق ويضيف دينًا تقنيًا.',
    speedMult: 2.0, salaryMult: 1.5,
  },
  {
    id: 'team-glue', name: 'صمغ الفريق',
    desc: 'يرفع ولاء ومعنويات من حوله كل شهر.',
    speedMult: 0.9, salaryMult: 1.1,
  },
  {
    id: 'mercenary', name: 'المرتزق',
    desc: 'ممتاز وغالٍ، ويهرب فور اقتراب السفينة من الغرق.',
    speedMult: 1.2, salaryMult: 1.6,
  },
  {
    id: 'workaholic', name: 'مدمن العمل',
    desc: 'إنتاجية عالية، وتوتره يتراكم حتى ينفجر.',
    speedMult: 1.4, salaryMult: 1.2,
  },
  {
    id: 'slacker', name: 'المتهرب',
    desc: 'يختفي عند الحاجة. رخيص مقابل مهارته، وهذا هو الفخ.',
    speedMult: 0.6, salaryMult: 0.7,
  },
  {
    id: 'visionary', name: 'صاحب الرؤية',
    desc: 'يرفع ملاءمة المنتج للسوق ببطء كل شهر، ويكره المهام المملة.',
    speedMult: 1.0, salaryMult: 1.3,
  },
  {
    id: 'loyal', name: 'المخلص',
    desc: 'يبقى معك في العاصفة، ويعمل فوق طاقته بلا شكوى.',
    speedMult: 1.0, salaryMult: 0.9,
  },
  {
    id: 'drama', name: 'صانع الدراما',
    desc: 'كل أسبوع أزمة جديدة. يرفع توتر الفريق كله.',
    speedMult: 1.0, salaryMult: 0.95,
  },
];

const MALE_NAMES = ['كريم', 'يوسف', 'عمر', 'طارق', 'مازن', 'هشام', 'زياد', 'سليم', 'نادر', 'فارس', 'آدم', 'باسل'];
const FEMALE_NAMES = ['ليلى', 'سارة', 'نور', 'مريم', 'هدى', 'جنى', 'ريم', 'سلمى', 'دانا', 'ياسمين', 'فرح', 'ملك'];
const SURNAMES = ['الحداد', 'منصور', 'الشاذلي', 'عبد النور', 'السيد', 'قنديل', 'حلمي', 'بركات', 'الزيات', 'فوزي', 'عاشور', 'نصار'];

export function levelName(id) { return levelById(id).name; }

export function roleName(roleId) {
  return (ROLES.find(r => r.id === roleId) || ROLES[0]).name;
}

export function traitById(id) { return TRAITS.find(t => t.id === id) || null; }

export function genCandidate(rng, month, candidateCostMult = 1) {
  const role = rng.pick(ROLES);
  const trait = rng.pick(TRAITS);
  const female = rng.chance(0.45);
  const first = female ? rng.pick(FEMALE_NAMES) : rng.pick(MALE_NAMES);
  const skill = rng.int(2, 9);
  const salary = Math.round(
    (role.baseSalary * (0.55 + skill / 6) * trait.salaryMult * candidateCostMult) / 10
  ) * 10;
  return {
    id: `cand-${month}-${rng.int(1000, 9999)}`,
    name: `${first} ${rng.pick(SURNAMES)}`,
    female,
    role: role.id,
    // المستوى من المهارة وقت التوظيف: متدرب/موظف/موظف أول. القائد يُرقّى لاحقًا بقرار اللاعب.
    level: skill >= 8 ? 'senior' : (skill >= 5 ? 'junior' : 'intern'),
    trait: trait.id,
    salary,
    skill,
    loyalty: rng.int(35, 70),
    stress: rng.int(10, 30),
    ego: rng.int(15, 90),
    months: 0,
    face: {
      female,
      skin: rng.pick(['#e8b98a', '#d9a066', '#b57a4a', '#8d5a34', '#f0c8a0']),
      hair: rng.pick(['#1a1a1a', '#3b2a1a', '#0d0d0f', '#4a4a52', '#2e1f14']),
      hairStyle: rng.int(0, 3),
      hijab: female && rng.chance(0.55),
      glasses: rng.chance(0.25),
      seed: rng.int(0, 9999),
    },
  };
}

// بورتريهات فحمية حقيقية (مرحلة د): تسعة مقصوصة من لوحة الشخصيات المعتمدة في الاتجاه الفني،
// وعشرة مولّدة بدفعة إضافية بنفس الستايل (فحم + إضاءة فوسفور خضراء، seeds مختلفة).
// الاختيار ثابت لكل موظف (seed)، ويحترم الحجاب والنوع. التوتر يغمق ويشحب البورتريه
// ويضيف حجاب ضغط فوقه بدل تشويه الملامح كما كان في وجوه SVG.
const PORTRAITS = {
  male: [['yazan', '35% 28%'], ['omar', '45% 22%'], ['tariq', '40% 22%'], ['hassan', '35% 28%'], ['kareem', '45% 26%'], ['nader', '40% 28%'], ['saif', '50% 30%'], ['walid', '50% 32%'], ['amin', '55% 30%'], ['sherif', '45% 28%'], ['team:emp-1', '50% 20%'], ['team:emp-3', '50% 22%'], ['team:emp-4', '50% 20%']],
  female: [['fatima', '30% 26%'], ['salma', '45% 28%'], ['dina', '50% 32%'], ['farah', '50% 30%'], ['rania', '50% 30%'], ['team:emp-2', '50% 20%'], ['team:emp-5', '50% 22%']],
  hijab: [['leen', '45% 22%'], ['nour', '45% 22%'], ['mona', '50% 32%'], ['asma', '50% 30%'], ['team:emp-0', '45% 20%']],
};
// خريطة slug→موضع الاقتصاص المضبوط يدويًا، تستخدمها بطاقات الأزمات أيضًا بدل موضع عام كان يقطع الأذقان.
export const PORTRAIT_POS = Object.fromEntries([...PORTRAITS.male, ...PORTRAITS.female, ...PORTRAITS.hijab]);
// بورتريه المؤسس: شخصية من الخلف أمام شاشات CRT في جراج ليلي (بلا ملامح، محايد النوع).
export const FOUNDER_PORTRAIT = { slug: 'founder', pos: '50% 40%' };

export function portraitHTML(face, stress = 20) {
  // حفظ قديم بلا وجه: صورة محايدة بدل انهيار اللوحة كلها
  if (!face || typeof face !== 'object') face = { seed: 0 };
  const pool = face.hijab ? PORTRAITS.hijab : face.female ? PORTRAITS.female : PORTRAITS.male;
  const [slug, pos] = pool[Math.abs(face.seed || 0) % pool.length];
  const s = Math.max(0, Math.min(100, stress));
  const filt = `brightness(${(1 - s * 0.0032).toFixed(3)}) saturate(${(1 - s * 0.004).toFixed(3)}) contrast(${(1 + s * 0.0015).toFixed(3)})`;
  const veil = s > 55 ? `<div class="stress-veil" style="opacity:${(((s - 55) / 45) * 0.85).toFixed(2)}"></div>` : '';
  return `<img src="${slug.startsWith('team:') ? `assets/team/${slug.slice(5)}.webp` : `assets/portraits/${slug}.jpg`}" alt="بورتريه الموظف" loading="lazy" style="object-position:${pos};filter:${filt}">${veil}`;
}

// وجه SVG توليدي: يتجه نحو الحزن والتوتر كلما ارتفع التوتر، وهالات سوداء تحت العين.
export function faceSVG(face, stress = 20) {
  const s = Math.max(0, Math.min(100, stress));
  const browTilt = (s / 100) * 10 - 3;      // الحواجب تميل للأسفل مع التوتر
  const mouthCurve = 6 - (s / 100) * 12;    // الابتسامة تنقلب عبوسًا
  const eyeBag = (s / 100) * 3;             // هالات سوداء
  const pupilY = 42 + (s / 100) * 2;
  const skinShadow = s > 60 ? 'fill-opacity="0.25"' : 'fill-opacity="0.1"';

  const hairTop = face.hijab
    ? `<path d="M20 34 Q20 8 50 8 Q80 8 80 34 L80 52 Q80 40 50 40 Q20 40 20 52 Z" fill="#3a4a5a"/>
       <path d="M22 34 Q22 12 50 12 Q78 12 78 34 L76 36 Q76 16 50 16 Q24 16 24 36 Z" fill="#4a5f75"/>`
    : face.hairStyle === 0
      ? `<path d="M22 32 Q24 10 50 10 Q76 10 78 32 L74 34 Q70 18 50 18 Q30 18 26 34 Z" fill="${face.hair}"/>`
      : face.hairStyle === 1
        ? `<path d="M20 34 Q20 8 50 8 Q80 8 80 34 L80 40 Q72 22 50 22 Q28 22 20 40 Z" fill="${face.hair}"/>`
        : face.hairStyle === 2
          ? `<path d="M24 30 Q28 12 50 12 Q72 12 76 30 L72 32 Q66 20 50 20 Q34 20 28 32 Z" fill="${face.hair}"/>`
          : `<path d="M26 28 Q32 14 50 14 Q68 14 74 28 Q66 20 50 20 Q34 20 26 28 Z" fill="${face.hair}"/>`;

  const glasses = face.glasses
    ? `<circle cx="38" cy="44" r="7" fill="none" stroke="#222" stroke-width="1.6"/>
       <circle cx="62" cy="44" r="7" fill="none" stroke="#222" stroke-width="1.6"/>
       <line x1="45" y1="44" x2="55" y2="44" stroke="#222" stroke-width="1.6"/>`
    : '';

  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="وجه الموظف">
  <circle cx="50" cy="50" r="48" fill="#0d1218"/>
  <ellipse cx="50" cy="52" rx="26" ry="30" fill="${face.skin}"/>
  ${hairTop}
  <ellipse cx="38" cy="${47 + eyeBag}" rx="5" ry="${1.5 + eyeBag * 0.5}" fill="#3a2a20" ${skinShadow}/>
  <ellipse cx="62" cy="${47 + eyeBag}" rx="5" ry="${1.5 + eyeBag * 0.5}" fill="#3a2a20" ${skinShadow}/>
  <circle cx="38" cy="${pupilY}" r="3" fill="#1a1a1a"/>
  <circle cx="62" cy="${pupilY}" r="3" fill="#1a1a1a"/>
  <line x1="32" y1="${34 + browTilt}" x2="44" y2="${36 - browTilt}" stroke="#2a1c12" stroke-width="2.4" stroke-linecap="round"/>
  <line x1="56" y1="${36 - browTilt}" x2="68" y2="${34 + browTilt}" stroke="#2a1c12" stroke-width="2.4" stroke-linecap="round"/>
  ${glasses}
  <path d="M40 68 Q50 ${68 + mouthCurve} 60 68" fill="none" stroke="#7a4a34" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;
}

// ردود المحادثة الفردية — تعكس الولاء والتوتر والغرور والراتب.
export function chatLines(emp, avgSalaryForRole) {
  const lines = [];
  const t = traitById(emp.trait);
  if (emp.stress > 70) lines.push('«بصراحة؟ لم أنم منذ أيام. لو استمر الضغط هكذا سأنفجر أو أستقيل، أيهما أسبق.»');
  else if (emp.stress > 45) lines.push('«الشغل كثير هذه الأيام، لكنني صامد. فقط لا تضف مهمة أخرى هذا الشهر.»');
  else lines.push('«الأمور تحت السيطرة من جهتي. أعطني مهمة واضحة وسأنجزها.»');

  if (emp.loyalty < 30) lines.push('«سأكون صريحًا: وصلتني عروض أخرى، وأنا أفكر فيها بجدية.»');
  else if (emp.loyalty > 70) lines.push('«أنا هنا لأنني أؤمن بما نبنيه، حتى لو تأخر الراتب يومًا. لا تخذلني.»');

  if (emp.salary < avgSalaryForRole * 0.85) lines.push('«أعرف أن راتبي أقل من السوق. أقدّر الظروف، لكن التقدير لا يدفع الإيجار.»');
  else if (emp.salary > avgSalaryForRole * 1.2) lines.push('«تدفع لي جيدًا، وأنا أستحق كل قرش. المهارة لها سعر.»');

  if (emp.ego > 70) lines.push('«نصف ما يعمل في هذا المنتج بسببي، وربما أكثر. أتمنى أن تلاحظ ذلك.»');
  if (t) lines.push(`«الناس يصفونني بـ"${t.name}"... ولهم في ذلك حديث طويل.»`);
  return lines;
}

// V2: برامج التدريب — الموظف يغيب عن العمل مدة البرنامج، ويعود بمهارة أعلى.
export const TRAINING = [
  { id: 'internal', name: 'تدريب داخلي على يد قائد', cost: 400, months: 1, gain: 1 },
  { id: 'institute', name: 'معهد متخصص (4 أسابيع)', cost: 1500, months: 1, gain: 2 },
  { id: 'corporate', name: 'برنامج شركة كبيرة (3 أشهر)', cost: 4000, months: 3, gain: 3 },
  { id: 'conference', name: 'مؤتمر دولي وورشة', cost: 2200, months: 1, gain: 1, reputation: 1 },
];

export function trainingById(id) { return TRAINING.find((t) => t.id === id) || null; }

// ترقية بقرار اللاعب: المستوى التالي يرفع الراتب بنسبة فرق المعامل، ويغيّر علاقته بك.
export function promoteEmployee(state, empId) {
  const emp = (state.employees || []).find((e) => e.id === empId);
  if (!emp) return { ok: false, reason: 'not-found' };
  const i = LEVELS.findIndex((l) => l.id === emp.level);
  if (i < 0 || i >= LEVELS.length - 1) return { ok: false, reason: 'top' };
  const from = LEVELS[i], to = LEVELS[i + 1];
  emp.salary = Math.round((emp.salary * (to.salaryMult / from.salaryMult)) / 10) * 10;
  emp.level = to.id;
  emp.loyalty = Math.max(0, Math.min(100, emp.loyalty + 12));
  emp.ego = Math.max(0, Math.min(100, emp.ego + 8));
  emp.stress = Math.max(0, Math.min(100, emp.stress + 4));
  remember(emp, 'promoted', state.month);
  return { ok: true, level: to.id, salary: emp.salary };
}

// يرسل موظفًا للتدريب: يدفع الآن، ويغيب حتى الشهر المحدد، ويعود بمهارة أعلى.
export function sendToTraining(state, empId, programId) {
  const prog = trainingById(programId);
  const emp = (state.employees || []).find((e) => e.id === empId);
  if (!prog || !emp) return { ok: false, reason: 'not-found' };
  if (emp.trainingUntil && emp.trainingUntil > state.month) return { ok: false, reason: 'already' };
  if ((state.cash || 0) < prog.cost) return { ok: false, reason: 'cash' };
  state.cash -= prog.cost;
  if (typeof remember === 'function') remember(emp, 'trained', state.month);
  emp.trainingUntil = state.month + prog.months;
  emp.trainingGain = prog.gain;
  emp.trainingName = prog.name;
  if (prog.reputation) state.reputation = (state.reputation || 0) + prog.reputation;
  return { ok: true, emp, prog };
}

// مخاطرة التدريب الشهرية: عائد من تدريب بلا ترقية ولا زيادة يفقد الثقة تدريجيًا، وقد يرحل.
// تُنادى في نهاية كل شهر. تعيد قائمة الرسائل للسجل.
export function trainingDrift(state) {
  const out = [];
  for (const e of [...(state.employees || [])]) {
    if (!e.returnedAt) continue;
    const promoted = e.returnLevel && LEVELS.findIndex((l) => l.id === e.level) > LEVELS.findIndex((l) => l.id === e.returnLevel);
    const paid = typeof e.returnSalary === 'number' && e.salary > e.returnSalary;
    if (promoted || paid) { delete e.returnedAt; delete e.returnLevel; delete e.returnSalary; continue; }
    const waited = state.month - e.returnedAt;
    if (waited < 2) continue;
    e.loyalty = Math.max(0, e.loyalty - 6);
    e.stress = Math.min(100, e.stress + 4);
    if (waited === 2) out.push(`${e.name} عاد من التدريب ولا زيادة ولا ترقية — بدأ يسأل عن جدوى ما تعلّمه.`);
    if (e.loyalty <= 22) {
      state.employees = state.employees.filter((x) => x.id !== e.id);
      out.push(`${e.name} استقال: دفع شهرًا من عمره في تدريب دفعته أنت، ولم يجد بعده ما يستحق البقاء.`);
    }
  }
  return out;
}

// يُنادى في نهاية الشهر: من انتهى تدريبه يعود بمهارته الجديدة.
export function tickTraining(state) {
  const done = [];
  for (const e of (state.employees || [])) {
    if (e.trainingUntil && state.month >= e.trainingUntil) {
      e.skill = Math.min(10, (e.skill || 5) + (e.trainingGain || 1));
      // الترقية من المهارة لا تُنزل من رُقّي إلى قائد أو مدير بقرار اللاعب
      const bySkill = e.skill >= 8 ? 'senior' : (e.skill >= 5 ? 'junior' : 'intern');
      if (LEVELS.findIndex(l => l.id === bySkill) > LEVELS.findIndex(l => l.id === e.level)) e.level = bySkill;
      e.justReturned = state.month;
      // مخاطرة التدريب: يعود بمهارة أعلى، وبتوقع أعلى معها. من دفع ثمن مهارته ينتظر أن تُقرأ.
      e.returnedAt = state.month;
      e.returnLevel = e.level;
      e.returnSalary = e.salary;
      e.ego = Math.min(100, (e.ego || 0) + 8);
      e.stress = Math.min(100, (e.stress || 0) + 8);
      done.push(e);
      delete e.trainingUntil; delete e.trainingGain; delete e.trainingName;
    }
  }
  return done;
}
