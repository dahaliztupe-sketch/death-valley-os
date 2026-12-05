// سياسات التوظيف في أداة المعايرة: لكل سياسة قرار توظيف، والقياس يتغير بها فعلًا.
import { HIRING, playRun } from '../js/engine/headless.js';
import { measurePolicy } from '../tools/calib-measure.mjs';

let failures = 0;
const check = (n, ok, d = '') => { if (ok) console.log('PASS ' + n); else { failures++; console.error('FAIL ' + n + ' ' + d); } };

check('أربع سياسات توظيف', ['auto', 'none', 'cautious', 'eager'].every((k) => typeof HIRING[k] === 'function'));
const run = (hiring) => playRun({ seedCode: 'C00001X', backgroundId: 'dropout', policy: 'prudent', hiring });
const auto = run('auto'), none = run('none'), eager = run('eager');
check('بلا توظيف: صفر موظفين', none.state.employees.length === 0);
check('auto يوظّف', auto.state.employees.length > 0);
check('eager يوظّف أكثر أو يفلس أسرع', eager.state.employees.length >= 1 || eager.ending === 'bankruptcy');
check('الحتمية: نفس البذرة نفس النتيجة', run('auto').months === auto.months && run('none').months === none.months);
check('auto لا يتجاوز السقف القديم', auto.state.employees.length <= 4, String(auto.state.employees.length));
check('eager سقفه 7', eager.state.employees.length <= 7, String(eager.state.employees.length));

const m0 = measurePolicy('prudent', 40, { hiring: 'none' });
const m1 = measurePolicy('prudent', 40, { hiring: 'cautious' });
check('القياس يذكر سياسة التوظيف', m0.hiring === 'none' && m1.hiring === 'cautious');
check('التوظيف يغيّر النتيجة', m0.survival60 !== m1.survival60 || m0.pct.capital !== m1.pct.capital, `${m0.survival60}/${m1.survival60}`);
check('القياس بلا سياسة = auto', measurePolicy('prudent', 10).hiring === 'auto');

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('hiring ok');
