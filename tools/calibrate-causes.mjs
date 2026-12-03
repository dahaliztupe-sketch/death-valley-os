// معايرة أسباب الموت (بند ML رقم 1): يقيس «الضغوط الحاضرة في الأشهر الستة الأخيرة» لكل لعبة فاشلة
// ويقارنها بحصص أسباب الفشل الحقيقية الموثقة في js/data/realdata.js (CB Insights، أسباب متعددة لكل شركة).
// اللعبة تسجل نهاية واحدة لكن الواقع متعدد الأسباب، لذا نقيس الضغوط لا النهاية.
// timing لا بديل له داخل اللعبة: يُستبعد بصدق ولا يُخترع له مقياس.
// الاستخدام: node tools/calibrate-causes.mjs [N]
import { playRun, isVictory, POLICIES } from '../js/engine/headless.js';
import { BACKGROUNDS } from '../js/data/backgrounds.js';
import { REAL } from '../js/data/realdata.js';

const N = Number(process.argv[2] || 400);
const code = (i) => 'C' + String(100000 + i).slice(1);
const FAILED = new Set(['bankruptcy', 'burnout', 'clinic', 'walkout']);

// سمات المتجه: 1=runway(24=1), 2=cash(30000=1), 3=mrr(6000=1), 4=pmf(100=1), 6=health, 7=mental, 8=loyalty
function pressureFlags(trace, ending) {
  const last = trace.slice(-6);
  const any = (fn) => last.some(t => fn(t.f));
  return {
    capital: any(f => f[1] < 0.125) || ending === 'bankruptcy',        // مدرج أقل من 3 أشهر
    pmf: any(f => f[4] < 0.25),                                        // ملاءمة سوق تحت 25
    unitEconomics: any(f => f[3] < 0.25 && f[11] > 0.125),             // إيراد شهري ضعيف مع فريق (تكاليف)
    team: any(f => f[8] < 0.35) || ending === 'walkout',               // ولاء تحت 35
    founder: any(f => f[6] < 0.3 || f[7] < 0.3),                       // صحة أو ذهن تحت 30
  };
}

for (const policy of Object.keys(POLICIES)) {
  const counts = { capital: 0, pmf: 0, unitEconomics: 0, team: 0, founder: 0 };
  const endings = {};
  let failed = 0;
  for (let i = 0; i < N; i++) {
    const r = playRun({ seedCode: code(i) + 'X', backgroundId: BACKGROUNDS[i % BACKGROUNDS.length].id, policy });
    const type = r.ending || 'timeout';
    endings[type] = (endings[type] || 0) + 1;
    if (!FAILED.has(type)) continue;
    failed++;
    const flags = pressureFlags(r.trace, type);
    for (const k of Object.keys(counts)) if (flags[k]) counts[k]++;
  }
  const pct = (n) => +(100 * n / Math.max(1, failed)).toFixed(1);
  console.log(`\n== ${policy} (فاشلة: ${failed}/${N}) ==`);
  console.log('نهايات:', JSON.stringify(endings));
  console.log('ضغوط الأشهر الستة الأخيرة (% من الألعاب الفاشلة، متعددة الأسباب):');
  console.log(`  رأس المال:  لعب ${pct(counts.capital)}%  | واقع CBI 70%  | فجوة ${(pct(counts.capital) - 70).toFixed(1)}`);
  console.log(`  ملاءمة السوق: لعب ${pct(counts.pmf)}%  | واقع CBI 43%  | فجوة ${(pct(counts.pmf) - 43).toFixed(1)}`);
  console.log(`  اقتصاد الوحدة: لعب ${pct(counts.unitEconomics)}%  | واقع CBI 19%  | فجوة ${(pct(counts.unitEconomics) - 19).toFixed(1)}`);
  console.log(`  الفريق:    لعب ${pct(counts.team)}%  | لا هدف موثق (الرسم الكامل صورة)`);
  console.log(`  المؤسس:    لعب ${pct(counts.founder)}%  | لا هدف موثق (خارج أسباب CBI)`);
  console.log('  (timing مستبعد: لا بديل له داخل اللعبة، ولا نخترع مقياسًا)');
}
console.log('\nالمرجع: ' + REAL.cbi.publisher + ' — ' + REAL.cbi.scope);
