// العالم الحي (بند ML رقم 3 من docs/ML-ROADMAP.md): ذاكرة لكل موظف وعلاقات تتطور بين أفراد الفريق.
// قواعد حتمية لا شبكة عصبية. كل شيء يعيش في ملف الحفظ المحلي (state.relations وemp.memory)،
// ولا حرف يغادر الجهاز. الانجراف الشهري حتمي؛ أسطر التوتر العرضية وحدها تسحب من مولد العشوائية.

const MEM_CAP = 4;

// وسوم الذاكرة -> سطر يظهر في بطاقة الموظف
export const MEMORY_LINES = {
  'hired-early': 'من المؤسسين: انضم والشركة فكرة في مرآب.',
  'overworked': 'يتذكر شهرًا انهار فيه تحت الحمل.',
  'saved-in-crisis': 'يتذكر أنك وقفت مع الناس في العاصفة.',
  'harsh-boss': 'يتذكر قرارًا قاسيًا لم يُهضم بعد.',
  'saw-firing': 'شاهد زميلًا يُطرد ويسأل متى يأتي دوره.',
};

export function remember(emp, tag) {
  if (!MEMORY_LINES[tag]) return;
  emp.memory = Array.isArray(emp.memory) ? emp.memory : [];
  if (!emp.memory.includes(tag)) emp.memory.push(tag);
  if (emp.memory.length > MEM_CAP) emp.memory = emp.memory.slice(-MEM_CAP);
}

export function memoryLine(emp) {
  const m = Array.isArray(emp.memory) ? emp.memory : [];
  const last = m[m.length - 1];
  return last ? MEMORY_LINES[last] : null;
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
const MEMORY_DRIFT = { 'saved-in-crisis': 0, 'harsh-boss': -0.5, 'saw-firing': -0.3, 'overworked': -0.3, 'hired-early': 0.05 };
export function memoryDrift(emp) {
  const m = Array.isArray(emp.memory) ? emp.memory : [];
  return m.reduce((s, tag) => s + (MEMORY_DRIFT[tag] || 0), 0);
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
  // تنظيف علاقات من غادروا
  const ids = new Set(emps.map(e => e.id));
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
  if (state.month <= 6) remember(emp, 'hired-early');
}

// من بقي يشاهد الطرد ويسجّل
export function onFireWitness(state) {
  for (const e of state.employees) remember(e, 'saw-firing');
}

// الأزمات المحسومة تشكّل ذاكرة الفريق عن قائده
export function witnessCrisis(state, tone) {
  if (tone === 'honor') for (const e of state.employees) remember(e, 'saved-in-crisis');
  if (tone === 'harsh') for (const e of state.employees) remember(e, 'harsh-boss');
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
