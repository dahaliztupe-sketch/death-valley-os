// V2 طور 11: قياس سوق بلا لاعب — هل يبقى حيًّا ومتنوعًا عبر بذور كثيرة، أم ينهار أو يتجمد؟
// قراءة فقط: لا يمس اقتصاد اللاعب ولا يكتب أي ملف.
import { newGame } from '../js/engine/state.js';
import { tickMarket, marketSnapshot, initMarket } from '../js/data/market.js';

const SEEDS = 200, MONTHS = 60;
let aliveSum = 0, aliveMin = 99, aliveMax = 0, deaths = 0, births = 0, playerSum = 0, months = 0;
const sharesAt60 = [];
let collapsed = 0;

for (let i = 0; i < SEEDS; i++) {
  const s = newGame({ founderName: 'بوت', companyName: 'سوق', backgroundId: 'dropout', seedCode: 'MB' + i });
  // لاعب متوسط الثبات: نفس الأرقام في كل بذرة حتى نقيس السوق وحده
  s.pmf = 45; s.mrr = 900;
  initMarket(s);
  for (let m = 1; m <= MONTHS; m++) {
    s.month = m;
    const r = tickMarket(s);
    deaths += r.deaths; births += r.births; months += 1;
    aliveSum += r.alive; aliveMin = Math.min(aliveMin, r.alive); aliveMax = Math.max(aliveMax, r.alive);
    if (r.alive < 4) collapsed += 1;
  }
  const snap = marketSnapshot(s);
  playerSum += snap.playerShare;
  sharesAt60.push(snap.rows[0] ? snap.rows[0].share : 0);
}

sharesAt60.sort((a, b) => a - b);
const med = sharesAt60[Math.floor(sharesAt60.length / 2)];
console.log(`بذور: ${SEEDS} · أشهر لكل بذرة: ${MONTHS}`);
console.log(`متوسط المنافسين الأحياء: ${(aliveSum / months).toFixed(1)} (أدنى ${aliveMin} · أعلى ${aliveMax})`);
console.log(`خروج: ${deaths} · دخول: ${births} · انهيارات (أقل من 4 أحياء): ${collapsed}`);
console.log(`متوسط حصة اللاعب عند الشهر 60: ${(playerSum / SEEDS).toFixed(1)}%`);
console.log(`حصة المتصدر عند الشهر 60: متوسط ${(sharesAt60.reduce((a, b) => a + b, 0) / SEEDS).toFixed(1)}% · وسيط ${med}%`);
