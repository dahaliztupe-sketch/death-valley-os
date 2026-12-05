// العالم الحي (بند ML رقم 3 من docs/ML-ROADMAP.md): ذاكرة لكل موظف وعلاقات تتطور بين أفراد الفريق.
// قواعد حتمية لا شبكة عصبية. كل شيء يعيش في ملف الحفظ المحلي (state.relations وemp.memory)،
// ولا حرف يغادر الجهاز. الانجراف الشهري حتمي؛ أسطر التوتر العرضية وحدها تسحب من مولد العشوائية.
import { computeRunway } from './state.js';

const MEM_CAP = 4;

// وسوم الذاكرة -> سطر يظهر في بطاقة الموظف
export const MEMORY_LINES = {
  'hired-early': 'من المؤسسين: انضم والشركة فكرة في مرآب.',
  'overworked': 'يتذكر شهرًا انهار فيه تحت الحمل.',
  'saved-in-crisis': 'يتذكر أنك وقفت مع الناس في العاصفة.',
  'harsh-boss': 'يتذكر قرارًا قاسيًا لم يُهضم بعد.',
  'saw-firing': 'شاهد زميلًا يُطرد ويسأل متى يأتي دوره.',
  'near-death-witness': 'يتذكر شهرًا كاد الراتب فيه لا يصل.',
  'big-win': 'يتذكر شهرًا فاز فيه الفريق فوزًا يُروى.',
  'saw-war': 'يتذكر حربًا معلنة اشتعلت في السوق.',
  'hired-in-storm': 'انضم والخزينة لا تكفي شهرين — راهن على الفكرة لا على الراتب.',
  'weathered-pivot': 'يتذكر يوم غيّرت الشركة وجهها، وكيف نجت من ذلك.',
  'pivot-wound': 'يتذكر انعطافًا لم يكن لازمًا، ويحذر تقلّبك.',
  'saw-rest': 'يتذكر أن القائد عاد من إجازته إنسانًا أهدأ.',
  'trusted-with-freedom': 'يتذكر أنك تركته يبني مشروعه الصغير بلا خوف.',
  'idea-adopted': 'يتذكر أن فكرته الجانبية صارت مشروعًا رسميًا داخل الشركة.',
  'idea-killed': 'يتذكر أن مشروعه الصغير أُغلق بجملة واحدة عن العقود.',
  'was-mentored': 'يتذكر أول مرشد أخذ بيده داخل الشركة.',
  'mentored-someone': 'يتذكر أن خبرته صارت تُطلب، لا تُؤخذ.',
  'heard-and-stayed': 'يتذكر أنك سمعت عن مقابلاته فجئت تفهم لا لتعاتب.',
  'chose-you-over-money': 'يتذكر أن عرضًا براتب ونصف جاءه، وأنه اختار ما يبنيه هنا.',
  'worth-matched': 'يتذكر أنك طابقت العرض كله لأنه صارحك أولًا.',
  'honesty-punished': 'يتذكر أن صراحته عن العرض قوبلت بباب مغلق.',
  'returned-defector': 'خرج إلى المنافس وعاد بشروطك — يعرف سعر الولاء من الداخل.',
  'raise-matched': 'طلب زيادة فطابقته قبل أن يهدد — يتذكر أن الطلب كفى.',
  'raise-promised': 'يتذكر وعدًا مكتوبًا بالمراجعة، ويحصي الأشهر بنفسه.',
  'raise-honest': 'رأى الدفتر الحقيقي مرة — ويعرف الآن لماذا لا يزيد الراتب.',
  'given-rest': 'أُوقف أسبوعين بأجر حين كاد ينهار — يعرف أن أحدًا لاحظ.',
  'load-shared': 'يتذكر أنهم وزّعوا حمله بدل أن يتركوه وحده.',
  'pushed-through-burnout': 'يتذكر شهرًا رآك فيه تعرف أنه منهك واخترت الموعد النهائي.',
  'equity-promise': 'وُعد بمكان في القرار — ينتظر أن يُقرأ له ذلك يومًا.',
  'door-left-open': 'جاءك بعرض منافس فلم تقايضه — يذكر أن الباب كان مفتوحًا.',
  'idea-credited': 'فكرته صارت ميزة باسمه أمام الجميع — وهذا لا يُنسى.',
  'idea-taken': 'بنى نموذجًا فدخل الخطة بلا اسمه.',
  'idea-killed': 'أُغلقت فكرته بجملة عن التركيز.',
  'intern-mentored': 'أفسد الإنتاج مرة، وجلست معه تصلح لا تعاتب.',
  'intern-trusted': 'أُعطي مسؤولية بعد خطأ كبير — يعرف أنك لم تشطب عليه.',
  'advance-granted': 'طلبت عائلته مالًا فحوّلته بلا شروط.',
  'advance-partial': 'احتاج سلفة فأخذ نصفها وخصمًا على ثلاثة أشهر.',
  'advance-refused': 'طلب سلفة في أزمة شخصية وسمع «لا توجد سيولة».',
  'conflict-mediator': 'جلس مع خصمه حتى كتبا اتفاقًا — وأنت من جلس معهما.',
  'sided-against': 'في نزاع اختارك للطرف الآخر — يعرف سعر رأيه عندك.',
  'promoted-to-lead': 'رقّيته قائد فريق بعد التدريب — أول مرة يصبح له رأي رسمي.',
  'bonus-paid': 'ليالٍ متأخرة كوفئت قبل أن يطلبها.',
  'trained': 'غاب شهرًا في تدريب دفعتَ ثمنه.',
  'promoted': 'رقّيته بقرار منك — يعرف أن أحدًا رأى عمله.',
  'refused-harshly': 'طلب زيادة فرفضته بحدّة أمام مكتبك.',
  'humiliated': 'صرخت فيه أمام الفريق بعد خطأ — يتذكر الصوت لا الخطأ.',
  'silenced': 'أُسكت في اجتماع — يعرف أن الاعتراض صار خطرًا.',
  'told-cold-truth': 'قيل له ببرود إن الشركة لا تدين له بشيء — وأغلق حاسوبه في السابعة.',
};

// المؤسس كيان علاقات مستقل (النسخة الثانية من البند 3): له ذاكرة وعلاقة مع كل موظف
export const FOUNDER_ID = 'founder';
export const FOUNDER_MEMORY_LINES = {
  'first-hire': 'أول من آمن بك وظيفة: وقّعت عقده وأنت لا تملك بعد ما يثبت أنك تدفع.',
  'first-firing': 'أول طرد: تعلمت أن للسلطة طعم معدن لا يُنسى.',
  'led-honor': 'في العاصفة وقفت مع الناس — والناس لا تنسى من وقف معها.',
  'led-harsh': 'حسمت بقسوة حين رأيتها لازمة — والقسوة تُحفظ ولو كانت صائبة.',
  'near-death': 'رأيت الهاوية: شهر واحد بينك وبين الصفر، ونجوت.',
  'backed-initiative': 'دعمت مبادرة جاءت من الأسفل — والمبادرات تتذكر من فتح لها الباب.',
  'killed-initiative': 'أغلقت مبادرة باسم العقد — والفريق يتذكر كيف تُستقبل الأفكار هنا.',
  'faced-betrayal': 'نكثت عهدًا كتبته بيدك مع منافس، وواجهته — تعلمت أن للكلمة ثمنًا يُدفع متأخرًا.',
  'faced-defector': 'واجهت من رحل عنك وهو يقف في صف المنافس — تعلمت أن خروج الناس لا ينهي أثرهم.',
  'resisted-blitzscale': 'رفضت ورقة الحرق المضاعف في وجه المجلس — النمو الذي تشتريه بالناس ليس نموًا.',
  'showed-ugly-number': 'عرضت الرقم القبيح أولًا — ومن يعرف أرقامك يعرف مع من يستثمر.',
  'painted-numbers': 'جمّلت تقريرًا ربع سنوي مرة — وتخشى الربع الذي يسأل عن التفاصيل.',
  'kept-hiring-keys': 'رفضت قيادة تأتي بالباراشوت — فريقك يعرف أن مقاعده لا تُباع في الاجتماعات.',
};
// وسوم الذاكرة قد تكون نصًّا (حفظ قديم) أو كائن {t, m} يحمل شهر التسجيل
export const tagOf = (e) => typeof e === 'string' ? e : (e ? e.t : null);
const monthOf = (e) => (e && typeof e === 'object' && typeof e.m === 'number') ? e.m : null;

export function rememberFounder(state, tag) {
  if (!FOUNDER_MEMORY_LINES[tag]) return;
  const f = state.founder = state.founder || {};
  f.memory = Array.isArray(f.memory) ? f.memory : [];
  if (!f.memory.some(e => tagOf(e) === tag)) f.memory.push({ t: tag, m: state.month });
  if (f.memory.length > MEM_CAP) f.memory = f.memory.slice(-MEM_CAP);
}
export function founderMemoryLine(state) {
  const m = (state.founder && Array.isArray(state.founder.memory)) ? state.founder.memory : [];
  const last = tagOf(m[m.length - 1]);
  return last ? FOUNDER_MEMORY_LINES[last] : null;
}
// أرشيف ذاكرة المؤسس كاملًا من قاموسه الخاص
export function founderMemoryArchive(state) {
  const m = (state.founder && Array.isArray(state.founder.memory)) ? state.founder.memory : [];
  return m.map(e => FOUNDER_MEMORY_LINES[tagOf(e)]).filter(Boolean);
}
// أرشيف المؤسس مع الشهور
export function founderMemoryEntries(state) {
  const m = (state.founder && Array.isArray(state.founder.memory)) ? state.founder.memory : [];
  return m.map(e => ({ line: FOUNDER_MEMORY_LINES[tagOf(e)], m: monthOf(e) })).filter(x => x.line);
}
export function founderRelation(state, emp) { return relationOf(state, emp, { id: FOUNDER_ID }); }
// سلوك المؤسس يتحرك في علاقته بكل موظف: الكرامة تقرّب والقسوة والطرد يباعدان
function bumpFounderRelations(state, d) {
  state.relations = state.relations || {};
  for (const e of state.employees) {
    const k = pairKey(e.id, FOUNDER_ID);
    state.relations[k] = Math.max(-100, Math.min(100, (state.relations[k] || 0) + d));
  }
}
// سطر علاقة الموظف بالمؤسس لبطاقته
export function founderLine(state, emp) {
  const r = founderRelation(state, emp);
  if (r >= 40) return 'يثق بك قائدًا: سيمشي معك في الوحل قبل أن يسأل إلى أين.';
  if (r <= -40) return 'يحترمك أو يخافك، لكنه لا يثق بك: عينه على باب الخروج.';
  return null;
}

export function remember(emp, tag, month) {
  if (!MEMORY_LINES[tag]) return;
  emp.memory = Array.isArray(emp.memory) ? emp.memory : [];
  if (!emp.memory.some(e => tagOf(e) === tag)) emp.memory.push(typeof month === 'number' ? { t: tag, m: month } : tag);
  if (emp.memory.length > MEM_CAP) emp.memory = emp.memory.slice(-MEM_CAP);
}

export function memoryLine(emp) {
  const m = Array.isArray(emp.memory) ? emp.memory : [];
  const last = tagOf(m[m.length - 1]);
  return last ? MEMORY_LINES[last] : null;
}

// الأرشيف: آخر سطرين مع عدّاد لما سبقهما — الذاكرة كلها تُحفظ وتؤثر، وهنا تُقرأ
export function memoryLines(emp) {
  const m = Array.isArray(emp.memory) ? emp.memory : [];
  const shown = m.slice(-2).map(e => MEMORY_LINES[tagOf(e)]).filter(Boolean);
  const more = m.length - shown.length;
  return { shown, more };
}

// الأرشيف الكامل: كل الذكريات من الأقدم إلى الأحدث، ليعرضها اللاعب عند فتح الأرشيف
export function memoryArchive(emp) {
  const m = Array.isArray(emp.memory) ? emp.memory : [];
  return m.map(e => MEMORY_LINES[tagOf(e)]).filter(Boolean);
}

// الأرشيف مع الشهور: أسطر + شهر التسجيل (إن وُجد) لعرض «(شهر 12)» في الواجهة
export function memoryEntries(emp) {
  const m = Array.isArray(emp.memory) ? emp.memory : [];
  return m.map(e => ({ line: MEMORY_LINES[tagOf(e)], m: monthOf(e) })).filter(x => x.line);
}

// ---- العلاقات بين أفراد الفريق ----
export const pairKey = (a, b) => [a, b].sort().join('|');
export function relationOf(state, a, b) { return ((state.relations || {})[pairKey(a.id, b.id)]) || 0; }

// توافق السمات: انجراف شهري للعلاقة. موجب تقارب، سالب تنافر. المفتاح مرتب أبجديًا.
const COMPAT = {
  'drama|drama': -4,
  'slacker|workaholic': -3,
  'team-glue|toxic-genius': -3,
  'drama|slacker': -2,
  'drama|loyal': -2,
  'mercenary|loyal': -2,
  'toxic-genius|visionary': -2,
  'loyal|loyal': 3,
  'team-glue|workaholic': 2,
  'team-glue|loyal': 3,
  'visionary|workaholic': 2,
  'mercenary|mercenary': 2,
  'visionary|visionary': 2,
};
const compatOf = (t1, t2) => COMPAT[[t1, t2].sort().join('|')] || 0;

// أثر الذاكرة على انجراف الولاء الشهري (يُضاف لانجراف sim.js)
const MEMORY_DRIFT = { 'saved-in-crisis': 0, 'harsh-boss': -0.5, 'saw-firing': -0.3, 'overworked': -0.3, 'hired-early': 0.05, 'near-death-witness': -0.15, 'big-win': 0.15, 'saw-war': 0, 'hired-in-storm': 0.1, 'weathered-pivot': 0.05, 'pivot-wound': -0.1, 'saw-rest': 0.05, 'trusted-with-freedom': 0.1, 'idea-adopted': 0.15, 'idea-killed': -0.3, 'was-mentored': 0.1, 'mentored-someone': 0.05, 'heard-and-stayed': 0.15, 'chose-you-over-money': 0.2, 'worth-matched': 0.1, 'honesty-punished': -0.3, 'returned-defector': 0.1 };
export function memoryDrift(emp) {
  const m = Array.isArray(emp.memory) ? emp.memory : [];
  return m.reduce((s, e) => s + (MEMORY_DRIFT[tagOf(e)] || 0), 0);
}

// الحسم الشهري للعلاقات: انجراف التوافق، وثقل التنافر على التوتر، وأسطر توتر عرضية.
export function relationsMonthly(state, rng, log) {
  state.relations = state.relations || {};
  const emps = state.employees;
  for (let i = 0; i < emps.length; i++) {
    for (let j = i + 1; j < emps.length; j++) {
      const a = emps[i], b = emps[j];
      // العمل المشترك تحت الضغط يقرّب من يتوافقان ويباعد من يتنافران — لا حياد دائم في مكتب صغير
      const compat = compatOf(a.trait, b.trait);
      let rel = relationOf(state, a, b) + compat + (compat === 0 ? 2 : 0);
      rel = Math.max(-100, Math.min(100, rel));
      state.relations[pairKey(a.id, b.id)] = rel;
      if (rel <= -40) {
        a.stress = Math.min(100, a.stress + 5);
        b.stress = Math.min(100, b.stress + 5);
        if (rng.chance(0.25)) log.push(`توتر مكتوم بين ${a.name} و${b.name} صار حديث المكتب الهامس.`);
      }
    }
  }
  // علاقة كل موظف بالمؤسس: ثقة تمنح ولاءً وفتور يستنزفه. حتمي بلا سحب عشوائي.
  for (const e of emps) {
    const fr = founderRelation(state, e);
    if (fr >= 40) e.loyalty = Math.min(100, e.loyalty + 0.5);
    if (fr <= -40) { e.loyalty = Math.max(0, e.loyalty - 0.5); e.stress = Math.min(100, e.stress + 2); }
  }
  // المؤسس يرى الهاوية ويتذكرها
  if (state.cash < (state.burn || 0) && state.month > 1) {
    rememberFounder(state, 'near-death');
    for (const e of emps) remember(e, 'near-death-witness', state.month);
  }
  // أرشيف المشهود: الفوز الكبير والحرب المعلنة يسجَّلان لدى من حضرهما (حتمي بلا سحب عشوائي)
  const prev = state.flags._prevMrr;
  if (typeof prev === 'number' && prev > 0 && state.mrr - prev > 500 && state.mrr - prev > prev * 0.3) {
    for (const e of emps) remember(e, 'big-win', state.month);
  }
  state.flags._prevMrr = state.mrr;
  if ((state.rivals || []).some(r => r.declaredWar)) for (const e of emps) remember(e, 'saw-war', state.month);
  // تنظيف علاقات من غادروا (المؤسس يبقى دائمًا)
  const ids = new Set(emps.map(e => e.id)); ids.add(FOUNDER_ID);
  for (const k of Object.keys(state.relations)) {
    const [a, b] = k.split('|');
    if (!ids.has(a) || !ids.has(b)) delete state.relations[k];
  }
}

// صدى الرحيل: رحيل مترابط يهز شريكه
export function onQuitEcho(state, leaver, log, reason) {
  const partner = (state.employees || [])
    .map(e => [e, relationOf(state, e, leaver)])
    .filter(([, r]) => r >= 40)
    .sort((x, y) => y[1] - x[1])[0];
  if (partner) {
    partner[0].loyalty = Math.max(0, partner[0].loyalty - 16);
    if (log) log.push(`${partner[0].name} تأثر برحيل ${leaver.name} ${reason || ''}: كانا يعملان كتفًا بكتف.`);
  }
}

export function onHire(state, emp) {
  emp.memory = Array.isArray(emp.memory) ? emp.memory : [];
  if (state.month <= 6) remember(emp, 'hired-early', state.month);
  else if (computeRunway(state) < 2) remember(emp, 'hired-in-storm', state.month);
  if (state.employees.length === 1) rememberFounder(state, 'first-hire');
  bumpFounderRelations(state, 2);
}

// من بقي يشاهد الطرد ويسجّل
export function onFireWitness(state) {
  for (const e of state.employees) remember(e, 'saw-firing', state.month);
  rememberFounder(state, 'first-firing');
  bumpFounderRelations(state, -4);
}

// الأزمات المحسومة تشكّل ذاكرة الفريق عن قائده
export function witnessCrisis(state, tone) {
  if (tone === 'honor') {
    for (const e of state.employees) remember(e, 'saved-in-crisis', state.month);
    rememberFounder(state, 'led-honor');
    bumpFounderRelations(state, 6);
  }
  if (tone === 'harsh') {
    for (const e of state.employees) remember(e, 'harsh-boss', state.month);
    rememberFounder(state, 'led-harsh');
    bumpFounderRelations(state, -6);
  }
}

// سطر العلاقة الأبرز لبطاقة الموظف
export function relationshipLine(state, emp) {
  let best = null, worst = null;
  for (const e of state.employees || []) {
    if (e.id === emp.id) continue;
    const r = relationOf(state, e, emp);
    if (r >= 40 && (!best || r > best[1])) best = [e, r];
    if (r <= -40 && (!worst || r < worst[1])) worst = [e, r];
  }
  if (best) return `مترابط مع ${best[0].name}: يغطيان بعضهما في الأيام الصعبة.`;
  if (worst) return `على خلاف مكتوم مع ${worst[0].name}: المكتب صار أصغر منهما.`;
  return null;
}
