// بذرة العالم: الكود صالح أو مرفوض، ونفس الكود يعطي نفس التشغيل.
import { isValidSeedCode, normalizeSeedCode, seedToCode, codeToSeed, hashSeed } from '../js/lib/rng.js';
import { newGame } from '../js/engine/state.js';
import { playRun } from '../js/engine/headless.js';

let failures = 0;
const check = (name, ok) => { if (ok) console.log('PASS ' + name); else { failures++; console.error('FAIL ' + name); } };

check('كود صحيح: ستة أحرف من الأبجدية', isValidSeedCode('X7K2P9'));
check('المسافات والحروف الصغيرة تُطبَّع', normalizeSeedCode(' x7k2 p9 ') === 'X7K2P9' && isValidSeedCode('x7k2p9'));
check('أقل من ستة أحرف مرفوض', isValidSeedCode('ABC') === false);
check('حرف محظور (O أو 0 أو 1) مرفوض', isValidSeedCode('ABC0DE') === false && isValidSeedCode('ABCODE') === false);
check('فارغ مرفوض', isValidSeedCode('') === false && isValidSeedCode(null) === false);
check('تحويل ذهاب وعودة', seedToCode(codeToSeed('X7K2P9')) === 'X7K2P9');

// نفس الكود = نفس العالم
const a = newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode: 'X7K2P9' });
const b = newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode: 'x7k2p9' });
check('نفس الكود بحروف مختلفة = نفس البذرة', a.seed === b.seed && a.seedCode === 'X7K2P9');
check('الكود المخزَّن قياسي', isValidSeedCode(a.seedCode));

const run1 = playRun({ seedCode: 'X7K2P9', backgroundId: 'dropout', policy: 'prudent', maxMonths: 18 });
const run2 = playRun({ seedCode: 'X7K2P9', backgroundId: 'dropout', policy: 'prudent', maxMonths: 18 });
check('نفس الكود: نفس النهاية', (run1.state.month === run2.state.month) && (Math.round(run1.state.cash) === Math.round(run2.state.cash)));
check('نفس الكود: نفس الإيراد والملاءمة', Math.round(run1.state.mrr) === Math.round(run2.state.mrr) && Math.round(run1.state.pmf) === Math.round(run2.state.pmf));
const run3 = playRun({ seedCode: 'M4N8Q2', backgroundId: 'dropout', policy: 'prudent', maxMonths: 18 });
check('كود مختلف: عالم مختلف', hashSeed('X7K2P9') !== hashSeed('M4N8Q2') && (Math.round(run1.state.cash) !== Math.round(run3.state.cash) || Math.round(run1.state.mrr) !== Math.round(run3.state.mrr)));

// كود غير قياسي يُحوَّل بهاش ثابت (لا يتغير بين تشغيلين) لكنه ليس للمشاركة
check('كود غير قياسي: هاش ثابت', hashSeed('abc') === hashSeed('abc') && isValidSeedCode('abc') === false);

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('seed ok');
