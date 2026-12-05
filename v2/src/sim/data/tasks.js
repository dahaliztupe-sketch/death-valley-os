// مهام السوق والمنتج: ميزات، إصلاحات، إعادات هيكلة.

const FEATURE_IDEAS = [
  { name: 'لوحة تحكم للعملاء', desc: 'عملاؤك يطلبون رؤية بياناتهم في مكان واحد.', role: 'dev' },
  { name: 'تطبيق موبايل مبسط', desc: '60% من زياراتك من الهاتف ولا يوجد تطبيق.', role: 'dev' },
  { name: 'تكامل مع واتساب للأعمال', desc: 'السوق المحلي يعيش على واتساب؛ العملاء يطلبون إشعاراتهم هناك.', role: 'dev' },
  { name: 'تقرير أسبوعي تلقائي', desc: 'ميزة صغيرة ترفع الاحتفاظ بالعملاء الحاليين.', role: 'dev' },
  { name: 'بوابة دفع محلية', desc: 'التحويل اليدوي يقتل التحويلات؛ العملاء يريدون الدفع بالبطاقة.', role: 'dev' },
  { name: 'هوية بصرية جديدة', desc: 'منتجك يبدو كمشروع تخرج. الانطباع الأول يكلّفك مبيعات.', role: 'design' },
  { name: 'صفحة هبوط احترافية', desc: 'معدل التحويل الحالي كارثي؛ صفحة أفضل تعني عملاء أرخص.', role: 'design' },
  { name: 'حملة محتوى تعليمي', desc: 'محتوى يعلّم السوق لماذا يحتاجك، بدل الصراخ باسمك.', role: 'marketing' },
  { name: 'برنامج إحالة', desc: 'حوّل عملاءك الراضين إلى مندوبي مبيعات مجانيين.', role: 'marketing' },
  { name: 'جولات مبيعات منظمة', desc: '20 شركة مستهدفة تحتاج زيارة أو مكالمة، لا إعلانًا.', role: 'sales' },
  { name: 'عقود عملاء موثقة', desc: 'تعمل بلا عقود رسمية. أول نزاع سيعلّمك لماذا كان هذا خطأ.', role: 'legal' },
];

const REFACTOR_NAMES = [
  { name: 'إعادة هيكلة قاعدة البيانات', desc: 'الاستعلامات تزحف؛ كل ميزة جديدة أبطأ من سابقتها.' },
  { name: 'تفكيك الكود المتشابك', desc: 'لا أحد يفهم لماذا يعمل هذا الجزء، والجميع يخاف لمسه.' },
  { name: 'أتمتة النشر والاختبارات', desc: 'النشر اليدوي يكسر الإنتاج مرة كل أسبوعين.' },
];

const BUG_NAMES = [
  { name: 'إصلاح فقدان بيانات متقطع', desc: 'عميلان اشتكيا. لن يشتكي الثالث؛ سيغادر بصمت.' },
  { name: 'معالجة انهيار التطبيق عند الضغط', desc: 'في أوقات الذروة يتوقف كل شيء. أسوأ توقيت ممكن.' },
  { name: 'إصلاح ثغرة تسريب جلسات', desc: 'ثغرة أمنية صامتة. لو انتشرت في الإعلام ستندم.' },
];

export function genTaskOffers(state, rng) {
  const offers = [];
  const used = new Set();
  const featurePool = FEATURE_IDEAS.filter(f => !state.features.includes(f.name));
  const nFeatures = Math.min(rng.int(1, 2), featurePool.length);
  for (let i = 0; i < nFeatures; i++) {
    let t;
    do { t = rng.pick(featurePool); } while (used.has(t.name));
    used.add(t.name);
    const difficulty = rng.int(1, 5);
    offers.push({
      id: `task-${state.month}-${rng.int(100, 999)}`,
      type: 'feature', typeName: 'ميزة',
      name: t.name, desc: t.desc, role: t.role,
      difficulty, need: difficulty * 6,
      progress: 0, assignee: null,
      rewards: { pmf: rng.int(2, 4) + difficulty, mrr: 200 + difficulty * rng.int(120, 260), debt: rng.int(2, 5) + difficulty },
    });
  }
  if (state.techDebt > 30 || rng.chance(0.3)) {
    const t = rng.pick(REFACTOR_NAMES);
    const difficulty = rng.int(1, 4);
    offers.push({
      id: `task-${state.month}-${rng.int(100, 999)}`,
      type: 'refactor', typeName: 'إعادة هيكلة',
      name: t.name, desc: t.desc, role: 'dev',
      difficulty, need: difficulty * 6,
      progress: 0, assignee: null,
      rewards: { pmf: 0, mrr: 0, debt: -(10 + difficulty * rng.int(3, 6)) },
    });
  }
  if (state.techDebt > 40) {
    const t = rng.pick(BUG_NAMES);
    const difficulty = rng.int(1, 3);
    offers.push({
      id: `task-${state.month}-${rng.int(100, 999)}`,
      type: 'bug', typeName: 'إصلاح عاجل',
      name: t.name, desc: t.desc, role: 'dev',
      difficulty, need: difficulty * 6,
      progress: 0, assignee: null, urgent: true,
      rewards: { pmf: 1, mrr: 100, debt: rng.int(1, 3) },
    });
  }
  return offers;
}

// تقدم مهمة بمُنجز معين. الدين التقني > 70% يخفض السرعة للنصف.
export function taskMonthlyGain(assigneeSkill, traitSpeedMult, techDebt) {
  let gain = assigneeSkill * 2 * traitSpeedMult;
  if (techDebt > 70) gain *= 0.5;
  return gain;
}

// V2 طور 7: الإسناد بضغطة. أفضل مُنفّذ = نفس الدور أولًا، ثم الأقل حملًا، ثم الأعلى مهارة.
// بلا موظفين يعود المؤسس. دالة نقية على الحالة، بلا rng.
export function bestAssignee(state, task) {
  const emps = state.employees || [];
  if (!emps.length) return 'founder';
  const same = emps.filter((e) => e.role === task.role);
  const pool = same.length ? same : emps;
  const load = (e) => (state.tasks || []).filter((t) => t.assignee === e.id).length;
  const sorted = pool.slice().sort((a, b) => (load(a) - load(b)) || ((b.skill || 0) - (a.skill || 0)));
  return sorted[0].id;
}

export function unassignedTasks(state) {
  return (state.tasks || []).filter((t) => !t.assignee);
}

// يوزّع كل مهمة بلا مسؤول ويعيد العدد الذي أُسند.
export function autoAssignTasks(state) {
  let n = 0;
  for (const t of state.tasks || []) {
    if (!t.assignee) { t.assignee = bestAssignee(state, t); n += 1; }
  }
  return n;
}
