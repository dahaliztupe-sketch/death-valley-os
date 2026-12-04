// V2 طور 11 (القياس): هل أفعال السوق (انسخ/سعّر أرخص/شراكة) تُحسّن البقاء فعلًا، أم مجرد زراعة نقود؟
// يقارن ثلاث سبل على نفس البذور ونفس السياسة الحذرة، فالفارق لا يأتي إلا من الأفعال.
// قراءة فقط: لا يكتب أي ملف.
import { playRun } from '../js/engine/headless.js';
import { BACKGROUNDS } from '../js/data/backgrounds.js';
import { initMarket, tickMarket, marketSnapshot, applyMarketAction, actionState } from '../js/data/market.js';
import { computeBurn } from '../js/engine/state.js';
import { seedFor, FAILED } from './calib-measure.mjs';

const N = 400, MONTHS = 62;

// حارس السيولة: لا نصرف على منافس إلا إذا بقي بعدها ما يكفي 3 أشهر حرقًا.
function canSpend(state, cost) {
  const burn = computeBurn(state);
  return (state.cash || 0) - cost > burn * 3;
}

// يختار منافسًا حيًّا ويجرّب الأفعال بالترتيب من الأنفع للأخطر.
function act(state, order, log) {
  const m = initMarket(state);
  const alive = m.competitors.filter((c) => c.alive).sort((a, b) => b.share - a.share);
  for (const c of alive) {
    for (const id of order) {
      const st = actionState(state, c).find((a) => a.id === id);
      if (!st || st.disabled) continue;
      if (!canSpend(state, st.cost)) continue;
      const res = applyMarketAction(state, c.id, id);
      if (res) { log.actions++; log.spend += st.cost; return; }
    }
  }
}

const ARMS = {
  'بلا أفعال': () => null,
  'فعّال (محافظ)': (log) => (state) => act(state, ['partner', 'undercut', 'copy'], log),
  'متهور (يحرق)': (log) => (state) => {
    const m = initMarket(state);
    const alive = m.competitors.filter((c) => c.alive).sort((a, b) => b.share - a.share);
    const c = alive[0];
    if (!c) return;
    for (const id of ['undercut', 'copy', 'partner']) {
      const st = actionState(state, c).find((a) => a.id === id);
      if (st && !st.disabled) { if (applyMarketAction(state, c.id, id)) { log.actions++; log.spend += st.cost; return; } }
    }
  },
};

const results = {};
for (const name of Object.keys(ARMS)) {
  const log = { actions: 0, spend: 0 };
  const makeTick = ARMS[name](log);
  let survived = 0, shareSum = 0, mrrSum = 0, cashSum = 0;
  const endings = {};
  for (let i = 0; i < N; i++) {
    const hook = makeTick ? (state) => { makeTick(state); tickMarket(state); } : null;
    const r = playRun({ seedCode: seedFor(i), backgroundId: BACKGROUNDS[i % BACKGROUNDS.length].id, policy: 'prudent', maxMonths: MONTHS, tick: hook });
    const type = r.ending || 'timeout';
    endings[type] = (endings[type] || 0) + 1;
    if (r.months > 60) survived++;
    const snap = marketSnapshot(r.state);
    shareSum += snap.playerShare;
    mrrSum += r.state.mrr || 0;
    cashSum += r.state.cash || 0;
  }
  results[name] = {
    survival60: +(100 * survived / N).toFixed(1),
    share: +(shareSum / N).toFixed(1),
    mrr: Math.round(mrrSum / N),
    cash: Math.round(cashSum / N),
    actions: log.actions,
    spend: log.spend,
    failed: N - Object.keys(endings).filter((k) => !FAILED.has(k)).reduce((a, k) => a + endings[k], 0),
    endings,
  };
}

console.log(`بذور: ${N} · سياسة: prudent · ${MONTHS} شهرًا كحد أقصى\n`);
for (const k of Object.keys(results)) {
  const r = results[k];
  const end = Object.entries(r.endings).sort((a, b) => b[1] - a[1]).map(([a, b]) => `${a} ${b}`).join(' · ');
  console.log(`${k}: بقاء 60 شهرًا ${r.survival60}% · حصة ${r.share}% · إيراد ${r.mrr} · نقد ${r.cash}`);
  console.log(`  أفعال: ${r.actions} (صرف ${r.spend}) · نهايات: ${end}`);
}
const base = results['بلا أفعال'].survival60;
for (const k of Object.keys(results)) {
  if (k === 'بلا أفعال') continue;
  console.log(`\nفرق البقاء «${k}» − «بلا أفعال»: ${(results[k].survival60 - base).toFixed(1)} نقطة`);
}
