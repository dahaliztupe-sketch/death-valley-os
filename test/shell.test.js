// شريط القشرة: المدرج يجب أن يقرأ من الحالة نفسها قبل الحفظ وبعده.
import { runwayText } from '../js/ui/shell.js';
import { newGame, computeRunway } from '../js/engine/state.js';

let failures = 0;
const check = (name, ok) => { if (ok) console.log('PASS ' + name); else { failures++; console.error('FAIL ' + name); } };

const st = newGame({ founderName: 'مؤسس', companyName: 'وادي الموت', backgroundId: 'dropout', seedCode: 'SHELL' });
st.cash = 60000; st.mrr = 5000; st.month = 6;
st.employees = [
  { id: 'e1', name: 'طارق', role: 'growth', salary: 1080, level: 2, loyalty: 70 },
  { id: 'e2', name: 'هشام', role: 'sales', salary: 2310, level: 3, loyalty: 70 },
];

const live = runwayText(st);
const saved = runwayText(JSON.parse(JSON.stringify(st)));
check('نفس الحالة تعطي نفس المدرج قبل الحفظ وبعده', live === saved);
check('المدرج رقم لا ∞ مع فريق يستهلك أكثر من الإيراد', live !== '∞' && /^\d+ش$/.test(live));
check('المدرج يطابق computeRunway', live === `${Math.max(0, Math.round(computeRunway(st)))}ش`);

// الحقل المحفوظ القديم لا يغلب الحساب
const stale = JSON.parse(JSON.stringify(st));
stale.runway = Infinity;
check('حقل runway القديم لا يجعل الشريط يقرأ ∞', runwayText(stale) === live);

// نفس الحالة بلا فريق: ∞ مشروعة لأن الإيراد يغطي الحرق
const solo = newGame({ founderName: 'مؤسس', companyName: 'وادي الموت', backgroundId: 'dropout', seedCode: 'SHELL' });
solo.cash = 60000; solo.mrr = 5000; solo.employees = [];
check('بلا فريق ودخل يغطي المصروف: ∞', runwayText(solo) === '∞');

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('shell ok');
