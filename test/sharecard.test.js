// بطاقة المشاركة: كل سطر من المحرك، ولا سطر بلا مصدر.
import { shareCardLines } from '../js/engine/sharecard.js';
import { newGame, computeValuation } from '../js/engine/state.js';

let failures = 0;
const check = (name, ok) => { if (ok) console.log('PASS ' + name); else { failures++; console.error('FAIL ' + name); } };
const mk = (over = {}) => {
  const st = newGame({ founderName: 'أ', companyName: 'وادي الموت', backgroundId: 'dropout', seedCode: 'CRD234' });
  st.month = 9; st.cash = 60000; st.mrr = 5000; st.pmf = 45; st.reputation = 5; st.features = ['a'];
  return Object.assign(st, over);
};

const lines = shareCardLines(mk());
check('ثمانية أسطر', lines.length === 8);
check('لا سطر بلا قيمة', lines.every((l) => l.value !== undefined && l.value !== null && l.value !== ''));
check('التقييم من computeValuation', lines.find((l) => l.key === 'valuation').value === computeValuation(mk()));
check('الكود من الحالة', lines.find((l) => l.key === 'seed').value === 'CRD234');
check('اسم الشركة من الحالة', lines.find((l) => l.key === 'company').value === 'وادي الموت');
check('الجولات والأسواق أصفار مش «—»', lines.find((l) => l.key === 'rounds').value === '0 جولة' && lines.find((l) => l.key === 'markets').value === '0 سوق');

const withData = mk({ rounds: [{ id: 'r1', name: 'جولة بذرة', month: 6, pre: 1000, raise: 100, pct: 9, boardSeat: true }], markets: [{ id: 'gulf', month: 7 }] });
const l2 = shareCardLines(withData);
check('الجولات تُعدّ', l2.find((l) => l.key === 'rounds').value === '1 جولة');
check('الأسواق تُعدّ', l2.find((l) => l.key === 'markets').value === '1 سوق');

const bare = { month: 1, mrr: 0, cash: 0, pmf: 0, features: [], reputation: 0, employees: [], founder: {}, seedCode: 'X' };
check('حالة ناقصة: لا انهيار', (() => { try { return shareCardLines(bare).length === 8; } catch (e) { return false; } })());

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('sharecard ok');
