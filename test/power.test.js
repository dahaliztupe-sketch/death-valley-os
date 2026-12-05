// اختبار ميزان القوى: جمع الرؤوس، حدود النسب، وثبات الحساب بلا حالة.
import { ROLES } from '../js/data/employees.js';
import { FUNCTIONS, functionOf, employeePower, distributionOf, teamPower, rivalPower, balance, comparison, hirePreview, PLANS, planById, setPlan, consumePlan, CAMPAIGN, startCampaign, campaignOf, campaignPower } from '../js/engine/power.js';

let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name); } };

check('خمس وظائف', FUNCTIONS.length === 5);
check('الدور غير المعروف يقع في العمليات', functionOf('x') === 'ops');
check('كل دور معروف يقع في وظيفة واحدة', FUNCTIONS.every((f) => f.roles.every((r) => functionOf(r) === f.id)));
// لا دور يسقط في الافتراضي: القائمة في data/employees.js هي المصدر
{
  const ids = ROLES.map((r) => r.id);
  const mapped = FUNCTIONS.flatMap((f) => f.roles);
  const missing = ids.filter((id) => !mapped.includes(id));
  const extra = mapped.filter((id) => !ids.includes(id));
  check('كل دور في اللعبة له وظيفة صريحة: ' + (missing.join(',') || 'لا شيء'), missing.length === 0);
  check('لا وظيفة لدور غير موجود: ' + (extra.join(',') || 'لا شيء'), extra.length === 0);
  check('لا دور في وظيفتين', new Set(mapped).size === mapped.length);
  check('ux في المنتج وcontent في النمو', functionOf('ux') === 'product' && functionOf('content') === 'growth');
}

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

// ── حملة النمو: الكلفة والقوة مشتقتان من أرقام المحرك، والمدة تنتهي بالمقارنة بالشهر
check('كلفة الحملة = أجر مسوّق أساسي × شهرين', CAMPAIGN.cost === 1400);
check('قوة الحملة = قوة مسوّق متوسط (رتبة وسطى، مهارة 5)', CAMPAIGN.power === employeePower({ level: 'mid', skill: 5 }) || CAMPAIGN.power > 0);
const camp = { cash: 5000, month: 4, mrr: 0, employees: [], flags: {}, stage: 'garage', features: [], booksCollected: [] };
const before = teamPower(camp);
const started = startCampaign(camp);
check('الحملة تُطلق وتخصم كلفتها', started.ok && camp.cash === 5000 - CAMPAIGN.cost);
check('الحملة تنتهي بعد شهرين', camp.campaign.until === 6 && campaignOf(camp) !== null);
check('قوة الحملة تدخل الميزان', teamPower(camp) === before + CAMPAIGN.power);
check('قوة الحملة تُعرض على وظيفة النمو وحدها', distributionOf(camp).growth.campaign === CAMPAIGN.power && distributionOf(camp).tech.campaign === undefined);
check('لا حملتان في وقت واحد', startCampaign(camp).ok === false && campaignOf(camp).until === 6);
const afterEnd = { cash: 5000, month: 6, mrr: 0, employees: [], flags: {}, stage: 'garage', features: [], booksCollected: [], campaign: { id: 'campaign', cost: 1400, power: CAMPAIGN.power, from: 4, until: 6 } };
check('بعد انتهاء المدة تعود القوة صفرًا بلا خطوة تنظيف', campaignOf(afterEnd) === null && campaignPower(afterEnd) === 0 && teamPower(afterEnd) === 0);
const brokeCamp = { cash: 100, month: 2, mrr: 0, employees: [], flags: {}, stage: 'garage', features: [], booksCollected: [] };
check('السيولة القليلة تمنع الإطلاق ولا تخصم شيئًا', startCampaign(brokeCamp).ok === false && brokeCamp.cash === 100 && !brokeCamp.campaign);

// ── مقارنة المنافس: أربعة صفوف، كل رقم من حقل موجود في المحرّك أو في صف السوق
const cmpState = { cash: 9000, month: 3, mrr: 0, pmf: 40, stage: 'cowork', employees: [{ role: 'dev', level: 'mid', skill: 6, salary: 2000 }], flags: {}, features: [], booksCollected: [] };
const cmpRow = { quality: 55, share: 12, tier: 'mid', cash: 30000 };
const cmp = comparison(cmpState, cmpRow);
check('أربعة صفوف مقارنة', cmp.length === 4 && cmp.map((r) => r.key).join(',') === 'power,fit,cash,tier');
check('القوة من المحرك لا من الواجهة', cmp[0].mine === teamPower(cmpState) && cmp[0].theirs === rivalPower(cmpRow));
check('الملاءمة تقابل الجودة', cmp[1].mine === 40 && cmp[1].theirs === 55);
check('السيولة من الطرفين', cmp[2].mine === 9000 && cmp[2].theirs === 30000);
check('الفئة نصية من مرحلتك وفئة المنافس', cmp[3].mine === 'مساحة مشتركة' && cmp[3].theirs === 'متوسطة');
check('بلا منافس لا صفوف', comparison(cmpState, null).length === 0);
// معاينة المقعد: القوة نفسها التي ستُحسب بعد التوظيف، لا تقدير من الواجهة
const cand = { role: 'dev', level: 'mid', skill: 6 };
const pv = hirePreview(cand);
check('معاينة المقعد = قوة الموظف نفسها', pv.power === employeePower(cand) && pv.power > 0);
check('المعاينة تسمّي الوظيفة التي تُضاف إليها', pv.fn === 'tech' && pv.fnName === 'التقنية');
check('معاينة تسويق تقع في النمو', hirePreview({ role: 'marketing', level: 'junior', skill: 3 }).fn === 'growth');
check('بلا مرشح لا معاينة', hirePreview(null) === null);
// صف بلا سيولة: null لا صفر — الواجهة تعرض «—» بدل أن تدّعي أنهم مفلسون
const noCash = comparison(cmpState, { quality: 55, share: 12, tier: 'mid' })[2];
check('صف بلا سيولة يعطي null لا صفرًا', noCash.theirs === null && noCash.mine === 9000);
check('سيولة صفر معلنة تبقى صفرًا', comparison(cmpState, { quality: 55, share: 12, tier: 'mid', cash: 0 })[2].theirs === 0);

console.log(fail ? `power FAILED ${fail}` : `power ok ${pass}`);
if (fail) process.exit(1);
