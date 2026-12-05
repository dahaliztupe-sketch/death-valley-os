// حماية المعايرة (بند ML رقم 1): يمنع انحراف توزيع ضغوط الموت بعيدًا عن حصص الواقع بهدوء.
// البذور ثابتة في calib-measure، فالنتيجة حتمية ولا يهتز الاختبار.
// النطاقات فضفاضة عن قصد: تحرس الانحراف الكبير (تعديل توازن يمحو ضغط المال مثلًا)، لا تثبّت رقمًا.
// التشغيل: node test/calibration.test.js
import { measurePolicy } from '../tools/calib-measure.mjs';
import { REAL } from '../js/data/realdata.js';

let failures = 0;
function check(name, cond, detail = '') {
  if (cond) console.log(`PASS ${name}`);
  else { console.error(`FAIL ${name} ${detail}`); failures++; }
}
const inBand = (v, lo, hi) => v >= lo && v <= hi;

// 0) سلامة بيانات الواقع نفسها
const cbi = REAL.cbi;
check('بيانات الأسباب التسعة مكتملة', ['capital', 'pmf', 'timing', 'unitEconomics', 'pivot', 'outcompeted', 'operations', 'technical', 'fraud'].every(k => typeof cbi.reasonsFull[k] === 'number'));
check('مجموع الأسباب يتجاوز 100% (أسباب متعددة)', Object.values(cbi.reasonsFull).reduce((a, b) => a + b, 0) > 100);
check('مصدر النقل الثانوي موثق برابط', typeof cbi.reasonsFullSource.url === 'string' && cbi.reasonsFullSource.url.startsWith('https://'));
check('هدف الفريق مسجل مع تحذير الربط', cbi.teamTarget === 5 && typeof cbi.teamTargetNote === 'string' && cbi.teamTargetNote.length > 40);

// 1) الضغوط في اللعبة الفاشلة قريبة من حصص الواقع بالدرجة التي بلغتها المعايرة
const random = measurePolicy('random', 400);
const prudent = measurePolicy('prudent', 400);

check('random: ضغط رأس المال في نطاق المعايرة', inBand(random.pct.capital, 33, 62), `= ${random.pct.capital}%`);
check('prudent: ضغط رأس المال في نطاق المعايرة', inBand(prudent.pct.capital, 45, 80), `= ${prudent.pct.capital}%`);
check('prudent: ملاءمة السوق قريبة من واقع 43%', inBand(prudent.pct.pmf, 28, 50), `= ${prudent.pct.pmf}%`);
check('prudent: اقتصاد الوحدة لا ينفجر فوق الواقع بكثير', inBand(prudent.pct.unitEconomics, 22, 48), `= ${prudent.pct.unitEconomics}%`);
check('random: اقتصاد الوحدة قريب من واقع 19%', inBand(random.pct.unitEconomics, 10, 34), `= ${random.pct.unitEconomics}%`);

// 2) الضغوط لا تبتلع كل الألعاب الفاشلة (قياس بلا معنى لو صارت 100%)
for (const m of [random, prudent]) {
  check(`${m.policy}: لا ضغط يغطي كل الألعاب الفاشلة`, Object.values(m.pct).every(v => v < 90), JSON.stringify(m.pct));
}

// V2 طور 2 (4 ديسمبر 2026): الصعوبة تتبع المرحلة؛ هدف البقاء عند 60 شهرًا اقترب من واقع BLS (50.6%) وأعلنت الحزم الجديدة في docs/DECISIONS.md
// 3) قيد البقاء: التعديل الاقتصادي لا يقتل اللعبة ولا يجعلها سهلة
check('random: البقاء عند الشهر 60 داخل النطاق', inBand(random.survival60, 6, 24), `= ${random.survival60}%`);
check('prudent: البقاء عند الشهر 60 داخل النطاق', inBand(prudent.survival60, 48, 66), `= ${prudent.survival60}%`);
check('prudent: الحذر يبقى أفضل من العشوائي بفارق واضح', prudent.survival60 - random.survival60 >= 35);

console.log(`\nمعايرة: random رأس المال ${random.pct.capital}% · prudent ${prudent.pct.capital}% (الواقع ${cbi.reasons.capital}%) | بقاء ${random.survival60}% / ${prudent.survival60}%`);
if (failures) { console.error(`\n${failures} فحص فشل`); process.exit(1); }
console.log('calibration OK');
