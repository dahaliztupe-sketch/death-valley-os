// تشغيل لعبة كاملة بلا واجهة (للمعايرة والتدريب والاختبارات). لا يستخدم DOM ولا localStorage.
import { newGame, rngFor, syncRng, computeRunway, avgLoyalty, computeBurn } from './state.js';
import { classify } from './parser.js';
import { STAGE_INTENT_BY_TEXT } from '../data/stagedecisions.js';
import { OUTCOMES, SUGGESTIONS } from '../data/decisions.js';
import { SETTLE_INTENT_BY_TEXT, SETTLE_OUTCOMES, monthSettlement } from '../data/settlements.js';
import { endMonth, applyDecisionDeltas } from './sim.js';
import { resolveCrisisChoice, mitigateWithBooks, CHAOS_EVENTS } from '../data/events.js';
import { SKILLS, TOOLS, canBuy, buy } from '../data/skills.js';
import { BACKGROUNDS } from '../data/backgrounds.js';
import { onHire } from './relations.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// متجه سمات عددي (0..1 تقريبًا) يصف حالة الشركة: يُستخدم في نموذج الخطر
export const FEATURE_NAMES = ['bias', 'runway', 'cash', 'mrr', 'pmf', 'debt', 'health', 'mental', 'loyalty', 'month', 'rep', 'team', 'burnCover'];
export function features(state) {
  const run = computeRunway(state);
  return [
    1,
    clamp((run === Infinity ? 24 : run) / 24, 0, 1),
    clamp(state.cash / 30000, -0.5, 1.5),
    clamp(state.mrr / 6000, 0, 1.5),
    clamp(state.pmf / 100, 0, 1),
    clamp(state.techDebt / 100, 0, 1),
    clamp(state.health / 100, 0, 1),
    clamp(state.mental / 100, 0, 1),
    clamp(avgLoyalty(state) / 100, 0, 1),
    clamp(state.month / 24, 0, 1),
    clamp((state.reputation || 0) / 50, -1, 1),
    clamp(state.employees.length / 8, 0, 1),
    run === Infinity ? 1 : 0,
  ];
}

export const INTENT_BY_TEXT = new Map(SUGGESTIONS.map(t => [t, classify(t).intent]));
export const TEXT_BY_INTENT = new Map(SUGGESTIONS.map(t => [classify(t).intent, t]));

export const POLICIES = {
  random: (state, rng) => rng.pick(SUGGESTIONS),
  prudent: (state, rng) => {
    const run = computeRunway(state);
    if (state.health < 35 || state.mental < 35) return 'أسبوع بلا عمل لأستعيد عقلي';
    if (run !== Infinity && run < 3.5) return state.mrr > 1500 ? '20 مكالمة مبيعات بنفسي' : 'أقطع كل صرف لا يبقينا أحياء';
    if (state.techDebt > 65) return 'أسدد الدين التقني قبل أن يخنق المنتج';
    return rng.pick(['أطلق الميزة التي يطلبها العملاء', '20 مكالمة مبيعات بنفسي', 'شهر كامل مع العملاء الحاليين فقط', 'أحرق ميزانية على حملة تسويقية']);
  },
  reckless: (state, rng) => rng.pick(['أعمل بلا نوم طوال الشهر', 'العبها قذرة: إشاعة عن المنافس', 'توسع إلى سوق خليجي', 'اطلب جولة تمويل من المستثمرين', 'أحرق ميزانية على حملة تسويقية']),
};

// سياسات التوظيف: كل سياسة قرارها في التوظيف، لا قاعدة واحدة للجميع.
// auto = القاعدة القديمة (تشغيل بلا سياسة توظيف)، فيبقى سلوك الاختبارات القديمة كما هو.
export const HIRING = {
  auto: (state) => state.employees.length < 4 && state.cash > 8000 && state.cash > (state.candidates[0] ? state.candidates[0].salary * 5 : Infinity),
  none: () => false,
  cautious: (state) => {
    const c = state.candidates[0];
    if (!c) return false;
    return state.employees.length < 4 && state.cash > c.salary * 8;
  },
  eager: (state) => {
    const c = state.candidates[0];
    if (!c) return false;
    return state.employees.length < 7 && state.cash > c.salary * 2;
  },
};

// روبوت المتجر: يشتري أرخص مهارة متاحة ثم أداة، بشرط أن يبقى له سيولة تكفي ~4 أشهر حرقًا
function botShop(state) {
  const burn = computeBurn(state);
  const keep = burn * 4;
  const opts = [...SKILLS.map(s => ['skill', s.id]), ...TOOLS.map(t => ['tool', t.id])]
    .map(([k, id]) => [k, id, canBuy(state, k, id)]).filter(x => x[2].ok && state.cash - x[2].price > keep)
    .sort((a, b) => a[2].price - b[2].price);
  if (opts[0]) buy(state, opts[0][0], opts[0][1]);
}

export function playRun({ seedCode, backgroundId, policy = 'random', maxMonths = 62, skillMode = 'start', startSkill = null, crisisPick = null, tick = null, hiring = 'auto' }) {
  const state = newGame({ founderName: 'روبوت', companyName: 'محاكاة', backgroundId: backgroundId || BACKGROUNDS[0].id, seedCode });
  if (skillMode === 'none') { state.prog.skills = []; state.prog.tools = []; }
  if (startSkill) state.prog.skills = [startSkill];
  const rng = rngFor(state);
  const pol = typeof policy === 'function' ? policy : POLICIES[policy];
  const trace = [];
  let ending = null;
  for (let m = 0; m < maxMonths && !ending; m++) {
    trace.push({ month: state.month, f: features(state) });
    const text = pol(state, rng);
    const intent = STAGE_INTENT_BY_TEXT.get(text) || classify(text).intent;
    const outcome = OUTCOMES[intent].apply(state, rng);
    applyDecisionDeltas(state, outcome.deltas, { intent });
    state.decisionsLog.push({ month: state.month, text, intent, deltas: outcome.deltas });
    // V2 طور 8: بطاقة حسم الشهر لا تستهلك قرار الشهر — تُطبق فوقه.
    { const stl = monthSettlement(state);
      if (stl) {
        const b = stl.branches[Math.floor(state.month / 3) % stl.branches.length];
        const o = SETTLE_OUTCOMES[b.id].apply(state, rng);
        applyDecisionDeltas(state, o.deltas, { intent: b.id });
        state.decisionsLog.push({ month: state.month, text: b.label, intent: b.id, deltas: o.deltas });
        state.flags = state.flags || {}; state.flags.settleDone = state.month;
      } }
    const hireFn = typeof hiring === 'function' ? hiring : (HIRING[hiring] || HIRING.auto);
    if (state.candidates[0] && hireFn(state)) {
      state.employees.push({ ...state.candidates[0] }); state.candidates.shift();
      onHire(state, state.employees[state.employees.length - 1]);
    }
    for (const t of state.tasks) if (!t.assignee) t.assignee = state.employees[0] ? state.employees[0].id : 'founder';
    if (skillMode === 'shop') botShop(state);
    if (tick) tick(state);
    const res = endMonth(state, rng);
    if (res.crisis && res.crisis.pending) {
      let idx = Math.floor(rng.next() * res.crisis.choices.length);
      if (crisisPick) { const f = crisisPick(res.crisis.id, res.crisis.choices.length, res.crisis); if (f != null) idx = f; }
      const r = resolveCrisisChoice(state, rng, res.crisis.id, idx);
      if (r) {
        const ev = CHAOS_EVENTS.find(e => e.id === res.crisis.id);
        const mit = mitigateWithBooks(state, ev && ev.bookTag, r.deltas);
        applyDecisionDeltas(state, mit.deltas, { crisis: true });
      }
    }
    if (res.ending) ending = res.ending;
  }
  syncRng(state, rng);
  return { ending: ending ? ending.type : 'timeout', months: state.month, trace, state };
}

export function isVictory(type) { return type === 'survivor' || type === 'acquired'; }
