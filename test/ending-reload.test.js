// إعادة فتح تقرير النهاية بعد إعادة تحميل حفظ انتهى: النوع محفوظ أو يُستنتج، والتقرير نفسه، ولا انهيار بلا مولّد.
import { endingByType, checkEndings, ENDING_TEXT, buildPostmortem } from '../js/data/endings.js';
import { newGame } from '../js/engine/state.js';
import { endMonth } from '../js/engine/sim.js';

let failures = 0;
const check = (n, ok, d = '') => { if (ok) console.log('PASS ' + n); else { failures++; console.error('FAIL ' + n + ' ' + d); } };

const mk = (mut) => {
  const st = newGame({ founderName: 'مؤسس', companyName: 'شركة', backgroundId: 'dropout', seedCode: 'ERL1' });
  st.month = 24; st.onboarded = true; st.employees = [];
  mut(st);
  return st;
};

// 1) النوع وحده يكفي لبناء نهاية مطابقة لما يستنتجه المحرك من الحالة
const fired = mk((st) => { st.flags = st.flags || {}; st.flags.boardFired = true; st.cash = 1000; });
const live = checkEndings(fired);
check('حالة الإقالة تعطي نهاية fired', !!(live && live.type === 'fired'));
const byType = endingByType('fired');
check('endingByType(fired) يعيد نفس العنوان', !!(byType && live && byType.title === live.title), String(byType && byType.title));
check('endingByType لمعرّف مجهول = null', endingByType('nope') === null && endingByType(undefined) === null && endingByType('') === null);
check('كل نهاية معروفة لها endingByType', Object.keys(ENDING_TEXT).every((k) => {
  const e = endingByType(k);
  return e && e.type === k && e.title === ENDING_TEXT[k].title;
}));

// 2) تقرير مسار إعادة التحميل يطابق تقرير النهاية الحية حرفًا بحرف
const liveReport = buildPostmortem(fired, live, 500000);
const reloadReport = buildPostmortem(fired, byType, 500000);
check('تقرير إعادة الفتح يطابق التقرير الحي', JSON.stringify(liveReport) === JSON.stringify(reloadReport));

// 3) حارس رجعي: endMonth بلا مولّد أرقام لا ينهار داخل دور المنافسين
let threw = null;
try { endMonth(fired, undefined); } catch (e) { threw = e && e.message; }
check('endMonth بلا مولّد لا ينهار', threw === null, String(threw));

if (failures) { console.error('ending-reload: ' + failures + ' failures'); process.exit(1); }
console.log('ending-reload ok');
