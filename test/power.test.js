// اختبار ميزان القوى: جمع الرؤوس، حدود النسب، وثبات الحساب بلا حالة.
import { FUNCTIONS, functionOf, employeePower, distributionOf, teamPower, rivalPower, balance, PLANS, planById, setPlan, consumePlan } from '../js/engine/power.js';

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

// ── خطط التوزيع
check('خمس خطط', PLANS.length === 5);
check('خطة بمعرّف مجهول = لا شيء', planById('zzz') === null);

const rich = { cash: 5000, month: 3, mrr: 0, employees: [], flags: {} };
const r1 = setPlan(rich, 'tech');
check('الخطة تُنفَّذ', r1.ok === true && rich.plan.id === 'tech');
check('الكلفة تُخصم فورًا', rich.cash === 4400);
check('خطة ثانية في نفس الشهر مرفوضة', setPlan(rich, 'product').ok === false);
const fx = consumePlan(rich);
check('الأثر يخرج عند الحسم', !!fx && fx.deltas.techDebt === -6 && !!fx.line);
check('الخطة تُمسح بعد الحسم', rich.plan === null && consumePlan(rich) === null);

const poor = { cash: 100, month: 1, mrr: 0, employees: [], flags: {} };
check('بلا سيولة كافية تُرفض بسبب واضح', setPlan(poor, 'growth').ok === false && !poor.plan && poor.cash === 100);

const ops = { cash: 2000, month: 2, mrr: 0, employees: [], flags: {} };
setPlan(ops, 'ops');
check('خطة العمليات تعيد خفض حرق', consumePlan(ops).burnCut === 0.03);

// ── الميزان لا يقول «تكسب» وسيولتك تنفد
const dying = { cash: 500, month: 4, mrr: 0, employees: [{ role: 'dev', level: 'manager', skill: 9, salary: 3000 }], flags: {}, stage: 'garage', features: [], booksCollected: [] };
const bd = balance(dying, { quality: 10, share: 1, tier: 'startup' });
check('تفوّق على الورق مع مدرج قصير يُذكر فيه المدرج', bd.mine > bd.theirs && bd.cashCaveat !== '' && bd.verdict.includes('لكن'));
const safe = { cash: 900000, month: 4, mrr: 50000, employees: [{ role: 'dev', level: 'manager', skill: 9, salary: 3000 }], flags: {}, stage: 'garage', features: [], booksCollected: [] };
check('مدرج طويل = بلا تحذير', balance(safe, { quality: 10, share: 1, tier: 'startup' }).cashCaveat === '');

console.log(fail ? `power FAILED ${fail}` : `power ok ${pass}`);
if (fail) process.exit(1);
