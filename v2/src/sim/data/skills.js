// المهارات والأدوات: مهارات واقعية بأربع ندرات، ومتجر يشتريها اللاعب بالمال والمستوى.
// كل أثر صغير عمدًا (يميل الكفة ولا يكسر اللعبة). قيم الأثر الأساسية تُضرب في معامل الندرة.
import { hashSeed } from '../lib/rng.js';

export const TIERS = {
  common:    { name: 'شائعة',  mult: 1.0, price: 1200,  minLevel: 1, color: '#9aa7a0' },
  rare:      { name: 'نادرة',  mult: 1.6, price: 3200,  minLevel: 2, color: '#4aa3ff' },
  unique:    { name: 'فريدة',  mult: 2.4, price: 8000,  minLevel: 4, color: '#b86bff' },
  legendary: { name: 'أسطورية', mult: 3.4, price: 20000, minLevel: 6, color: '#ffb02e' },
};
// احتمالات المهارة الابتدائية. ملاحظة التحليل: 0.01% تعني مرة كل 10 آلاف لعبة، أي لا تُرى أبدًا في لعبة تدوم 24 شهرًا.
export const START_ODDS = { common: 0.60, rare: 0.28, unique: 0.10, legendary: 0.02 };
export const MAX_SKILLS = 5;

// fx: intent -> نسبة تضخيم الأثر الإيجابي لقرارات ذلك النوع؛ والباقي أثر سلبي/شهري:
// burnCut نسبة من التكلفة الشهرية تُرد، mentalRegen/healthRegen/pmfDrift/debtDrift/loyaltyDrift نقاط شهريًا،
// soften نسبة تخفيف الخسائر في الأزمات.
export const SKILLS = [
  // شائعة
  { id: 'bookkeeping', icon: '🧾', tier: 'common', name: 'مسك الدفاتر', real: 'تتبع الإيرادات والمصروفات شهريًا (المحاسبة الأساسية)', fx: { burnCut: 0.03 } },
  { id: 'cold-outreach', icon: '📞', tier: 'common', name: 'مبيعات مباشرة', real: 'التواصل البارد مع العملاء المحتملين ومتابعتهم', fx: { intent: { sales_push: 0.12 } } },
  { id: 'customer-interviews', icon: '🎙️', tier: 'common', name: 'مقابلات العملاء', real: 'الاكتشاف عبر مقابلات منظمة مع المستخدمين قبل البناء', fx: { pmfDrift: 0.4 } },
  { id: 'time-management', icon: '⏳', tier: 'common', name: 'إدارة الوقت', real: 'تحديد الأولويات وحماية ساعات التركيز', fx: { mentalRegen: 0.8 } },
  { id: 'basic-coding', icon: '💻', tier: 'common', name: 'برمجة أساسية', real: 'كتابة وتعديل الشيفرة بنفسك', fx: { intent: { launch_feature: 0.10, refactor: 0.10 } } },
  { id: 'public-speaking', icon: '🎤', tier: 'common', name: 'الإلقاء', real: 'العرض أمام المستثمرين والعملاء بوضوح', fx: { intent: { fundraise: 0.08, partnership: 0.08 } } },
  // نادرة
  { id: 'negotiation', icon: '🤝', tier: 'rare', name: 'التفاوض المبدئي', real: 'التفاوض على المصالح لا المواقف (منهج هارفارد)', fx: { intent: { partnership: 0.12, fundraise: 0.10 }, burnCut: 0.02 } },
  { id: 'product-mgmt', icon: '🧭', tier: 'rare', name: 'إدارة المنتج', real: 'ترتيب الأولويات بالأثر والجهد وقياس النتائج', fx: { intent: { launch_feature: 0.12, pivot: 0.10 }, pmfDrift: 0.3 } },
  { id: 'growth-marketing', icon: '📈', tier: 'rare', name: 'التسويق بالنمو', real: 'قنوات الاكتساب والتجارب السريعة وقياس تكلفة الاكتساب', fx: { intent: { marketing: 0.15 } } },
  { id: 'contract-law', icon: '⚖️', tier: 'rare', name: 'أساسيات العقود', real: 'قراءة العقود وبنود المسؤولية قبل التوقيع', fx: { soften: 0.08 } },
  { id: 'people-lead', icon: '👥', tier: 'rare', name: 'قيادة الفرق', real: 'تغذية راجعة منتظمة وتوضيح التوقعات', fx: { loyaltyDrift: 0.8, intent: { focus_retention: 0.12 } } },
  { id: 'data-analysis', icon: '📊', tier: 'rare', name: 'تحليل البيانات', real: 'قراءة المقاييس واتخاذ القرار منها', fx: { pmfDrift: 0.3, burnCut: 0.02 } },
  // فريدة
  { id: 'investor-relations', icon: '🏦', tier: 'unique', name: 'علاقات المستثمرين', real: 'التحديثات الدورية وبناء الثقة قبل الحاجة للتمويل', fx: { intent: { fundraise: 0.14 }, soften: 0.05 } },
  { id: 'systems-arch', icon: '🏗️', tier: 'unique', name: 'هندسة الأنظمة', real: 'تصميم أنظمة قابلة للتوسع وتقليل الدين التقني', fx: { debtDrift: -1.2, intent: { refactor: 0.15 } } },
  { id: 'crisis-mgmt', icon: '🚨', tier: 'unique', name: 'إدارة الأزمات', real: 'خطط الطوارئ والتواصل الصادق أثناء الأزمة', fx: { soften: 0.14, mentalRegen: 0.5 } },
  { id: 'pricing-strategy', icon: '🏷️', tier: 'unique', name: 'استراتيجية التسعير', real: 'التسعير على القيمة لا على التكلفة', fx: { intent: { raise_prices: 0.18, sales_push: 0.08 } } },
  // أسطورية
  { id: 'lean-ops', icon: '⚙️', tier: 'legendary', name: 'العمليات الرشيقة', real: 'إزالة الهدر على نهج نظام تويوتا للإنتاج', fx: { burnCut: 0.06, debtDrift: -0.8, soften: 0.06 } },
  { id: 'enterprise-sales', icon: '🏢', tier: 'legendary', name: 'مبيعات المؤسسات', real: 'دورات بيع طويلة مع أصحاب قرار متعددين', fx: { intent: { sales_push: 0.2, partnership: 0.15, expand: 0.1 } } },
  { id: 'founder-resilience', icon: '🛡️', tier: 'legendary', name: 'صلابة المؤسس', real: 'نوم وتمرين وحدود صحية تحفظ الأداء على المدى الطويل', fx: { mentalRegen: 1.4, healthRegen: 1.0, soften: 0.06 } },
];

export const TOOLS = [
  { id: 'crm', icon: '🗂️', name: 'نظام إدارة العملاء (CRM)', price: 400, real: 'يحفظ سجل المتابعات', fx: { intent: { sales_push: 0.06 } } },
  { id: 'analytics', icon: '🔍', name: 'أداة تحليلات المنتج', price: 500, real: 'يرى أين يترك المستخدمون', fx: { pmfDrift: 0.25 } },
  { id: 'monitoring', icon: '🛰️', name: 'مراقبة الأعطال', price: 450, real: 'ينبهك قبل أن يشتكي العملاء', fx: { soften: 0.04 } },
  { id: 'accounting-sw', icon: '🧮', name: 'برنامج محاسبة', price: 350, real: 'فواتير ومصروفات تلقائية', fx: { burnCut: 0.015 } },
  { id: 'ci-cd', icon: '🔁', name: 'نشر آلي واختبارات', price: 600, real: 'يقلل أعطال الإطلاق', fx: { debtDrift: -0.5 } },
  { id: 'focus-kit', icon: '🎧', name: 'سماعات عزل ومكتب مرتب', price: 300, real: 'تركيز أفضل ونوم أهدأ', fx: { mentalRegen: 0.4 } },
  { id: 'legal-templates', icon: '📄', name: 'قوالب عقود جاهزة', price: 500, real: 'تخفض أخطاء الصياغة', fx: { soften: 0.03 } },
  { id: 'email-tool', icon: '✉️', name: 'أداة بريد تسويقي', price: 400, real: 'حملات مجدولة ومقسمة', fx: { intent: { marketing: 0.06 } } },
];

export const skillById = (id) => SKILLS.find(s => s.id === id);
export const toolById = (id) => TOOLS.find(t => t.id === id);

// اختيار المهارة الابتدائية حتميًا من كود العالم (لا يستهلك مولد الأرقام العشوائية فلا يغير بقية العالم)
export function rollStartSkill(seedCode, odds = START_ODDS) {
  const u = (hashSeed('skill:' + seedCode) >>> 0) / 4294967296;
  let acc = 0, tier = 'common';
  for (const t of ['common', 'rare', 'unique', 'legendary']) { acc += odds[t]; if (u < acc) { tier = t; break; } }
  const pool = SKILLS.filter(s => s.tier === tier);
  const u2 = (hashSeed('skill2:' + seedCode) >>> 0) / 4294967296;
  return pool[Math.floor(u2 * pool.length)].id;
}

export function ensureProg(state) {
  if (!state.prog) state.prog = { xp: 0, skills: [rollStartSkill(state.seedCode)], tools: [], startSkill: null };
  if (!state.prog.startSkill) state.prog.startSkill = state.prog.skills[0] || null;
  return state.prog;
}

export const levelOf = (xp) => 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 40));
export const xpForLevel = (lv) => 40 * (lv - 1) * (lv - 1);
export function addXp(state, n) { ensureProg(state).xp += n; }

// يجمع كل الآثار الفعالة (المهارات تُضرب في معامل الندرة، الأدوات معاملها 1)
export function activeFx(state) {
  const p = ensureProg(state);
  const out = { intent: {}, burnCut: 0, mentalRegen: 0, healthRegen: 0, pmfDrift: 0, debtDrift: 0, loyaltyDrift: 0, soften: 0 };
  const add = (fx, m) => {
    for (const [k, v] of Object.entries(fx)) {
      if (k === 'intent') for (const [i, x] of Object.entries(v)) out.intent[i] = (out.intent[i] || 0) + x * m;
      else out[k] += v * m;
    }
  };
  for (const id of p.skills) { const s = skillById(id); if (s) add(s.fx, TIERS[s.tier].mult); }
  for (const id of p.tools) { const t = toolById(id); if (t) add(t.fx, 1); }
  out.soften = Math.min(out.soften, 0.4);
  out.burnCut = Math.min(out.burnCut, 0.15);
  return out;
}

// يعدّل أثر قرار: يضخم الإيجابي لنوع القرار، ويخفف السلبي في الأزمات
export function modifyDeltas(state, deltas, ctx = {}) {
  const fx = activeFx(state);
  const boost = ctx.intent ? (fx.intent[ctx.intent] || 0) : 0;
  const out = {};
  for (const [k, v] of Object.entries(deltas)) {
    if (typeof v !== 'number') { out[k] = v; continue; }
    if (v > 0 && boost) out[k] = Math.round(v * (1 + boost));
    else if (v < 0 && ctx.crisis && fx.soften) out[k] = Math.round(v * (1 - fx.soften));
    else out[k] = v;
  }
  return out;
}

// أثر شهري سلبي/إيجابي ثابت، يُستدعى من endMonth
export function monthlyPassives(state, burn) {
  const fx = activeFx(state);
  const clamp = (x) => Math.max(0, Math.min(100, x));
  if (fx.burnCut) state.cash += Math.round(burn * fx.burnCut);
  state.mental = clamp(state.mental + fx.mentalRegen);
  state.health = clamp(state.health + fx.healthRegen);
  state.pmf = clamp(state.pmf + fx.pmfDrift);
  state.techDebt = clamp(state.techDebt + fx.debtDrift);
  for (const e of state.employees) e.loyalty = clamp(e.loyalty + fx.loyaltyDrift);
}

export function canBuy(state, kind, id) {
  const p = ensureProg(state);
  if (kind === 'skill') {
    const s = skillById(id); if (!s) return { ok: false, why: 'غير موجودة' };
    const t = TIERS[s.tier];
    if (p.skills.includes(id)) return { ok: false, why: 'تملكها' };
    if (p.skills.length >= MAX_SKILLS) return { ok: false, why: `الحد ${MAX_SKILLS} مهارات` };
    if (levelOf(p.xp) < t.minLevel) return { ok: false, why: `تحتاج مستوى ${t.minLevel}` };
    if (s.tier === 'legendary' && p.skills.some(x => skillById(x).tier === 'legendary')) return { ok: false, why: 'أسطورية واحدة فقط' };
    if (state.cash < t.price) return { ok: false, why: 'السيولة لا تكفي' };
    return { ok: true, price: t.price };
  }
  const t = toolById(id); if (!t) return { ok: false, why: 'غير موجودة' };
  if (p.tools.includes(id)) return { ok: false, why: 'تملكها' };
  if (state.cash < t.price) return { ok: false, why: 'السيولة لا تكفي' };
  return { ok: true, price: t.price };
}

export function buy(state, kind, id) {
  const c = canBuy(state, kind, id);
  if (!c.ok) return c;
  const p = ensureProg(state);
  state.cash -= c.price;
  (kind === 'skill' ? p.skills : p.tools).push(id);
  return { ok: true, price: c.price };
}
