// قصص الفريق: أحداث شخصية لموظف حقيقي باسمه ووجهه وسببه (V2 طور 7).
// القاعدة: كل حدث يختار موظفًا محددًا (محدد حتمي لا عشوائي)، ويكتب النص حول أرقامه الحقيقية،
// ويترك أثرًا في ولائه/مهارته/راتبه، ويُسجّل ذكرى تظهر في بطاقته لاحقًا.
// المحدد حتمي لأن الحدث يُبنى مرتين: مرة عند العرض ومرة عند الحسم — فلا يجوز أن يتغير الشخص بينهما.

import { roleName, levelName, LEVELS } from './employees.js';
import { remember } from '../engine/relations.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const money = (n) => `${Math.round(n)} دولار`;
// صيغة الأشهر بالعربية: 1 شهر، 2 شهران، 3-10 أشهر، وما فوقها شهرًا
const monthsAr = (n) => (n === 1 ? 'شهر' : n === 2 ? 'شهران' : n <= 10 ? `${n} أشهر` : `${n} شهرًا`);
const working = (s) => (s.employees || []).filter((e) => !(e.trainingUntil && e.trainingUntil > s.month));
// الاحتياط: لو لم يوجد الشخص المثالي، يقع الحدث على أول موظف متاح — القصة تبقى وتتغير التفاصيل.
const any = (s) => working(s)[0] || null;

// المحددات: دوال نقية من الحالة (بلا rng) حتى تصلح داخل when وفي بناء النص.
const SEL = {
  raise: (s) => {
    const a = working(s).filter((e) => (e.months || 0) >= 3);
    const e = [...a].sort((x, y) => (x.loyalty - y.loyalty) || ((y.months || 0) - (x.months || 0)))[0];
    return e && e.loyalty < 78 ? e : null;
  },
  burnout: (s) => {
    const e = [...working(s)].sort((x, y) => y.stress - x.stress)[0];
    return e && e.stress >= 55 ? e : null;
  },
  poach: (s) => {
    const e = [...working(s)].sort((x, y) => x.loyalty - y.loyalty)[0];
    return e && e.loyalty <= 48 ? e : null;
  },
  idea: (s) => {
    const e = [...working(s)].sort((x, y) => y.skill - x.skill)[0];
    return e && e.skill >= 5 ? e : null;
  },
  intern: (s) => working(s).find((e) => e.level === 'intern') || null,
  advance: (s) => {
    const a = working(s).filter((e) => (e.months || 0) >= 2);
    return a.length ? a[(s.month * 7 + 1) % a.length] : null;
  },
  conflict: (s) => {
    const a = [...working(s)].sort((x, y) => y.stress - x.stress);
    return a.length >= 2 ? [a[0], a[1]] : null;
  },
  returned: (s) => working(s).find((e) => e.justReturned && s.month - e.justReturned <= 1) || null,
  overtime: (s) => {
    const e = [...working(s)].sort((x, y) => y.ego - x.ego)[0];
    return e && e.ego >= 55 ? e : null;
  },
};

// يقرأ الموظف المستهدف من الأعلام (نفسه بين العرض والحسم) ثم ينظّف العلم بعد الاستخدام.
const targetKey = (id) => `teamTarget:${id}`;
function pin(state, id, emp) {
  if (!state.flags[targetKey(id)] && emp) state.flags[targetKey(id)] = emp.id;
  return emp;
}
function tgt(state, id) {
  const saved = state.flags[targetKey(id)];
  const emp = saved ? (state.employees || []).find((e) => e.id === saved) : null;
  delete state.flags[targetKey(id)];
  return emp || null;
}
const rank = (id) => LEVELS.findIndex((l) => l.id === id);

export const TEAM_EVENTS = [
  // ---------------- 1) طلب زيادة ----------------
  {
    id: 'team-raise', team: true, weight: 5, minMonth: 3, needsStaff: true,
    headline: 'طلب زيادة في نهاية اليوم',
    when: (s) => !!any(s),
    buildChoices(state) {
      const emp = pin(state, 'team-raise', SEL.raise(state) || any(state));
      if (!emp) return null;
      return {
        actors: [emp.id],
        narrative: `«${emp.name}» أغلق الباب وجلس. ورقته على الطاولة: ${money(emp.salary)} شهريًا، ${roleName(emp.role)} بمستوى ${levelName(emp.level)}${emp.months >= 1 ? `، و${monthsAr(emp.months)} في الشركة` : ''}. قال إنه لا يريد خصومة، فقط أن يعرف أن رقمه يُراجع مثل أي رقم آخر هنا.`,
        choices: [
          { label: `طابق السوق: ارفع راتبه إلى ${money(emp.salary * 1.3)}`,
            result: 'وقّعت الزيادة في نفس الجلسة. خرج من مكتبك ووجهه مختلف، وفي الشهر التالي بدأ يشرح للجدد كيف تُدار الأمور هنا. الزيادة كلفت، لكن سعر البديل كان أعلى.',
            apply: (s) => {
              const e = tgt(s, 'team-raise'); if (!e) return {};
              e.salary = Math.round((e.salary * 1.3) / 10) * 10;
              e.loyalty = clamp(e.loyalty + 14, 0, 100); e.stress = clamp(e.stress - 6, 0, 100);
              remember(e, 'raise-matched', s.month);
              return { mental: -1 };
            } },
          { label: 'وعده بمراجعة مكتوبة بعد ثلاثة أشهر',
            result: 'كتبت الوعد في بريد ورقّعته. هو قرأه مرتين وسأل: «ومن سيذكّرك؟». ضحكت، ولم يضحك. الوعد المؤجل يُحسب مرة واحدة فقط، والمرة القادمة سيأتي بورقة أخرى.',
            apply: (s) => {
              const e = tgt(s, 'team-raise'); if (!e) return {};
              e.loyalty = clamp(e.loyalty - 10, 0, 100); e.ego = clamp(e.ego + 4, 0, 100); e.stress = clamp(e.stress + 5, 0, 100);
              remember(e, 'raise-promised', s.month);
              return { mental: 1 };
            } },
          { label: 'أره الأرقام الحقيقية واطلب منه أن يصبر معك',
            result: 'فتحت الدفتر وشرحت كم يتبقى في الخزينة وكم شهرًا أمامنا. سكت طويلًا ثم قال: «لو أن أحدًا شرح لي هذا من قبل لما احتجت أن أسأل». الصدق لم يدفع راتبه، لكنه دفع شيئًا آخر.',
            apply: (s) => {
              const e = tgt(s, 'team-raise'); if (!e) return {};
              e.loyalty = clamp(e.loyalty - 4, 0, 100);
              remember(e, 'raise-honest', s.month);
              return { morale: 1, mental: -2 };
            } },
          { label: 'ارفض بحدّة: «لا أحد يبتزني بعرض في مكتبي»',
            result: 'قلتها بصوت عالٍ، وسمعها من في الخارج. خرج بلا كلمة. أنت محق في المبدأ: العرض سلاح تفاوض، ومن يقبل الابتزاز يُبتز مرتين. لكنه سيحدّث نفسه الآن عن الرجل الذي رفض أن يسمعه، لا عن المبدأ.',
            apply: (s) => {
              const e = tgt(s, 'team-raise'); if (!e) return {};
              e.loyalty = clamp(e.loyalty - 16, 0, 100); e.ego = clamp(e.ego - 12, 0, 100); e.stress = clamp(e.stress + 10, 0, 100);
              remember(e, 'refused-harshly', s.month);
              return { mental: 2 };
            } },
        ],
      };
    },
  },

  // ---------------- 2) الانهيار ----------------
  {
    id: 'team-burnout', team: true, weight: 5, minMonth: 3, needsStaff: true,
    headline: 'من ينهار أولًا',
    when: (s) => !!any(s),
    buildChoices(state) {
      const emp = pin(state, 'team-burnout', SEL.burnout(state) || any(state));
      if (!emp) return null;
      return {
        actors: [emp.id],
        narrative: `«${emp.name}» بدأ يتأخر عن الاجتماعات الصباحية وينكر أن هناك مشكلة. التوتر عنده ${emp.stress} من 100، ومهامه لم تنقص لأن أحدًا لم يسأله إن كان يستطيع. أرسل لك رسالة الساعة الثانية فجرًا: «أنا بخير». هذه العبارة بالتحديد هي التي لا تعني شيئًا.`,
        choices: [
          { label: 'أوقفه أسبوعين بأجر كامل',
            result: 'أخذ إجازته بصعوبة، وبعد يومين كتب في مجموعة الفريق: «أول مرة أنام ثماني ساعات منذ سنة». عاد أهدأ، والمهام التي كانت عليه انتظرت — وهذا كان الثمن الحقيقي.',
            apply: (s) => {
              const e = tgt(s, 'team-burnout'); if (!e) return {};
              e.stress = clamp(e.stress - 35, 0, 100); e.loyalty = clamp(e.loyalty + 12, 0, 100);
              remember(e, 'given-rest', s.month);
              return { cash: -Math.round(e.salary * 0.5), pmf: -1 };
            } },
          { label: 'وزّع نصف مهامه على الفريق',
            result: 'وزّعت الحمل على ثلاثين كتفًا بدل كتف واحد. انتهت المهام في موعدها، لكنك رأيت في عيون الباقين السؤال نفسه: «ومتى يأتي دوري أنا؟».',
            apply: (s) => {
              const e = tgt(s, 'team-burnout'); if (!e) return {};
              e.stress = clamp(e.stress - 20, 0, 100); e.loyalty = clamp(e.loyalty + 6, 0, 100);
              remember(e, 'load-shared', s.month);
              return { morale: -5, pmf: 1 };
            } },
          { label: 'شهر آخر: الموعد النهائي لا ينتظر',
            result: 'قلت له إن هذا الشهر الأخير بهذا الضغط. هو فهم الجملة كما هي: أنت تعرف، وأنت اخترت. سلّم العمل في موعده، ودفع الثمن من مكان لا يظهر في تقريرك.',
            apply: (s) => {
              const e = tgt(s, 'team-burnout'); if (!e) return {};
              e.stress = clamp(e.stress + 15, 0, 100); e.loyalty = clamp(e.loyalty - 14, 0, 100);
              remember(e, 'pushed-through-burnout', s.month);
              return { pmf: 2, mental: -2 };
            } },
        ],
      };
    },
  },

  // ---------------- 3) عرض من منافس ----------------
  {
    id: 'team-poach', team: true, weight: 4, minMonth: 4, needsStaff: true,
    headline: 'عرض على الطاولة',
    when: (s) => !!any(s),
    buildChoices(state) {
      const emp = pin(state, 'team-poach', SEL.poach(state) || any(state));
      if (!emp) return null;
      return {
        actors: [emp.id],
        narrative: `شركة في نفس المدينة عرضت على «${emp.name}» راتبًا أعلى 40% ومسمى أعلى. هو ${roleName(emp.role)} ${levelName(emp.level)}، وولاؤه ${emp.loyalty} من 100 — أي أن عقله بدأ يحسب قبل أن يقرر. جاء ليخبرك بنفسه، وهذا في حد ذاته رسالة تريد أن تسمعها.`,
        choices: [
          { label: 'طابق العرض وارقِّ المسمى معه',
            result: 'جاءك بالعرض أولًا، فطابقته كاملًا وأضفت المسمى. قال إن أحدًا لم يفعل ذلك معه من قبل. الشركات الأخرى تشتري الناس بالمال؛ أنت اشتريت الصدق نفسه، وهذه أغلى.',
            apply: (s) => {
              const e = tgt(s, 'team-poach'); if (!e) return {};
              e.salary = Math.round((e.salary * 1.4) / 10) * 10;
              if (e.level !== 'senior' && e.level !== 'lead' && e.level !== 'manager') e.level = 'senior';
              e.loyalty = clamp(e.loyalty + 25, 0, 100); e.ego = clamp(e.ego + 5, 0, 100);
              remember(e, 'worth-matched', s.month);
              return { mental: -2 };
            } },
          { label: 'اعرض أسهمًا ووعدًا بمكان في القرار',
            result: 'لم تطابق الراتب، ففتحت له بابًا آخر: نسبة من الشركة ومقعدًا حين تُقرأ القرارات. وقع. المال الذي لم تدفعه الآن صار شريكًا في كل ما ستربحه لاحقًا.',
            apply: (s) => {
              const e = tgt(s, 'team-poach'); if (!e) return {};
              e.loyalty = clamp(e.loyalty + 14, 0, 100);
              remember(e, 'equity-promise', s.month);
              return { mental: -3 };
            } },
          { label: 'قل له إن الباب مفتوح ولا تقايض',
            result: 'قلت إنه حر، وإن الباب لن يُغلق في وجهه. لم يقرر في الجلسة، وخرج مثقلًا بجملة لا يعرف كيف يرد عليها: أن أحدًا لا يقايضه.',
            apply: (s, rng) => {
              const e = tgt(s, 'team-poach'); if (!e) return {};
              if (rng.chance(0.45)) {
                s.employees = (s.employees || []).filter((x) => x.id !== e.id);
                return { morale: -6, mental: -4 };
              }
              e.loyalty = clamp(e.loyalty - 8, 0, 100);
              remember(e, 'door-left-open', s.month);
              return { morale: 2, reputation: 1 };
            } },
          { label: 'اطرده من مكتبك: «امشِ الآن، لا أفاوض من جاءني بعرض»',
            result: 'فتحت له الباب بيدك. الفريق عرف الخبر قبل أن يصل بيته. أنت أرسلت رسالة واضحة: الولاء لا يُساوم. والرسالة التي وصلتهم فعلًا: من يفكر في الرحيل يُطرد قبل أن يرحل.',
            apply: (s) => {
              const e = tgt(s, 'team-poach'); if (!e) return {};
              const severance = Math.round(e.salary);
              s.employees = (s.employees || []).filter((x) => x.id !== e.id);
              for (const x of s.employees) remember(x, 'saw-firing', s.month);
              return { cash: -severance, morale: -7, reputation: -1, mental: -2 };
            } },
        ],
      };
    },
  },

  // ---------------- 4) فكرة من تحت ----------------
  {
    id: 'team-idea', team: true, weight: 5, minMonth: 3, needsStaff: true,
    headline: 'فكرة من تحت',
    when: (s) => !!any(s),
    buildChoices(state) {
      const emp = pin(state, 'team-idea', SEL.idea(state) || any(state));
      if (!emp) return null;
      return {
        actors: [emp.id],
        narrative: `«${emp.name}» بنى في وقت فراغه نموذجًا صغيرًا: ميزة لم يطلبها أحد منه. عرضها في خمس دقائق ويداه ترتجفان قليلًا. الفكرة نفسها قابلة للنقاش، لكن ما تراه أمامك نادر: شخص يفكر في منتجك وهو غير مطالب بذلك.`,
        choices: [
          { label: 'تبنَّها رسميًا واذكر اسمه أمام الجميع',
            result: 'أعلنت في اجتماع الاثنين أن الميزة فكرة «' + emp.name + '». رأيت وجهه حينها. بعد أسبوعين جاءك اثنان من الفريق بأفكارهما الخاصة، وهذا كان الربح الحقيقي.',
            apply: (s) => {
              const e = tgt(s, 'team-idea'); if (!e) return {};
              e.loyalty = clamp(e.loyalty + 16, 0, 100); e.ego = clamp(e.ego + 3, 0, 100);
              remember(e, 'idea-credited', s.month);
              return { pmf: 2, techDebt: 3, reputation: 2 };
            } },
          { label: 'خذها في خطة الربع بلا اسم',
            result: 'دخلت الميزة الخطة باسم المنتج لا باسم صاحبها. لم يشتكِ. لكنه توقف عن إرسال أي نموذج بعد ذلك، وهذه هي الطريقة التي يموت بها شيء لا يظهر في أي تقرير.',
            apply: (s) => {
              const e = tgt(s, 'team-idea'); if (!e) return {};
              e.loyalty = clamp(e.loyalty - 12, 0, 100); e.ego = clamp(e.ego - 6, 0, 100);
              remember(e, 'idea-taken', s.month);
              return { pmf: 1 };
            } },
          { label: 'ارفضها بأدب: التركيز أولًا',
            result: 'شرحت له لماذا لا ندخل هذا الباب الآن. فهم، وقال إنه سيكملها في وقته. لم يقل إنه سيستمر في بناء أشياء لك بلا مقابل، وهذا ما فهمته من صمته.',
            apply: (s) => {
              const e = tgt(s, 'team-idea'); if (!e) return {};
              e.loyalty = clamp(e.loyalty - 6, 0, 100);
              remember(e, 'idea-killed', s.month);
              return { mental: 1 };
            } },
        ],
      };
    },
  },

  // ---------------- 5) خطأ المتدرب ----------------
  {
    id: 'team-intern', team: true, weight: 4, minMonth: 3, needsStaff: true,
    headline: 'خطأ المتدرب',
    when: (s) => !!any(s),
    buildChoices(state) {
      const emp = pin(state, 'team-intern', SEL.intern(state) || any(state));
      if (!emp) return null;
      return {
        actors: [emp.id],
        narrative: `«${emp.name}»، المتدرب، شغّل أمرًا على قاعدة بيانات الإنتاج. لا شيء ضاع نهائيًا، لكن ساعتين من الانقطاع تكفي ليصبح الخطأ حديث الشركة غدًا. عمره معك ${monthsAr(emp.months)}، ومهارته ${emp.skill} من 10، ويداه ترتجفان أكثر مما كانتا وقت عرض الفكرة.`,
        choices: [
          { label: 'اجلس معه وأصلحا الأمر أمام الفريق',
            result: 'أصلحت معه ما أفسده، وأمام الجميع لا خلف الأبواب. تعلّم في ساعتين ما لا تعلّمه دورة كاملة. وبعد أسبوع كان هو من يشرح للجديد كيف لا يتكرر الخطأ.',
            apply: (s) => {
              const e = tgt(s, 'team-intern'); if (!e) return {};
              e.skill = Math.min(10, e.skill + 2); e.loyalty = clamp(e.loyalty + 18, 0, 100);
              remember(e, 'intern-mentored', s.month);
              return { techDebt: 3, morale: 2 };
            } },
          { label: 'اطرده: خطأ بهذا الحجم لا يُشرح',
            result: 'خرج في نفس اليوم. الفريق شاهد، وسجّل الدرس: في هذا المكان الخطأ يُدفع ثمنه بشخص كامل. الجدد صاروا يخفون الأخطاء بدل أن يرفعوها، وهذا يظهر متأخرًا.',
            apply: (s) => {
              const e = tgt(s, 'team-intern'); if (!e) return {};
              s.employees = (s.employees || []).filter((x) => x.id !== e.id);
              for (const x of s.employees) remember(x, 'saw-firing', s.month);
              return { morale: -8, reputation: -1 };
            } },
          { label: 'اجعل الفريق يصلح النظام لا الخطأ',
            result: 'حوّلت الحادثة إلى مهمة: لماذا كان بيد متدرب أمر كهذا أصلًا؟ بعد أسبوع كان النظام يمنعه. أغلى من إصلاح الخطأ، وأرخص من تكراره.',
            apply: (s) => {
              const e = tgt(s, 'team-intern'); if (!e) return {};
              e.loyalty = clamp(e.loyalty + 6, 0, 100); e.stress = clamp(e.stress + 6, 0, 100);
              return { techDebt: -4, morale: 3, cash: -300 };
            } },
          { label: 'اصرخ فيه أمام الجميع',
            result: 'ارتفع صوتك حتى سمع من في الغرفة المجاورة. لن يكرر الخطأ، هذا صحيح. لكنه لن يخبرك بالخطأ القادم أيضًا، وسيتعلم الفريق أن الاعتراف أولًا هو الطريق الأسرع إلى الإهانة.',
            apply: (s) => {
              const e = tgt(s, 'team-intern'); if (!e) return {};
              e.loyalty = clamp(e.loyalty - 22, 0, 100); e.stress = clamp(e.stress + 25, 0, 100); e.skill = Math.min(10, e.skill + 1);
              remember(e, 'humiliated', s.month);
              return { morale: -8, reputation: -2, techDebt: 1 };
            } },
        ],
      };
    },
  },

  // ---------------- 6) سلفة على الراتب ----------------
  {
    id: 'team-advance', team: true, weight: 4, minMonth: 4, needsStaff: true,
    headline: 'سلفة على الراتب',
    when: (s) => !!any(s),
    buildChoices(state) {
      const emp = pin(state, 'team-advance', SEL.advance(state) || any(state));
      if (!emp) return null;
      return {
        actors: [emp.id],
        narrative: `«${emp.name}» طلب سلفة على راتبه. سبب واضح ومحرج، وذكره بصوت منخفض: مستشفى، أو إيجار، أو أخ أصغر. الرقم المطلوب راتب شهرين. في شركة كبيرة هذا نموذج يُملأ؛ عندك هو قرار شخصي، وستدفع ثمنه من الخزينة أو من علاقتك به.`,
        choices: [
          { label: `أعطه سلفة ${money(emp.salary * 2)} بلا شروط`,
            result: 'حوّلت المبلغ في نفس اليوم. لم يشكرك أمام أحد، لكنه بعد أسبوعين بقي ساعتين إضافيتين لإنهاء شيء لم يطلبه أحد. بعض الوفاء لا يُقال.',
            apply: (s) => {
              const e = tgt(s, 'team-advance'); if (!e) return {};
              e.loyalty = clamp(e.loyalty + 24, 0, 100); e.stress = clamp(e.stress - 12, 0, 100);
              remember(e, 'advance-granted', s.month);
              return { cash: -Math.round(e.salary * 2) };
            } },
          { label: 'سلفة شهر واحد يُخصم على ثلاثة أشهر',
            result: 'قبل، لأن نصف المبلغ أفضل من لا شيء. لكنه سيسدد ثلاثة أشهر وهو يفكر في الرقم، وكل خصم يذكّره بأن الطلب كان أكبر من الاستجابة.',
            apply: (s) => {
              const e = tgt(s, 'team-advance'); if (!e) return {};
              e.loyalty = clamp(e.loyalty + 9, 0, 100); e.stress = clamp(e.stress - 5, 0, 100);
              remember(e, 'advance-partial', s.month);
              return { cash: -Math.round(e.salary) };
            } },
          { label: 'اعتذر: الخزينة لا تحتمل',
            result: 'شرحت له أن الرقم لا يوجد. هو قال إنه يفهم، وهذا صحيح: هو يفهم تمامًا. بعد ذلك توقف عن مشاركة أي شيء شخصي معك، وصار موظفًا دقيقًا بلا مبالاة زائدة.',
            apply: (s) => {
              const e = tgt(s, 'team-advance'); if (!e) return {};
              e.loyalty = clamp(e.loyalty - 16, 0, 100);
              remember(e, 'advance-refused', s.month);
              return { mental: -3 };
            } },
        ],
      };
    },
  },

  // ---------------- 7) نزاع بين اثنين ----------------
  {
    id: 'team-feud', team: true, weight: 4, minMonth: 4, needsStaff: true,
    headline: 'نزاع بين اثنين',
    when: (s) => working(s).length >= 1,
    buildChoices(state) {
      const pair = SEL.conflict(state) || working(state).slice(0, 2);
      if (!Array.isArray(pair) || pair.length < 2) return null;
      const savedA = state.flags['teamTarget:team-conflict'];
      const savedB = state.flags['teamTarget2:team-feud'];
      const A = (savedA && (state.employees || []).find((e) => e.id === savedA)) || pair[0];
      const B = (savedB && (state.employees || []).find((e) => e.id === savedB)) || pair.find((e) => e.id !== A.id) || pair[1];
      state.flags['teamTarget:team-conflict'] = A.id;
      state.flags['teamTarget2:team-feud'] = B.id;
      return {
        actors: [A.id, B.id],
        narrative: `«${A.name}» و«${B.name}» لم يعودا يعملان في نفس الغرفة. الخلاف بدأ تقنيًا ثم صار شخصيًا، والآن كل اجتماع يخسر عشر دقائق في تبادل الاتهامات. أحدهما ${roleName(A.role)} والآخر ${roleName(B.role)}، وكلاهما محق في نصف ما يقول.`,
        choices: [
          { label: 'اجلس معهما حتى يخرج اتفاق مكتوب',
            result: 'جلست ثلاث ساعات حتى كتبا معًا من يملك أي قرار. خرج الاتفاق بخط يدهما لا بخطك، وهذا ما جعله يصمد. اليوم الذي أهدرته رجع مضاعفًا في الاجتماعات التالية.',
            apply: (s) => {
              const a = tgt(s, 'team-feud');
              const bId = s.flags['teamTarget2:team-feud']; delete s.flags['teamTarget2:team-feud'];
              const b = bId ? (s.employees || []).find((x) => x.id === bId) : null;
              for (const e of [a, b]) if (e) { e.loyalty = clamp(e.loyalty + 8, 0, 100); e.stress = clamp(e.stress - 5, 0, 100); remember(e, 'conflict-mediator', s.month); }
              return { mental: -4 };
            } },
          { label: 'افصل مساريهما تمامًا',
            result: 'فصلت المهام والاجتماعات والقنوات. توقف الصراع لأن الصدام توقف، لكن النظام الذي كانا يبنيانه معًا صار نصفين لا يلتقيان، والكود بدأ يدفع الفاتورة.',
            apply: (s) => {
              const a = tgt(s, 'team-feud');
              const bId = s.flags['teamTarget2:team-feud']; delete s.flags['teamTarget2:team-feud'];
              const b = bId ? (s.employees || []).find((x) => x.id === bId) : null;
              for (const e of [a, b]) if (e) { e.stress = clamp(e.stress + 6, 0, 100); e.loyalty = clamp(e.loyalty - 4, 0, 100); }
              return { techDebt: 2 };
            } },
          { label: 'قف مع الأقوى وأسكت الآخر',
            result: 'حسمت لصالح من تراه أكثر قيمة. الصراع انتهى في يوم، وهذا كل ما انتهى: الطرف الآخر صار ينفّذ ولا يقترح، وأصبح يعرف تمامًا كم يساوي رأيه عندك.',
            apply: (s) => {
              const a = tgt(s, 'team-feud');
              const bId = s.flags['teamTarget2:team-feud']; delete s.flags['teamTarget2:team-feud'];
              const b = bId ? (s.employees || []).find((x) => x.id === bId) : null;
              const win = [a, b].filter(Boolean).sort((x, y) => y.skill - x.skill)[0];
              const lose = [a, b].filter(Boolean).find((x) => x !== win);
              if (win) { win.loyalty = clamp(win.loyalty + 10, 0, 100); win.ego = clamp(win.ego + 10, 0, 100); }
              if (lose) { lose.loyalty = clamp(lose.loyalty - 14, 0, 100); lose.stress = clamp(lose.stress + 10, 0, 100); remember(lose, 'sided-against', s.month); }
              return { morale: -2 };
            } },
          { label: 'اقطع النقاش: «أول من يرفع صوته في اجتماعي يخرج منه»',
            result: 'انتهى الصراع في عشر ثوانٍ. صار الاجتماع هادئًا ومنظمًا، وصار أيضًا بلا اعتراض واحد. الفريق تعلم أن الصوت العالي يُقصّ، فبدأ يخفض صوته حتى حين يكون محقًا.',
            apply: (s) => {
              const a = tgt(s, 'team-feud');
              const bId = s.flags['teamTarget2:team-feud']; delete s.flags['teamTarget2:team-feud'];
              const b = bId ? (s.employees || []).find((x) => x.id === bId) : null;
              for (const e of [a, b]) if (e) { e.loyalty = clamp(e.loyalty - 12, 0, 100); e.stress = clamp(e.stress + 12, 0, 100); e.ego = clamp(e.ego - 8, 0, 100); remember(e, 'silenced', s.month); }
              return { morale: -4 };
            } },
        ],
      };
    },
  },

  // ---------------- 8) عائد من التدريب ----------------
  {
    id: 'team-returned', team: true, weight: 8, minMonth: 3, needsStaff: true,
    headline: 'عائد من التدريب',
    when: (s) => !!SEL.returned(s),
    buildChoices(state) {
      const emp = pin(state, 'team-returned', SEL.returned(state));
      if (!emp) return null;
      return {
        actors: [emp.id],
        narrative: `«${emp.name}» عاد من ${emp.trainingName || 'التدريب'} بمهارة أعلى (${emp.skill} من 10)، وفي يده عرض من شركة رأته هناك. المهارة التي دفعت ثمنها صارت سلعة يراها السوق أيضًا. قال: «أريد أن أستخدم ما تعلمته هنا، لكن لا أريد أن أكون الوحيد الذي لا يُسأل عن مستقبله».`,
        choices: [
          { label: 'رقّه قائد فريق وارفع راتبه',
            result: 'أعطيته المسمى الذي يفتح له باب القرار، لا مجرد كلمة في توقيع. صار يوزّع العمل على ثلاثة، وارتفع إنتاجهم معه. المهارة التي دفعت ثمنها صارت تُضاعف نفسها.',
            apply: (s) => {
              const e = tgt(s, 'team-returned'); if (!e) return {};
              if (rank(e.level) < rank('lead')) { e.level = 'lead'; e.salary = Math.round((e.salary * 1.5) / 10) * 10; }
              else e.salary = Math.round((e.salary * 1.2) / 10) * 10;
              e.loyalty = clamp(e.loyalty + 25, 0, 100);
              remember(e, 'promoted-to-lead', s.month);
              return { mental: -1 };
            } },
          { label: 'ارفع راتبه فقط واترك المسمى',
            result: 'زاد الراتب ولم يتغير المسمى. هو قبل، وقال إن المال يكفي. لكنه لاحظ أنك اشتريت مهارته ولم تشترِ ثقته، وأن الفرق بين الاثنين يظهر في القرارات التي لن يأتي بها إليك بعد اليوم.',
            apply: (s) => {
              const e = tgt(s, 'team-returned'); if (!e) return {};
              e.salary = Math.round((e.salary * 1.2) / 10) * 10;
              e.loyalty = clamp(e.loyalty + 10, 0, 100);
              return {};
            } },
          { label: 'قل له إن المكان محجوز ودعه يقرر',
            result: 'شرحت أن الهيكل لا يتحرك الآن. سمع، وشكرك على الصراحة. الصراحة نفسها كانت صحيحة، لكنها لم تكن عرضًا، وهو كان ينتظر عرضًا.',
            apply: (s, rng) => {
              const e = tgt(s, 'team-returned'); if (!e) return {};
              if (rng.chance(0.4)) {
                s.employees = (s.employees || []).filter((x) => x.id !== e.id);
                return { morale: -5, mental: -3 };
              }
              e.loyalty = clamp(e.loyalty - 12, 0, 100);
              return { mental: -1 };
            } },
        ],
      };
    },
  },

  // ---------------- 9) ساعات لا يراها أحد ----------------
  {
    id: 'team-overtime', team: true, weight: 4, minMonth: 4, needsStaff: true,
    headline: 'ساعات لا يراها أحد',
    when: (s) => !!any(s),
    buildChoices(state) {
      const emp = pin(state, 'team-overtime', SEL.overtime(state) || any(state));
      if (!emp) return null;
      return {
        actors: [emp.id],
        narrative: `«${emp.name}» عمل ثلاث ليالٍ متأخرة هذا الشهر ولم يطلب شيئًا. لكنه بدأ يذكر ذلك في كل محادثة، بطريقة لا تترك مجالًا للشك: ينتظر أن تلاحظ. غروره ${emp.ego} من 100، ولو تجاهلته سيتحول الامتنان إلى فاتورة تُدفع لاحقًا بفائدة.`,
        choices: [
          { label: `كافئه بمكافأة ${money(emp.salary)} كاملة`,
            result: 'المكافأة وصلت قبل أن يطلبها. أخبر ثلاثة أشخاص خارج الشركة بها. المال هنا لم يكن مالًا فقط، كان اعترافًا مكتوبًا بأن أحدًا رأى.',
            apply: (s) => {
              const e = tgt(s, 'team-overtime'); if (!e) return {};
              e.loyalty = clamp(e.loyalty + 16, 0, 100); e.ego = clamp(e.ego + 4, 0, 100);
              remember(e, 'bonus-paid', s.month);
              return { cash: -Math.round(e.salary) };
            } },
          { label: 'اذكره أمام الفريق وامنحه يومين',
            result: 'ذكر اسمه في الاجتماع وأعطيته يومين. التصفيق كان أعلى من قيمة اليومين. الفريق تعلم أن التعب يُرى، وهذا يشتري أكثر مما تشتريه المكافأة.',
            apply: (s) => {
              const e = tgt(s, 'team-overtime'); if (!e) return {};
              e.loyalty = clamp(e.loyalty + 9, 0, 100); e.ego = clamp(e.ego + 2, 0, 100);
              return { morale: 2, cash: -Math.round(e.salary * 0.2) };
            } },
          { label: 'قل له إن الأجور تُقاس بالنتائج لا بالساعات',
            result: 'قلتها بصراحة، وهي صحيحة. لكنها وصلت كأنك تقول إن الليالي لم تكن موجودة. لم يعد يذكرها بعد اليوم، وهذا ليس تحسنًا: هذا انسحاب.',
            apply: (s) => {
              const e = tgt(s, 'team-overtime'); if (!e) return {};
              e.loyalty = clamp(e.loyalty - 10, 0, 100); e.ego = clamp(e.ego - 8, 0, 100); e.stress = clamp(e.stress + 6, 0, 100);
              return { pmf: 1 };
            } },
          { label: 'أطفئه: «الشركة لا تدين لك بشيء، ولا تدين لي»',
            gate: { tone: 'harsh', min: 2 },
            result: 'قلتها بلا رفع صوت، وهذا ما جعلها أقسى. هو أغلق الحاسوب في السابعة تمامًا من ذلك اليوم، ولم يبقَ بعدها دقيقة واحدة. لن تطالبه بشيء إضافي، ولن يمنحك شيئًا لم تطلبه.',
            apply: (s) => {
              const e = tgt(s, 'team-overtime'); if (!e) return {};
              e.loyalty = clamp(e.loyalty - 12, 0, 100); e.ego = clamp(e.ego - 10, 0, 100); e.stress = clamp(e.stress + 8, 0, 100);
              remember(e, 'told-cold-truth', s.month);
              return {};
            } },
        ],
      };
    },
  },
];

export default TEAM_EVENTS;
