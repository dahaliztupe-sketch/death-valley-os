// حسم الشهر: اقتصاد، فريق، مهام، منافسون، فوضى، ونهايات.

import { checkAchievements, causeLine } from '../data/progress.js';
import { founderTicker } from '../data/founders.js';
import { applyHqStage, hqMonthlyFx } from '../data/hq.js';
import { computeBurn, computeValuation, avgLoyalty, founderLivingCost } from './state.js';
import { consumePlan } from './power.js';
import { snapshotGoals } from './goals.js';
import { rollScaleShock } from './difficulty.js';
import { updateJourney } from '../data/journey.js';
import { investorMeeting } from '../data/funding.js';
import { genTaskOffers, taskMonthlyGain } from '../data/tasks.js';
import { tickMarket } from '../data/market.js';
import { tickTraining } from '../data/employees.js';

// معامل ربط حصة السوق بالإيراد: القيم الافتراضية هي المعتمدة، وأدوات القياس تغيّرها مؤقتًا.
export const SHARE_LINK = { factor: 11000, cap: 110 };
export function setShareLink(factor, cap) { SHARE_LINK.factor = factor; SHARE_LINK.cap = cap; }
import { genCandidate, traitById, levelById, trainingDrift } from '../data/employees.js';
import { rollChaos, mitigateWithBooks, CHAOS_EVENTS } from '../data/events.js';
import { rivalsTurn } from '../data/rivals.js';
import { carryMonthly } from '../data/carry.js';
import { checkEndings, ACTS, actOf, HORIZON } from '../data/endings.js';
import { boardReview } from './board.js';
import { hostileReview } from './hostile.js';
import { clamp } from '../lib/dom.js';
import { createRng } from '../lib/rng.js';
import { scheduleEcho, dueEchoes } from '../data/echoes.js';
import { modifyDeltas, monthlyPassives, addXp, levelOf } from '../data/skills.js';
import { INTENT_TONES } from '../data/reactions.js';
import { relationsMonthly, memoryDrift, onQuitEcho, remember } from './relations.js';

function applyDeltas(state, deltas) {
  if (deltas.cash) state.cash += deltas.cash;
  if (deltas.mrr) state.mrr = Math.max(0, state.mrr + deltas.mrr);
  if (deltas.pmf) state.pmf = clamp(state.pmf + deltas.pmf, 0, 100);
  if (deltas.techDebt) state.techDebt = clamp(state.techDebt + deltas.techDebt, 0, 100);
  if (deltas.health) state.health = clamp(state.health + deltas.health, 0, 100);
  if (deltas.mental) state.mental = clamp(state.mental + deltas.mental, 0, 100);
  if (deltas.reputation) state.reputation = clamp(state.reputation + deltas.reputation, 0, 100);
  if (deltas.morale) {
    for (const e of state.employees) e.loyalty = clamp(e.loyalty + deltas.morale, 0, 100);
  }
}

export function applyDecisionDeltas(state, deltas, ctx = {}) {
  // نبرة القرار تُسجَّل حتميًا مع كل قرار (بند ML رقم 2): سمعتك القيادية تقرأ كل اختيار، لا المشاهَد منها فقط
  if (ctx.intent && INTENT_TONES[ctx.intent]) {
    state.stats = state.stats || {};
    state.stats.tones = state.stats.tones || {};
    const t = INTENT_TONES[ctx.intent];
    state.stats.tones[t] = (state.stats.tones[t] || 0) + 1;
  }
  applyDeltas(state, modifyDeltas(state, deltas, ctx));
  // خبرة: كل قرار 8 نقاط، وقرار الأزمة 14
  addXp(state, ctx.crisis ? 14 : 8);
}

// حسم شهر كامل بعد القرار. يعيد سجلًا بما حدث + أي فوضى + نهاية محتملة.
export function endMonth(state, rng) {
  // حارس: من ينادي endMonth بلا مولّد (أدوات، اختبارات) لا يجب أن ينهار داخل دور المنافسين
  if (!rng || typeof rng.int !== 'function') rng = createRng(state.seed || 1);
  const log = [];
  const ticker = [];

  // 1) تقدم المهام
  const completed = [];
  for (const task of state.tasks) {
    if (!task.assignee) continue;
    let skill, speedMult = 1;
    if (task.assignee === 'founder') {
      if (state.flags.resting) continue; // المؤسس في إجازة: مهامه تتجمد هذا الشهر
      skill = state.founder.skills[task.role === 'dev' ? 'dev' : task.role] || 4;
      if (state.flags.overworkBoost) speedMult = 1.6;
    } else {
      const emp = state.employees.find(e => e.id === task.assignee);
      if (!emp) { task.assignee = null; continue; }
      skill = emp.skill;
      const trait = traitById(emp.trait);
      // السرعة الفردية من السمة والمهارة فقط: معامل سرعة المستوى كان يعاقب المتدربين مرتين
      // (المهارة المنخفضة أصلًا تُبطئهم)، فأوقع المعايرة خارج نطاقها. المستوى يعمل عبر قيادة الفريق.
      speedMult = trait ? trait.speedMult : 1;
      // قائد الفريق يرفع من حوله: أفضل قائد حاضر يضيف معموله لكل موظف آخر
      const leadBoost = (state.employees || []).reduce((mx, x) => {
        if (x.id === emp.id || (x.trainingUntil && x.trainingUntil > state.month)) return mx;
        return Math.max(mx, levelById(x.level).leadBonus || 0);
      }, 0);
      speedMult *= 1 + leadBoost;
      emp.stress = clamp(emp.stress + task.difficulty * 3, 0, 100);
      if (emp.stress > 85) remember(emp, 'overworked', state.month);
    }
    task.progress += taskMonthlyGain(skill, speedMult, state.techDebt);
    if (task.progress >= task.need) completed.push(task);
  }
  for (const task of completed) {
    state.tasks = state.tasks.filter(t => t.id !== task.id);
    applyDeltas(state, { pmf: task.rewards.pmf, mrr: task.rewards.mrr, techDebt: task.rewards.debt });
    if (task.type === 'feature') {
      state.features.push(task.name);
      log.push(`اكتملت ميزة «${task.name}»: ملاءمة +${task.rewards.pmf}، إيراد +$${task.rewards.mrr}/شهر، دين تقني +${task.rewards.debt}.`);
    } else if (task.type === 'refactor') {
      log.push(`اكتملت «${task.name}»: الدين التقني ${task.rewards.debt}. الكود يتنفس مجددًا.`);
    } else {
      log.push(`أُصلح العطل «${task.name}» قبل أن يتحول لكارثة علاقات عامة.`);
    }
  }
  // مهام الأعطال المهملة تعاقب
  for (const task of state.tasks) {
    if (task.type === 'bug' && !task.assignee) {
      task.ignoredMonths = (task.ignoredMonths || 0) + 1;
      if (task.ignoredMonths >= 2) {
        applyDeltas(state, { mrr: -Math.round(state.mrr * 0.05), reputation: -3 });
        log.push(`العطل المهمل «${task.name}» كلّفك عملاء وسمعة هذا الشهر.`);
      }
    }
  }

  // 2) الاقتصاد
  { const fx = consumePlan(state);
    if (fx) {
      if (fx.deltas && Object.keys(fx.deltas).length) applyDeltas(state, fx.deltas);
      if (fx.mrrPct) state.mrr = Math.max(0, Math.round(state.mrr * (1 + fx.mrrPct)));
      if (fx.burnCut) state.flags.planBurnCut = fx.burnCut;
      log.push(fx.line);
    } }
  const buffs = new Set(state.booksCollected || []);
  const driftUp = buffs.has('crossing-chasm') ? 0.5 : 0;
  const churnMult = buffs.has('hooked') ? 0.9 : 1;
  let growth = (state.pmf - 40) / 250 + driftUp / 100;
  if (state.marketingBoost > 0) { growth += 0.08; state.marketingBoost -= 1; }
  if (state.techDebt > 70) growth -= 0.05 * churnMult;
  if (state.flags.retentionFocus) { growth += 0.04; state.flags.retentionFocus -= 1; }
  if (state.flags.partnership) growth += 0.05;
  // تشبّع السوق: النمو يتباطأ كلما اقترب الإيراد من سقف السوق القابل للخدمة، والسقف يتّسع ببطء مع الزمن
  if (growth > 0) growth *= Math.max(0, 1 - state.mrr / (150000 * (1 + state.month / 30)));
  state.mrr = Math.max(0, Math.round(state.mrr * (1 + growth)));

  const burn = computeBurn(state);
  state.cash = Math.round(state.cash + state.mrr - burn);
  log.push(`الحرق: $${burn.toLocaleString('en-US')} | الإيراد: $${state.mrr.toLocaleString('en-US')} | السيولة الآن: $${Math.round(state.cash).toLocaleString('en-US')}.`);

  state.lastBurn = burn;
  log.push(causeLine(state, burn, state.employees.reduce((a, e) => a + e.salary, 0)));
  monthlyPassives(state, burn);
  { const hf = hqMonthlyFx(state); if (Object.keys(hf).length) applyDeltas(state, hf); }
  addXp(state, 25);

  // 3) انجراف المؤشرات الطبيعي
  state.pmf = clamp(state.pmf - 1.25 - (state.month > 24 ? 0.9 : 0) + driftUp + (state.advisor ? 2 : 0), 0, 100); // المستشار: +2 ملاءمة شهريًا مقابل كلفته // بعد السنتين: السوق يتحرك والمنتج يشيخ
  if (!state.flags.costCut) state.techDebt = clamp(state.techDebt + 1, 0, 100);
  if (state.flags.costCut) state.flags.costCut -= 1;
  if (state.flags.fundingWinter) state.flags.fundingWinter -= 1;
  if (state.month > 12) state.health = clamp(state.health + 0.7, 0, 100), state.mental = clamp(state.mental + 0.5, 0, 100); // جسم اعتاد الإيقاع: تعافٍ بطيء بعد السنة الأولى
  { const cf = carryMonthly(state); if (Object.keys(cf.deltas).length) applyDeltas(state, cf.deltas); log.push(...cf.lines); }
  state.flags.overworkBoost = 0;
  state.flags.planBurnCut = 0;
  state.flags.resting = 0;

  // 4) الفريق: سمات وضغط وولاء
  const loyaltyDriftUp = buffs.has('no-rules') ? 0.4 : 0;
  // مؤسس يرتاح والفريق يعمل: الولاء يتآكل قليلًا (القيادة حضور، ليست رقمًا في كشوف المرتبات)
  if (state.flags.resting && state.employees.length) {
    for (const e of state.employees) e.loyalty = clamp(e.loyalty - 2, 0, 100);
  }
  for (const emp of [...state.employees]) {
    emp.months += 1;
    const trait = emp.trait;
    if (trait === 'team-glue') {
      for (const other of state.employees) if (other.id !== emp.id) other.loyalty = clamp(other.loyalty + 3, 0, 100);
    }
    if (trait === 'toxic-genius') {
      for (const other of state.employees) if (other.id !== emp.id) other.loyalty = clamp(other.loyalty - (state.month > 24 ? 2.5 : 4), 0, 100);
      state.techDebt = clamp(state.techDebt + 3, 0, 100);
    }
    if (trait === 'visionary') state.pmf = clamp(state.pmf + 1.5, 0, 100);
    if (trait === 'drama') {
      for (const other of state.employees) if (other.id !== emp.id) other.stress = clamp(other.stress + 3, 0, 100);
    }
    if (trait === 'workaholic') emp.stress = clamp(emp.stress + 6, 0, 100);

    const runway = burn - state.mrr > 0 ? state.cash / (burn - state.mrr) : 99;
    if (trait === 'mercenary' && runway < 2 && rng.chance(0.5)) {
      onQuitEcho(state, emp, log, 'المرتزق');
      state.employees = state.employees.filter(e => e.id !== emp.id);
      log.push(`المرتزق ${emp.name} استقال فجأة: شم رائحة الغرق قبل إعلانه.`);
      continue;
    }
    if (emp.stress > 85 && rng.chance(0.4)) {
      onQuitEcho(state, emp, log);
      state.employees = state.employees.filter(e => e.id !== emp.id);
      log.push(`${emp.name} انفجر توترًا واستقال برسالة من سطرين.`);
      continue;
    }
    // تعافٍ بطيء وانجراف الولاء نحو الوسط
    emp.stress = clamp(emp.stress - 4, 0, 100);
    emp.loyalty = clamp(emp.loyalty + (emp.loyalty < 50 ? 1.15 : -0.5) + (emp.months > 12 ? 0.8 : 0) + loyaltyDriftUp + memoryDrift(emp), 0, 100);
  }

  // 4a-bis) العالم الحي: علاقات الفريق تنجرف بتوافق السمات وتثقل التوتر
  relationsMonthly(state, rng, log);

  // 4b) العواقب المؤجلة: جدول قرار هذا الشهر ثم أعد المستحق
  scheduleEcho(state);
  for (const ec of dueEchoes(state)) { applyDeltas(state, ec.deltas); log.push(ec.line); }

  // قسط القرض البنكي (حدث bank-loan-offer): يُخصم كل شهر، ويُذكَّر به كل ثلاثة أشهر
  if (state.flags.loanBurden) { state.cash -= 450 * state.flags.loanBurden; if (state.month % 3 === 0) log.push('قسط القرض البنكي يُخصم كالعادة. الدين لا ينسى.'); }

  // 4b) العواقب المؤجلة (ميزة 2)
  scheduleEcho(state);
  for (const ec of dueEchoes(state)) { applyDeltas(state, ec.deltas); log.push(ec.line); }

  // 4c) المستثمر (V2 طور 3ج): يراجع النمو كل ستة أشهر بعد الجولة
  { if (state.flags.lastFundingNote) { log.push(state.flags.lastFundingNote); delete state.flags.lastFundingNote; }
    const im = investorMeeting(state); if (im) { applyDeltas(state, im.deltas); log.push(im.line); } }

  // 5) المنافسون
  ticker.push(...rivalsTurn(state, rng));
  { const ft = founderTicker(state.month, levelOf(state.prog ? state.prog.xp : 0)); if (ft) ticker.push(ft); }

  // 5b) صدمة الحجم (V2 طور 2): كلما كبرت الشركة زاد التعرض
  { const sh = rollScaleShock(state, rng, founderLivingCost(state)); if (sh) { log.push(sh); ticker.push(sh); } }

  // 6) الفوضى
  const crisis = rollChaos(state, rng);
  if (crisis && !crisis.pending) {
    const ev = CHAOS_EVENTS.find(e => e.id === crisis.id);
    const mit = mitigateWithBooks(state, ev && ev.bookTag, crisis.deltas);
    applyDeltas(state, mit.deltas);
    if (mit.bookId) crisis.mitigatedBy = mit.bookId;
    ticker.push(`عاجل: ${crisis.headline}`);
  } else if (crisis) {
    ticker.push(`عاجل: ${crisis.headline}`);
  }

  // 7) سوق العمل وعروض المهام تتجدد
  state.candidates = Array.from({ length: rng.int(3, 4) }, () =>
    genCandidate(rng, state.month, state.founder.candidateCostMult));
  // حدث المهندس البارز: مرشح استثنائي يظهر مرة واحدة في سوق العمل
  if (state.flags.starCandidate) {
    const star = genCandidate(rng, state.month, state.founder.candidateCostMult);
    star.skill = 9;
    star.name = 'كريم الشاذلي';
    star.salary = Math.round(star.salary * 1.4 / 10) * 10;
    star.loyalty = 55;
    star.trait = 'visionary';
    state.candidates.unshift(star);
    state.flags.starCandidate = 0;
    log.push('المهندس البارز ظهر في سوق العمل: مهارة 9 وسعر أعلى 40%. الفرصة لهذا الشهر فقط.');
  }
  state.tasks.push(...genTaskOffers(state, rng));
  // V2 طور 11: السوق يبني نفسه كل شهر. لا يمس اقتصاد اللاعب ولا يستهلك rng اللعبة.
  { const before = (state.market && state.market.playerShare) || 0;
    const mk = tickMarket(state);
    if (mk && mk.line) log.push(mk.line);
    // V2 طور 11: حصة السوق تتحرك بالإيراد، والإيراد يتبع الحصة — بسقف صغير حتى لا تبتلع المعايرة.
    const after = (state.market && state.market.playerShare) || 0;
    const dm = after - before;
    if (Math.abs(dm) > 0.004) {
      const bump = Math.max(-SHARE_LINK.cap, Math.min(SHARE_LINK.cap, Math.round(dm * SHARE_LINK.factor)));
      if (bump) { applyDeltas(state, { mrr: bump }); log.push(bump > 0 ? `السوق: حصتك زادت، ودخل معها ${bump}$ إيراد.` : `السوق: حصتك نزلت، وخرج معها ${Math.abs(bump)}$ إيراد.`); }
    } }
  // V2: من انتهى تدريبه يعود بمهارته الجديدة (ويُكتب في السجل).
  { const back = tickTraining(state);
    for (const e of back) log.push(`عاد ${e.name} من ${e.trainingName || 'التدريب'} بمهارة ${e.skill}.`); }
  // مخاطرة التدريب: من عاد ولم يُرقَّ ولم يُزَد راتبه يفقد الثقة، وقد يستقيل.
  for (const line of trainingDrift(state)) log.push(line);
  state.tasks = state.tasks.slice(-7);

  // 8) التقييم والمرحلة
  const valuation = computeValuation(state);
  state.highestValuation = Math.max(state.highestValuation, valuation);
  const prevStage = state.stage;
  state.stage = applyHqStage(state, valuation >= 2000000 ? 'tower' : valuation >= 500000 ? 'office' : valuation >= 100000 ? 'cowork' : 'garage');
  if (state.stage !== prevStage) {
    const names = { garage: 'المرآب', cowork: 'مساحة العمل المشتركة', office: 'المكتب الخاص', tower: 'برج المقر الرئيسي' };
    log.push(`انتقلت الشركة إلى: ${names[state.stage]}.`);
  }

  for (const st of updateJourney(state)) log.push(`مرحلة جديدة في رحلتك: «${st.name}» أنجزتها. ${st.goal}`);
  checkAchievements(state, log);
  state.month += 1;
  snapshotGoals(state); // لقطة أهداف الشهر الجديد تُحفظ مع الحفظ
  // انتقال الفصول: مكافأة صغيرة وهدف جديد
  { const act = ACTS.find(a => a.from === state.month);
    if (act && act.id > 1 && state.month <= HORIZON) {
      addXp(state, 80); applyDeltas(state, { mental: 4, reputation: 2 });
      log.push(`${act.name}. ${act.goal}. (+80 خبرة، راحة قصيرة بعد فصل كامل.)`);
    } }

  // 8.5) اجتماع المجلس: قد يُقيل المؤسس قبل فحص النهايات
  const board = boardReview(state);
  if (board) log.push(board.line);

  // 8.6) الاستحواذ العدائي: ضغط بلغ حده = بيع مفروض
  const hostile = hostileReview(state);
  if (hostile) log.push(hostile.line);

  // 9) النهايات
  const ending = checkEndings(state);
  if (ending) state.gameOver = true;

  // سجل الأخبار الدائم: كل سطر من الشريط يُحفظ بشهره (بحد أقصى 40) ليعود إليه اللاعب من واجهة الشريط
  if (ticker.length) {
    state.newsLog = (Array.isArray(state.newsLog) ? state.newsLog : []).concat(ticker.map(t => ({ m: state.month, t })));
    if (state.newsLog.length > 40) state.newsLog = state.newsLog.slice(-40);
  }
  return { log, ticker, crisis, ending, valuation };
}

export { avgLoyalty, applyDeltas };
