// قياس: كم يجب أن يكون ربط حصة السوق بالإيراد حتى تصبح أفعال السوق ذات وزن، دون كسر المعايرة؟
// يمرّ على إعدادات (عامل، سقف) ويقيس لكل إعداد: ضغط رأس المال والبقاء للسياسة الحذرة والعشوائية،
// ثم بقاء وحصة لاعب يستخدم الأفعال. القيم الافتراضية في اللعبة لا تتغير بهذا الملف.
import { setShareLink } from '../js/engine/sim.js';
import { measurePolicy } from './calib-measure.mjs';
import { playRun } from '../js/engine/headless.js';
import { BACKGROUNDS } from '../js/data/backgrounds.js';
import { initMarket, tickMarket, marketSnapshot, applyMarketAction, actionState } from '../js/data/market.js';
import { computeBurn } from '../js/engine/state.js';
import { seedFor } from './calib-measure.mjs';

const SETTINGS = [[11000, 110], [20000, 250], [30000, 400], [45000, 600]];
const N_CAL = 200, N_ACT = 300, MONTHS = 62;

function actArm() {
  let survived = 0, shareSum = 0;
  for (let i = 0; i < N_ACT; i++) {
    const tick = (state) => {
      const m = initMarket(state);
      const burn = computeBurn(state);
      const alive = m.competitors.filter((c) => c.alive).sort((a, b) => b.share - a.share);
      for (const c of alive) {
        for (const id of ['partner', 'undercut', 'copy']) {
          const st = actionState(state, c).find((a) => a.id === id);
          if (!st || st.disabled || (state.cash || 0) - st.cost <= burn * 3) continue;
          if (applyMarketAction(state, c.id, id)) { tickMarket(state); return; }
        }
      }
      tickMarket(state);
    };
    const r = playRun({ seedCode: seedFor(i), backgroundId: BACKGROUNDS[i % BACKGROUNDS.length].id, policy: 'prudent', maxMonths: MONTHS, tick });
    if (r.months > 60) survived++;
    shareSum += marketSnapshot(r.state).playerShare;
  }
  return { survival: +(100 * survived / N_ACT).toFixed(1), share: +(shareSum / N_ACT).toFixed(1) };
}

console.log('عامل/سقف | حذر: رأس مال% · بقاء% | عشوائي: رأس مال% · بقاء% | لاعب يشتري: بقاء% · حصة%');
for (const [f, c] of SETTINGS) {
  setShareLink(f, c);
  const pru = measurePolicy('prudent', N_CAL);
  const ran = measurePolicy('random', N_CAL);
  const arm = actArm();
  console.log(`${f}/${c} | ${pru.pct.capital} · ${pru.survival60} | ${ran.pct.capital} · ${ran.survival60} | ${arm.survival} · ${arm.share}`);
}
setShareLink(11000, 110);
