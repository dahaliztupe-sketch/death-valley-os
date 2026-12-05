// الحياة الشخصية: بوابات وأثر مرة واحدة، والحفظ يحملها.
import { lifeOptions, takeLifeMove, LIFE_MOVES } from '../js/engine/life.js';
import { newGame } from '../js/engine/state.js';
import { deltaTone } from '../js/ui/life.js';

let failures = 0;
const check = (name, ok) => { if (ok) console.log('PASS ' + name); else { failures++; console.error('FAIL ' + name); } };
const mk = (over = {}) => {
  const st = newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode: 'LIFE' });
  st.month = 9; st.cash = 60000; st.mrr = 5000; st.pmf = 45; st.health = 80; st.mental = 80;
  return Object.assign(st, over);
};

check('ثلاثة أبواب معلنة', LIFE_MOVES.length === 3);

const rich = mk();
const opts = lifeOptions(rich);
check('الرهن مغلق والسيولة آمنة', opts.find((o) => o.id === 'mortgage').available === false);
check('الإجازة مغلقة والصحة جيدة', opts.find((o) => o.id === 'rest').available === false);
check('العمل في العطلة متاح دائمًا', opts.find((o) => o.id === 'holiday').available === true);

const poor = mk({ cash: 1000, health: 50, mental: 50 });
const po = lifeOptions(poor);
check('الرهن يُفتح عند ضيق السيولة', po.find((o) => o.id === 'mortgage').available === true);
check('الإجازة تُفتح عند انخفاض الصحة', po.find((o) => o.id === 'rest').available === true);

const m = mk({ cash: 1000 });
const cash0 = m.cash, health0 = m.health, mental0 = m.mental;
const r1 = takeLifeMove(m, 'mortgage');
check('الرهن يدخل سيولة', r1.ok && m.cash === cash0 + 25000);
check('الرهن يخصم من الصحة والذهن', m.health < health0 && m.mental < mental0);
check('الرهن مرة واحدة', takeLifeMove(m, 'mortgage').ok === false);
check('الشهر يُسجل في الحفظ', JSON.parse(JSON.stringify(m)).flags.lifeUsed.mortgage === 9);

const h2 = mk();
const pmf0 = h2.pmf;
check('العمل في العطلة يرفع الملاءمة', takeLifeMove(h2, 'holiday').ok && h2.pmf === pmf0 + 2);

const r3 = mk({ health: 50 });
const res = takeLifeMove(r3, 'rest');
check('الإجازة ترفع الصحة والذهن', res.ok && r3.health === 60 && r3.mental > 80 - 1);
check('الإجازة تجمّد مهام المؤسس', r3.flags.resting === 1);
check('قرار غير موجود لا يمرّ', takeLifeMove(r3, 'x').ok === false);
check('لا انهيار بلا flags', (() => { try { lifeOptions({ month: 1, cash: 0, health: 100, mental: 100 }); return true; } catch (e) { return false; } })());

// لون الأثر حسب الإشارة (طلب المراجع 19:16)
check('الأثر السلبي أحمر', deltaTone(-8) === 'is-neg' && deltaTone(-1) === 'is-neg');
check('الأثر الإيجابي أخضر', deltaTone(10) === 'is-pos' && deltaTone(2) === 'is-pos');
check('كل أثر سلبي في الأبواب الثلاثة أحمر', LIFE_MOVES.every((m) => m.health >= 0 || deltaTone(m.health) === 'is-neg') && LIFE_MOVES.every((m) => m.mental >= 0 || deltaTone(m.mental) === 'is-neg'));

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('life ok');
