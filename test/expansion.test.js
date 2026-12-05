// التوسع: شرط الإيراد والكلفة، والرفع نسبة من الإيراد الحالي، وكل سوق مرة واحدة.
import { marketOptions, openMarket, MARKETS } from '../js/engine/expansion.js';
import { newGame } from '../js/engine/state.js';

let failures = 0;
const check = (name, ok) => { if (ok) console.log('PASS ' + name); else { failures++; console.error('FAIL ' + name); } };
const mk = (over = {}) => {
  const st = newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode: 'EXP' });
  st.month = 9; st.cash = 100000; st.mrr = 5000; st.pmf = 45;
  return Object.assign(st, over);
};

check('أربعة أسواق معلنة', MARKETS.length === 4);
const poor = mk({ cash: 1000, mrr: 500 });
const po = marketOptions(poor);
check('بلا إيراد لا سوق', po.every((m) => m.available === false));
check('السبب مكتوب', po[0].reason.includes('إيراد'));

const rich = mk({ mrr: 12000, cash: 100000 });
const ro = marketOptions(rich);
check('بإيراد وكلفة: كل الأسواق متاحة', ro.every((m) => m.available === true));
check('الرفع المتوقع نسبة من الإيراد', ro.find((m) => m.id === 'gulf').expectedLift === Math.round(12000 * 0.18));

const st = mk();
const before = st.mrr, cash0 = st.cash;
const res = openMarket(st, 'gulf');
check('فتح السوق ينجح', res.ok === true);
check('الكلفة تُخصم بالضبط', st.cash === cash0 - 12000);
check('الإيراد يزيد بالنسبة', st.mrr === Math.round(before * 1.18));
check('الزيادة معلنة في النتيجة', res.gained === st.mrr - before);
check('السوق يُسجل بشهره', st.markets.length === 1 && st.markets[0].month === 9);
check('لا فتح مرتين', openMarket(st, 'gulf').ok === false);
check('السوق المفتوح يظهر مغلقًا في القائمة', marketOptions(st).find((m) => m.id === 'gulf').available === false);

const broke = mk({ cash: 5000, mrr: 5000 });
check('سيولة ناقصة تمنع الفتح', openMarket(broke, 'europe').ok === false && broke.cash === 5000);
check('سوق غير موجود لا يمرّ', openMarket(mk(), 'mars').ok === false);

const saved = JSON.parse(JSON.stringify(st));
check('الحفظ يحمل الأسواق', saved.markets.length === 1 && marketOptions(saved).find((m) => m.id === 'gulf').used === true);
check('حفظ قديم بلا markets لا ينهار', marketOptions({ cash: 0, mrr: 0 }).length === 4);

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('expansion ok');
