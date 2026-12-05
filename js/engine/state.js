import { seedState, activateLegacy } from './legacy.js';
// حالة اللعبة: الإنشاء، الحفظ المحلي، واللقطات الشهرية لزر «ماذا لو».

import { createRng, randomSeed, seedToCode, codeToSeed, hashSeed } from '../lib/rng.js';
import { backgroundById } from '../data/backgrounds.js';
import { initRivals } from '../data/rivals.js';
import { ensureProg } from '../data/skills.js';
import { migrateState, isPlayableState, CURRENT_SCHEMA } from './migrations.js';
import { mirrorSave, clearMirror } from './storage.js';
import { scaleOverhead } from './difficulty.js';
import { normalizeLogo } from '../data/logo.js';
import { normalizeAvatar } from '../data/avatars.js';

const SAVE_KEY = 'dvos_save_v1';
const SNAPS_KEY = 'dvos_snaps_v1';

export function newGame({ founderName, companyName, backgroundId, seedCode, why, logo, founderAvatar }) {
  let seed;
  if (seedCode) {
    seed = codeToSeed(seedCode);
    if (seed === null) seed = hashSeed(seedCode);
  } else {
    seed = randomSeed();
  }
  const rng = createRng(seed);
  const bg = backgroundById(backgroundId);
  const state = {
    v: 1,
    seed, seedCode: seedToCode(seed),
    rngState: rng.state(),
    month: 1,
    stage: 'garage',
    cash: bg.cash,
    mrr: 0,
    pmf: bg.pmf,
    techDebt: 20,
    health: bg.health,
    mental: bg.mental,
    reputation: bg.reputation,
    founder: {
      name: founderName,
      company: companyName,
      logo: normalizeLogo(logo),
      avatar: normalizeAvatar(founderAvatar),
      background: bg.id,
      backgroundName: bg.name,
      skills: { ...bg.skills },
      stressTakenMult: bg.stressTakenMult,
      candidateCostMult: bg.candidateCostMult,
    },
    employees: [],
    candidates: [],
    tasks: [],
    features: [],
    seats: {},        // مقعد وظيفي → معرّف الموظف (js/ui/seats.js)
    advisor: null,    // مقعد المستشار المدفوع {name, cost, effect}
    marketLog: [],    // سجل السوق (js/ui/marketlog.js)
    plan: null,       // خطة التوزيع السارية لهذا الشهر (js/engine/power.js)
    campaign: null,   // حملة النمو السارية
    goals: null,      // لقطة أهداف الشهر {month, exit, impact, independence} (js/engine/goals.js)
    goalsPrev: null,  // لقطة الشهر الماضي   // حملة النمو السارية {id, cost, power, from, until} (js/engine/power.js)
    booksCollected: [],
    rivals: initRivals(rng),
    decisionsLog: [],
    relations: {},
    highestValuation: 0,
    marketingBoost: 0,
    flags: {},
    stats: { hired: 0, fired: 0, tones: {} },
    gameOver: false,
    schemaVersion: CURRENT_SCHEMA,
  };
  state.rngState = rng.state();
  ensureProg(state);
  if (why) {
    state.flags.why = why; state.flags['arc:why'] = 99;
    if (why === 'money') state.mental = Math.max(0, state.mental - 1);
    if (why === 'proof') state.mental = Math.min(100, state.mental + 2);
    if (why === 'problem') { state.pmf = Math.min(100, state.pmf + 3); state.mental = Math.min(100, state.mental + 1); }
  }
  seedState(state);
  return state;
}

export function rngFor(state) {
  const rng = createRng(state.seed);
  rng.restore(state.rngState);
  return rng;
}

export function syncRng(state, rng) { state.rngState = rng.state(); }

export function founderLivingCost(state) {
  return state.stage === 'garage' ? 1800 : state.stage === 'cowork' ? 2700 : state.stage === 'office' ? 3500 : 4300;
}

export function computeBurn(state) {
  // تضخم الأجور في الفصول المتأخرة: سوق المواهب يشتد (حتى +40% عند الشهر 60)
  const wageInfl = state.month > 24 ? 1 + Math.min(0.5, (state.month - 24) * 0.014) : 1;
  const salaries = Math.round(state.employees.reduce((s, e) => s + e.salary, 0) * wageInfl);
  const users = Math.round(state.mrr / 12);
  let server = 150 + users * 2;
  if (state.techDebt > 70) server *= 2;
  server = Math.round(server * (state.flags.serverCostMult || 1));
  const office = state.stage === 'garage' ? 100 : state.stage === 'cowork' ? 900 : state.stage === 'office' ? 2200 : 5000;
  // معيشة المؤسس: الفرق بين راتب وحقيقية التضحية
  const founderLiving = state.stage === 'garage' ? 1800 : state.stage === 'cowork' ? 2700 : state.stage === 'office' ? 3500 : 4300;
  // الفصول المتأخرة: دعم ومبيعات وامتثال تتبع حجم الإيراد (تكلفة النمو)
  const lateOverhead = state.month > 24 ? Math.round(state.mrr * Math.min(0.6, 0.22 + (state.month - 24) * 0.012)) : 0;
  const growthOverhead = Math.max(lateOverhead, scaleOverhead(state)); // V2 طور 2: العبء يتبع المرحلة لا الشهر فقط
  // مقعد المستشار المدفوع: كلفة شهرية ثابتة تُضاف للحرق (صفر بلا مستشار)
  const advisorCost = state.advisor && Number.isFinite(Number(state.advisor.cost)) ? Number(state.advisor.cost) : 0;
  let burn = salaries + server + office + founderLiving + growthOverhead + advisorCost;
  if (state.flags.costCut) burn = Math.round(burn * 0.85);
  if (state.flags.psychBuff) burn = Math.round(burn * 0.97);
  if (state.flags.planBurnCut) burn = Math.round(burn * (1 - state.flags.planBurnCut));
  return burn;
}

export function computeValuation(state) {
  // مضاعف التقييم يتقلص مع نضج السوق: 18× حتى الشهر 12 ثم يهبط حتى 11×
  const multiple = 18 - Math.min(7, Math.max(0, state.month - 12) * 0.15);
  const base = state.mrr * multiple * (0.5 + state.pmf / 50);
  const featuresBonus = state.features.length * 2500;
  const repBonus = Math.max(0, state.reputation) * 1000;
  let val = base + featuresBonus + repBonus;
  if ((state.booksCollected || []).includes('built-to-sell')) val *= 1.08;
  return Math.max(0, Math.round(val));
}

export function computeRunway(state) {
  const burn = computeBurn(state);
  const net = burn - state.mrr;
  if (net <= 0) return Infinity;
  return state.cash / net;
}

export function avgLoyalty(state) {
  if (!state.employees.length) return 50;
  return state.employees.reduce((s, e) => s + e.loyalty, 0) / state.employees.length;
}

export function saveGame(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* مساحة ممتلئة */ }
  try { localStorage.removeItem('dvos_cleared'); } catch {}
  mirrorSave(state);
}

export function loadGame() {
  activateLegacy();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const st = raw ? migrateState(JSON.parse(raw)) : null;
    return isPlayableState(st) ? st : null;
  } catch { return null; }
}

export function hasSave() { return !!loadGame(); }

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem(SNAPS_KEY);
  try { localStorage.setItem('dvos_cleared', '1'); } catch {}
  clearMirror();
}

export function pushSnapshot(state) {
  try {
    const snaps = JSON.parse(localStorage.getItem(SNAPS_KEY) || '[]');
    snaps.push({ month: state.month, state: JSON.parse(JSON.stringify(state)) });
    while (snaps.length > 8) snaps.shift();
    localStorage.setItem(SNAPS_KEY, JSON.stringify(snaps));
  } catch { /* تجاهل */ }
}

export function getSnapshot(monthsBack = 3) {
  try {
    const snaps = JSON.parse(localStorage.getItem(SNAPS_KEY) || '[]');
    if (snaps.length < 2) return null;
    const target = snaps[snaps.length - 1].month - monthsBack;
    let best = snaps[0];
    for (const s of snaps) if (s.month <= target) best = s;
    return best;
  } catch { return null; }
}
