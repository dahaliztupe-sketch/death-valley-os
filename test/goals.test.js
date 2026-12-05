// لقطة الأهداف: حساب من أرقام المحرّك، لقطة واحدة لكل شهر، وفرق مفهوم عن الشهر الماضي.
import { goalScores, snapshotGoals, goalsDelta, pathSummary, PATHS } from '../js/engine/goals.js';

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

// مسار المخرج: القمة لا الحاضر (قرار المستخدم 17:37)
{
  const peak = { ...base(), highestValuation: 4000000, mrr: 0, pmf: 0, reputation: 0, cash: 12000 };
  const atPeak = goalScores(peak).exit;
  check('القمة تُقرأ: 4M من 8M = 50', atPeak === 50);
  const fallen = { ...peak, mrr: 0, pmf: 0, reputation: 0, cash: 500, features: [] };
  check('بعد الهبوط يبقى المسار على القمة', goalScores(fallen).exit === 50);
  const higher = { ...peak, highestValuation: 8000000 };
  check('قمة أعلى ترفع المسار إلى 100', goalScores(higher).exit === 100);
  const noPeak = { ...base(), highestValuation: undefined, mrr: 0, pmf: 0, reputation: 0 };
  check('بلا قمة مسجلة يُقرأ التقييم الحالي', goalScores(noPeak).exit === goalScores({ ...noPeak, highestValuation: 0 }).exit);
}

// المسارات الثلاثة عند النهاية
{
  const p = pathSummary(st);
  check('ثلاثة مسارات بأسمائها', p.rows.length === 3 && p.rows.map((r) => r.id).join(',') === 'exit,impact,independence');
  check('كل درجة بين 0 و100', p.rows.every((r) => r.score >= 0 && r.score <= 100));
  check('الدرجات هي نفسها في اللقطة', p.rows.every((r) => r.score === st.goals[r.id]));
  const best = p.rows.slice().sort((a, b) => b.score - a.score)[0];
  check('أقرب مسار هو الأعلى درجة', p.closest === best.id);
  const rich = { ...base(), month: 40, mrr: 60000, pmf: 100, reputation: 100, features: new Array(12).fill('f'), cash: 900000, highestValuation: 9000000 };
  check('مسار بلغ المئة يُعلَّم محقَّقًا', pathSummary(rich).rows.some((r) => r.reached) && pathSummary(rich).anyReached === true);
  const zero = pathSummary({ ...base(), month: 1, mrr: 0, pmf: 0, reputation: 0, cash: 0 });
  check('حالة فارغة: أصفار بلا أقرب مسار', zero.rows.every((r) => r.score === 0) && zero.closest === null && zero.anyReached === false);
}

console.log(fail ? `goals FAILED ${fail}` : `goals ok ${pass}`);
if (fail) process.exit(1);
