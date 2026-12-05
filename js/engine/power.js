// ميزان القوى والتوزيع: حساب خالص بلا DOM ولا تخزين، قابل للنقل إلى أي طبقة عرض.
// خمس وظائف تجمع عشرة أدوار. كل موظف يقع في وظيفة واحدة، فمجموع الرؤوس = عدد الموظفين دائمًا.
import { LEVELS, ROLES } from '../data/employees.js';
import { computeBurn } from './state.js';
import { campaignCost } from './admarket.js';

// كل دور في data/employees.js له وظيفة صريحة. الأدوار التي كانت تسقط في الافتراضي
// (ux, product, growth, content, cs, qa, ops, accounting, recruiting, intern) كانت تُعرض
// «عمليات» خطأً، فصارت موزّعة حسب عملها. اختبار يضمن أن كل دور معروف له وظيفة واحدة.
export const FUNCTIONS = [
  { id: 'tech', name: 'التقنية', roles: ['dev', 'devops', 'security', 'ai', 'qa'] },
  { id: 'product', name: 'المنتج', roles: ['design', 'ux', 'product'] },
  { id: 'growth', name: 'النمو', roles: ['marketing', 'sales', 'growth', 'content', 'cs'] },
  { id: 'data', name: 'البيانات', roles: ['data', 'analyst'] },
  { id: 'ops', name: 'العمليات', roles: ['legal', 'ops', 'accounting', 'recruiting', 'intern'] },
];

// أي وظيفة يقع فيها دور معيّن. الدور غير المعروف يُحسب عمليات (لا يُهمَل أحد).
export function functionOf(roleId) {
  for (const f of FUNCTIONS) if (f.roles.includes(roleId)) return f.id;
  return 'ops';
}

// قوة الموظف: أساس لكل رأس + الرتبة + المهارة. لا سقف صناعي حتى لا تُكافأ الرتبة صفرًا.
export function employeePower(emp) {
  if (!emp) return 0;
  const i = LEVELS.findIndex((l) => l.id === emp.level);
  const idx = i < 0 ? 0 : i;
  const skill = Number(emp.skill);
  return Math.round(10 + idx * 6 + (Number.isFinite(skill) ? skill : 0) * 1.5);
}

// ── حملة النمو: كلفة تُدفع الآن، وقوة تُضاف لوظيفة النمو شهرين ثم تنتهي وحدها.
// كل رقم مشتق من أرقام موجودة: الكلفة = أجر مسوّق الأساسي × شهرين، والقوة = قوة مسوّق
// في الرتبة الوسطى بمهارة 5. لا رقم جديد يُخترع للحملة.
const MARKETING_ROLE = ROLES.find((r) => r.id === 'marketing') || { baseSalary: 700 };
export const CAMPAIGN = {
  id: 'campaign',
  name: 'حملة نمو',
  months: 2,
  cost: MARKETING_ROLE.baseSalary * 2,
  power: employeePower({ level: LEVELS[Math.min(2, LEVELS.length - 1)].id, skill: 5 }),
  fn: 'growth',
};

// الحملة السارية الآن أو null. الانتهاء بالمقارنة بالشهر، فلا حاجة إلى خطوة تنظيف.
export function campaignOf(state) {
  const c = state && state.campaign;
  if (!c || typeof c.until !== 'number') return null;
  return (Number(state.month) || 0) < c.until ? c : null;
}

export function campaignPower(state) {
  const c = campaignOf(state);
  return c ? (Number(c.power) || 0) : 0;
}

// إطلاق الحملة: تخصم الكلفة الآن وتُسجّل المدة. تعيد سببًا واضحًا عند الرفض.
export function startCampaign(state) {
  if (!state) return { ok: false, reason: 'لا حالة' };
  const live = campaignOf(state);
  if (live) return { ok: false, reason: `حملة سارية حتى الشهر ${live.until}` };
  // كلفة السوق المشترك: تزيد مع عدد المعلنين، وبلا سوق مشترك تبقى الكلفة الأساسية.
  const cost = campaignCost(state, state.flags && state.flags.adMarket);
  if ((state.cash || 0) < cost) {
    return { ok: false, reason: `كلفتها ${cost}$ وسيولتك ${Math.round(state.cash || 0)}$` };
  }
  state.cash = Math.round((state.cash || 0) - cost);
  const month = Number(state.month) || 0;
  state.campaign = { id: CAMPAIGN.id, cost, power: CAMPAIGN.power, from: month, until: month + CAMPAIGN.months };
  return { ok: true, campaign: state.campaign };
}

// معاينة المقعد قبل التوظيف: كم قوة يضيف هذا المرشح، وإلى أي وظيفة.
// كل شيء من employeePower وfunctionOf، فلا رقم جديد على الشاشة لا يفسّره المحرّك.
export function hirePreview(cand) {
  if (!cand) return null;
  const fnId = functionOf(cand.role);
  const fn = FUNCTIONS.find((f) => f.id === fnId);
  return { power: employeePower(cand), fn: fnId, fnName: fn ? fn.name : fnId };
}

export function distributionOf(state) {
  const out = {};
  for (const f of FUNCTIONS) out[f.id] = { id: f.id, name: f.name, heads: 0, power: 0, employees: [] };
  const list = (state && state.employees) || [];
  for (const e of list) {
    const fid = functionOf(e.role);
    const p = employeePower(e);
    out[fid].heads += 1;
    out[fid].power += p;
    out[fid].employees.push({ id: e.id, name: e.name, power: p });
  }
  // قوة الحملة تُضاف إلى وظيفتها وتُعرض منفصلة كي يعرف اللاعب مصدرها.
  const c = campaignOf(state);
  const target = c && out[c.fn || 'growth'];
  if (target) { target.campaign = Number(c.power) || 0; target.power += target.campaign; }
  return out;
}

export function teamPower(state) {
  const d = distributionOf(state);
  return FUNCTIONS.reduce((s, f) => s + d[f.id].power, 0);
}

// قوة المنافس من أرقام السوق نفسها: الجودة والحصة والفئة. لا رقم مخترع في الواجهة.
export function rivalPower(row) {
  if (!row) return 0;
  const quality = Number(row.quality) || 0;
  const share = Number(row.share) || 0;
  const tierMult = row.tier === 'big' ? 1.6 : row.tier === 'mid' ? 1.2 : 1;
  return Math.round((quality * 1.2 + share * 3) * tierMult);
}

// مقارنة كاملة مع منافس: كل صف يقرأ حقلًا موجودًا في المحرّك أو في صف السوق، بلا رقم مخترع.
const STAGE_NAME = { garage: 'المرآب', cowork: 'مساحة مشتركة', office: 'مكتب خاص', tower: 'البرج' };
const TIER_NAME = { big: 'كبيرة', mid: 'متوسطة', startup: 'ناشئة' };
export function comparison(state, row) {
  if (!state || !row) return [];
  // سيولة المنافس: صف السوق صار يحملها؛ وإن غابت فـnull (تُعرض «—») لا صفرًا مزعومًا
  const rawCash = row.cash;
  const rivalCash = (rawCash === null || rawCash === undefined || rawCash === '' || !Number.isFinite(Number(rawCash)))
    ? null : Math.round(Number(rawCash));
  return [
    { key: 'power', label: 'القوة', mine: teamPower(state), theirs: rivalPower(row), unit: 'num' },
    { key: 'fit', label: 'ملاءمة المنتج', mine: Math.round(Number(state.pmf) || 0), theirs: Math.round(Number(row.quality) || 0), unit: 'num' },
    { key: 'cash', label: 'السيولة', mine: Math.round(Number(state.cash) || 0), theirs: rivalCash, unit: 'money' },
    { key: 'tier', label: 'الفئة', mine: STAGE_NAME[state.stage] || String(state.stage || '-'), theirs: TIER_NAME[row.tier] || String(row.tier || '-'), unit: 'text' },
  ];
}

export function balance(state, row) {
  const mine = teamPower(state);
  const theirs = rivalPower(row);
  const total = mine + theirs;
  const minePct = total > 0 ? Math.round((mine / total) * 100) : 50;
  const verdict = total === 0 ? 'لا قوة لأحد بعد'
    : mine >= theirs * 1.25 ? 'تفوّق واضح لك'
      : mine > theirs ? 'تقدّم ضيق'
        : mine === theirs ? 'تكافؤ'
          : mine * 1.25 <= theirs ? 'تفوّق واضح عليك' : 'تأخّر ضيق';
  // لا يُقال «أنت تكسب» وسيولتك تنفد: الميزان يقرأ المدرج معه.
  let runway = Infinity;
  try {
    const burn = computeBurn(state);
    const net = burn - (state.mrr || 0);
    runway = net > 0 ? (state.cash || 0) / net : Infinity;
  } catch { runway = Infinity; }
  const cashCaveat = runway < 3
    ? (Number.isFinite(runway) ? `المدرج ${runway.toFixed(1)} شهر فقط: القوة على الورق لا تدفع الرواتب.` : 'الحرق أعلى من الإيراد.')
    : '';
  const winning = mine > theirs;
  const finalVerdict = cashCaveat && winning ? `${verdict} — لكن ${cashCaveat}` : verdict;
  return { mine, theirs, minePct, theirsPct: 100 - minePct, verdict: finalVerdict, runway, cashCaveat };
}

// ── خطط التوزيع: توجيه وزن وظيفة واحدة لهذا الشهر بكلفة معلنة وأثر يُطبَّق في الحسم لا في الواجهة.
export const PLANS = [
  { id: 'tech', name: 'شدّ التقنية', cost: 600, effect: 'الدين التقني ينزل 6', deltas: { techDebt: -6 } },
  { id: 'product', name: 'شدّ المنتج', cost: 600, effect: 'الملاءمة ترتفع 3', deltas: { pmf: 3 } },
  { id: 'growth', name: 'شدّ النمو', cost: 800, effect: 'الإيراد يرتفع 3% هذا الشهر', mrrPct: 0.03 },
  { id: 'data', name: 'شدّ البيانات', cost: 500, effect: 'الملاءمة ترتفع 2 والسمعة 1', deltas: { pmf: 2, reputation: 1 } },
  { id: 'ops', name: 'شدّ العمليات', cost: 400, effect: 'الحرق ينزل 3% هذا الشهر', burnCut: 0.03 },
];

export function planById(id) {
  for (const p of PLANS) if (p.id === id) return p;
  return null;
}

// تنفيذ الخطة: تُخصم الكلفة الآن وتُسجّل الخطة للشهر. تعيد سببًا واضحًا عند الرفض.
export function setPlan(state, id) {
  const plan = planById(id);
  if (!state || !plan) return { ok: false, reason: 'خطة غير معروفة' };
  if (state.plan) return { ok: false, reason: 'خطة الشهر مُقرّة بالفعل: خطة واحدة في الشهر' };
  if ((state.cash || 0) < plan.cost) return { ok: false, reason: `كلفتها ${plan.cost}$ وسيولتك ${Math.round(state.cash || 0)}$` };
  state.cash = Math.round((state.cash || 0) - plan.cost);
  state.plan = { id: plan.id, cost: plan.cost, month: state.month };
  return { ok: true, plan };
}

// أثر الخطة يُقرأ مرة واحدة عند حسم الشهر ثم تُمسح. بلا خطة = لا أثر.
export function consumePlan(state) {
  if (!state || !state.plan) return null;
  const plan = planById(state.plan.id);
  state.plan = null;
  if (!plan) return null;
  const out = { deltas: Object.assign({}, plan.deltas || {}), mrrPct: plan.mrrPct || 0, burnCut: plan.burnCut || 0, line: `خطة التوزيع «${plan.name}»: ${plan.effect}.` };
  return out;
}
