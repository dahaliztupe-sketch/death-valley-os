// نص شاشة النهاية: لا undefined ولا null في أي نهاية، ولكل نهاية نصيحة محفوظة.
import { buildPostmortem, ENDING_TEXT } from '../js/data/endings.js';
import { newGame } from '../js/engine/state.js';

let failures = 0;
const check = (n, ok, d = '') => { if (ok) console.log('PASS ' + n); else { failures++; console.error('FAIL ' + n + ' ' + d); } };
// "null" مقبول كقيمة حقل اختياري (مثل fatalMistake)؛ الممنوع ظهوره أو undefined داخل نص
const bad = (v) => /undefined|NaN/.test(String(v));
const textOf = (o) => JSON.stringify(o).replace(/"[a-zA-Z]+":null,?/g, '');

const mk = () => {
  const st = newGame({ founderName: 'مؤسس', companyName: 'شركة', backgroundId: 'dropout', seedCode: 'PMT1' });
  st.month = 30; st.highestValuation = 500000; st.mrr = 9000; st.pmf = 40; st.reputation = 12; st.cash = 30000;
  st.decisionsLog = [{ month: 5, text: 'أطلقنا النسخة الأولى', intent: 'launch', deltas: { cash: -3000, pmf: 6 } }];
  return st;
};

const keys = Object.keys(ENDING_TEXT);
check('كل النهايات لها نص', keys.length >= 10 && keys.every((k) => ENDING_TEXT[k] && ENDING_TEXT[k].title));
for (const k of keys) {
  const st = mk();
  const report = buildPostmortem(st, { type: k, ...ENDING_TEXT[k] }, 500000);
  check(`النهاية ${k}: نصيحة موجودة`, typeof report.advice === 'string' && report.advice.length > 20 && !bad(report.advice), String(report.advice).slice(0, 30));
  const json = textOf(report);
  check(`النهاية ${k}: لا undefined في التقرير`, !/undefined|NaN/.test(json) && !/"null"/.test(json));
  check(`النهاية ${k}: عنوان ونص`, !bad(report.endingTitle) && typeof report.narrative === 'string' && report.narrative.length > 40);
}

// حماية إضافية: مفتاح نهاية غير معروف لا ينتج نصًا مكسورًا
const odd = buildPostmortem(mk(), { type: 'nope' }, 1000);
check('نهاية غير معروفة: لا undefined', typeof odd.advice === 'string' && !bad(odd.advice) && !bad(textOf(odd)));

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('postmortem-text ok');
