// لقطة الأهداف: حساب من أرقام المحرّك، لقطة واحدة لكل شهر، وفرق مفهوم عن الشهر الماضي.
import { goalScores, snapshotGoals, goalsDelta } from '../js/engine/goals.js';

let pass = 0, fail = 0;
const check = (n, ok) => { if (ok) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n); } };

const base = () => ({ month: 3, cash: 12000, mrr: 0, pmf: 10, reputation: 5, features: [], employees: [], flags: {}, stage: 'garage', booksCollected: [], rivals: [] });

const s0 = goalScores(base());
check('ثلاثة مسارات وكلها بين 0 و100', ['exit', 'impact', 'independence'].every((k) => Number.isFinite(s0[k]) && s0[k] >= 0 && s0[k] <= 100));
check('شركة بلا إيراد ليست مستقلة', s0.independence < 100);

const st = base();
const snap = snapshotGoals(st);
check('اللقطة تُحفظ في الحالة مع رقم الشهر', !!snap && st.goals.month === 3 && typeof st.goals.exit === 'number');
const again = snapshotGoals(st);
check('إعادة النداء في نفس الشهر لا تمسح اللقطة', again === st.goals && st.goalsPrev === null);

st.month = 4; st.mrr = 20000; st.pmf = 40;
snapshotGoals(st);
check('الشهر الجديد يصير لقطة سابقة', st.goals.month === 4 && st.goalsPrev && st.goalsPrev.month === 3);
const d = goalsDelta(st);
check('الفرق يُحسب بين اللقطتين', !!d && d.impact > 0 && d.exit >= 0);
check('بلا سابقة لا فرق', goalsDelta({ goals: st.goals, goalsPrev: null }) === null);
check('حالة غائبة لا تكسر اللقطة', snapshotGoals(null) === null && goalsDelta(null) === null);

console.log(fail ? `goals FAILED ${fail}` : `goals ok ${pass}`);
if (fail) process.exit(1);
