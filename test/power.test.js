// اختبار ميزان القوى: جمع الرؤوس، حدود النسب، وثبات الحساب بلا حالة.
import { FUNCTIONS, functionOf, employeePower, distributionOf, teamPower, rivalPower, balance } from '../js/engine/power.js';

let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name); } };

check('خمس وظائف', FUNCTIONS.length === 5);
check('الدور غير المعروف يقع في العمليات', functionOf('x') === 'ops');
check('كل دور معروف يقع في وظيفة واحدة', FUNCTIONS.every((f) => f.roles.every((r) => functionOf(r) === f.id)));

const intern = { id: 'a', role: 'dev', level: 'intern', skill: 0 };
const manager = { id: 'b', role: 'dev', level: 'manager', skill: 0 };
check('المدير أقوى من المتدرب بنفس المهارة', employeePower(manager) > employeePower(intern));
check('بلا موظف = صفر', employeePower(null) === 0);

const st = { employees: [intern, manager, { id: 'c', role: 'design', level: 'junior', skill: 4 }] };
const d = distributionOf(st);
check('مجموع الرؤوس يساوي عدد الموظفين', FUNCTIONS.reduce((s, f) => s + d[f.id].heads, 0) === 3);
check('المصمم في المنتج', d.product.heads === 1);
check('المطوران في التقنية', d.tech.heads === 2);
check('قوة الفريق = مجموع قوى الموظفين', teamPower(st) === employeePower(intern) + employeePower(manager) + employeePower({ role: 'design', level: 'junior', skill: 4 }));

check('قوة منافس كبير أعلى من ناشئ بنفس الأرقام', rivalPower({ quality: 50, share: 10, tier: 'big' }) > rivalPower({ quality: 50, share: 10, tier: 'startup' }));
check('بلا منافس = صفر', rivalPower(null) === 0);

const b = balance(st, { quality: 50, share: 10, tier: 'mid' });
check('النسب تجمع 100', b.minePct + b.theirsPct === 100);
check('فريق فارغ ضد منافس = تأخّر', balance({ employees: [] }, { quality: 80, share: 30, tier: 'big' }).verdict.includes('عليك'));
check('تكافؤ دقيق', balance({ employees: [] }, null).verdict === 'لا قوة لأحد بعد');
check('الحساب لا يعدّل الحالة', st.employees.length === 3 && !('distribution' in st));

console.log(fail ? `power FAILED ${fail}` : `power ok ${pass}`);
if (fail) process.exit(1);
