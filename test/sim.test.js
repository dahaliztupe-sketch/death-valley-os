// اختبار منطق المحرك: محاكاة جولات كاملة بلا واجهة.
// التشغيل: node test/sim.test.js

import { newGame, rngFor, syncRng, computeBurn, computeValuation, computeRunway } from '../js/engine/state.js';
import { classify } from '../js/engine/parser.js';
import { OUTCOMES } from '../js/data/decisions.js';
import { endMonth, applyDecisionDeltas } from '../js/engine/sim.js';
import { genCandidate } from '../js/data/employees.js';
import { seedToCode, codeToSeed } from '../js/lib/rng.js';

let failures = 0;
function check(name, cond) {
  if (cond) console.log(`PASS ${name}`);
  else { console.error(`FAIL ${name}`); failures++; }
}

// 1) البذرة: نفس الكود = نفس البذرة
const s1 = codeToSeed('X7K2P9');
check('seed code roundtrip', seedToCode(s1) === 'X7K2P9');

// 2) المحلل
check('parser launch', classify('أطلق ميزة جديدة طلبها العملاء').intent === 'launch_feature');
check('parser marketing', classify('حملة تسويقية كبيرة').intent === 'marketing');
check('parser rest', classify('أخذ إجازة وأستريح').intent === 'rest');
check('parser dirty', classify('انشر إشاعة تضرب سمعة المنافس').intent === 'dirty_trick');
check('parser fundraise', classify('أعرض على مستثمرين جولة تمويل').intent === 'fundraise');
check('parser unknown', classify('أشرب قهوة مع أمي').intent === 'unknown');
check('parser normalize hamza', classify('إطلاق ميزة').intent === 'launch_feature');

// 3) لعبة كاملة 24 شهرًا بقرارات متنوعة دون انهيار
const state = newGame({ founderName: 'اختبار', companyName: 'تجربة', backgroundId: 'corporate', seedCode: 'TEST99' });
check('initial month 1', state.month === 1);
check('initial cash', state.cash === 22000);

const script = ['أطلق ميزة جديدة', 'حملة تسويقية', 'أعد هيكلة الكود', 'دورة مبيعات مكثفة', 'ارفع الأسعار', 'خذ إجازة'];
let rng = rngFor(state);
for (let m = 0; m < 24 && !state.gameOver; m++) {
  const text = script[m % script.length];
  const { intent } = classify(text);
  const outcome = OUTCOMES[intent].apply(state, rng);
  applyDecisionDeltas(state, outcome.deltas);
  state.decisionsLog.push({ month: state.month, text, intent, deltas: outcome.deltas });
  // وظّف أول مرشح كل 3 أشهر إن سمحت السيولة
  if (m % 3 === 1 && state.candidates[0] && state.cash > state.candidates[0].salary * 3) {
    state.employees.push({ ...state.candidates[0] });
    state.candidates.shift();
  }
  // أسند كل مهمة لأول موظف أو المؤسس
  for (const t of state.tasks) {
    if (!t.assignee) t.assignee = state.employees[0] ? state.employees[0].id : 'founder';
  }
  const res = endMonth(state, rng);
  check(`month ${m + 1} resolves`, Number.isFinite(state.cash) && Number.isFinite(state.pmf));
  if (res.ending) { console.log(`  game over at month ${state.month}: ${res.ending.type}`); break; }
}
syncRng(state, rng);
check('valuation finite', Number.isFinite(computeValuation(state)));
check('runway computable', computeRunway(state) >= 0 || computeRunway(state) === Infinity);
check('candidates refreshed', state.candidates.length >= 3);

// 4) التحديدية: نفس البذرة ونفس القرارات = نفس النتيجة
function playScript(seedCode, turns) {
  const st = newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode });
  const r = rngFor(st);
  for (let i = 0; i < turns; i++) {
    const { intent } = classify(script[i % script.length]);
    const out = OUTCOMES[intent].apply(st, r);
    applyDecisionDeltas(st, out.deltas);
    endMonth(st, r);
  }
  return [st.cash, st.pmf, st.techDebt, st.mrr].join('|');
}
check('deterministic runs', playScript('ABCDE1', 8) === playScript('ABCDE1', 8));

// 5) الإفلاس ينهي اللعبة
const broke = newGame({ founderName: 'م', companyName: 'ن', backgroundId: 'dropout', seedCode: 'ZZZZZ9' });
broke.cash = -5;
const resBroke = endMonth(broke, rngFor(broke));
check('bankruptcy ending fires', resBroke.ending && resBroke.ending.type === 'bankruptcy');

// 6) مرشح يولد بحقول سليمة
const c = genCandidate(rngFor(state), 1, 1);
check('candidate fields', c.name && c.salary > 0 && c.skill >= 2 && c.skill <= 9 && c.face);

console.log(failures ? `\n${failures} FAILURES` : '\nALL PASS');
process.exit(failures ? 1 : 0);
