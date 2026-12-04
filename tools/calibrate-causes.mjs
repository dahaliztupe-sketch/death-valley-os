// معايرة أسباب الموت (بند ML رقم 1): يقيس «الضغوط الحاضرة في الأشهر الستة الأخيرة» لكل لعبة فاشلة
// ويقارنها بحصص أسباب الفشل الحقيقية الموثقة في js/data/realdata.js (CB Insights، أسباب متعددة لكل شركة).
// اللعبة تسجل نهاية واحدة لكن الواقع متعدد الأسباب، لذا نقيس الضغوط لا النهاية.
// timing لا بديل له داخل اللعبة: يُستبعد بصدق ولا يُخترع له مقياس.
// الاستخدام: node tools/calibrate-causes.mjs [N]
import { POLICIES } from '../js/engine/headless.js';
import { REAL } from '../js/data/realdata.js';
import { measurePolicy } from './calib-measure.mjs';

const N = Number(process.argv[2] || 400);
const real = REAL.cbi.reasons;
const gap = (played, target) => (played - target).toFixed(1);

for (const policy of Object.keys(POLICIES)) {
  const m = measurePolicy(policy, N);
  console.log(`\n== ${policy} (فاشلة: ${m.failed}/${m.n} | بقاء 60 شهرًا: ${m.survival60}%) ==`);
  console.log('نهايات:', JSON.stringify(m.endings));
  console.log('ضغوط الأشهر الستة الأخيرة (% من الألعاب الفاشلة، متعددة الأسباب):');
  console.log(`  رأس المال:  لعب ${m.pct.capital}%  | واقع CBI ${real.capital}%  | فجوة ${gap(m.pct.capital, real.capital)}`);
  console.log(`  ملاءمة السوق: لعب ${m.pct.pmf}%  | واقع CBI ${real.pmf}%  | فجوة ${gap(m.pct.pmf, real.pmf)}`);
  console.log(`  اقتصاد الوحدة: لعب ${m.pct.unitEconomics}%  | واقع CBI ${real.unitEconomics}%  | فجوة ${gap(m.pct.unitEconomics, real.unitEconomics)}`);
  console.log(`  الفريق:    لعب ${m.pct.team}%  | هدف مرجعي ${REAL.cbi.teamTarget}% (أقرب فئة، ربط فضفاض)  | فجوة ${gap(m.pct.team, REAL.cbi.teamTarget)}`);
  console.log(`  المؤسس:    لعب ${m.pct.founder}%  | خارج قائمة CBI (لا هدف) — يُقاس ولا يُضبط`);
  console.log('  (timing مستبعد: لا بديل له داخل اللعبة، ولا نخترع مقياسًا)');
}
console.log('\nالمرجع: ' + REAL.cbi.publisher + ' — ' + REAL.cbi.scope);
console.log('بقية الأسباب التسعة (pivot 6، outcompeted 6، operations 5، technical 3، fraud 3): ' + REAL.cbi.reasonsFullSource.url + ' (نقل ثانوي، ' + REAL.cbi.reasonsFullSource.publisher + ')');
console.log('ملاحظة الفريق: ' + REAL.cbi.teamTargetNote);
