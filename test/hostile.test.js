// الاستحواذ العدائي: الضغط من أرقام المحرك، الدفاع بكلفة، البيع المفروض، واللاعب الحقيقي اختياري.
import { hostileState, hostileMoves, defendHostile, effectivePressure, hostileReview, insertCompany, rivalsByKind, HOSTILE_RULES } from '../js/engine/hostile.js';
import { checkEndings } from '../js/data/endings.js';
import { newGame } from '../js/engine/state.js';

let failures = 0;
const check = (name, ok) => { if (ok) console.log('PASS ' + name); else { failures++; console.error('FAIL ' + name); } };
const mk = (over = {}) => {
  const st = newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode: 'HOST1' });
  st.month = 12; st.cash = 20000; st.mrr = 4000; st.pmf = 40; st.reputation = 8;
  return Object.assign(st, over);
};

const weak = hostileState(mk({ cash: 3000, mrr: 200, pmf: 12, reputation: 1 }));
const strong = hostileState(mk({ cash: 90000, mrr: 20000, pmf: 70, reputation: 30 }));
check('الضغط بين 0 و100', weak.pressure >= 0 && weak.pressure <= 100 && strong.pressure >= 0);
check('الشركة الضعيفة تحت ضغط أعلى', weak.pressure > strong.pressure);
check('الشركة القوية بلا تهديد', strong.threat === false);
check('الضعيفة تهديد معلن', weak.threat === true);
check('المنافس الأخطر من قوة السوق', weak.rival.power > 0 && weak.rival.name.length > 0);
check('قبل الشهر الثامن لا ضغط', hostileState(mk({ month: 3, cash: 1000, mrr: 100, pmf: 5 })).pressure === 0);

// الدفاع
const st = mk({ cash: 20000 });
const before = effectivePressure(st);
const fight = hostileMoves(st).find((m) => m.id === 'fight');
const r = defendHostile(st, 'fight');
check('الدفاع يخصم الكلفة', r.ok && st.cash === 20000 - fight.cost);
check('الدفاع يخفض الضغط', r.after < r.before);
check('الضغط المخزَّن يُحترم', effectivePressure(st) >= r.after);
check('الدفاع ممنوع بلا سيولة', defendHostile(mk({ cash: 10 }), 'fight').ok === false);

const noBoard = mk({ rounds: [] });
check('الاستنجاد بالمجلس يحتاج مقعدًا', hostileMoves(noBoard).find((m) => m.id === 'ally').available === false);
const withBoard = mk({ rounds: [{ id: 'r1', name: 'جولة بذرة', month: 6, pre: 1, raise: 1, pct: 16, boardSeat: true }] });
check('بمقعد: الاستنجاد متاح', hostileMoves(withBoard).find((m) => m.id === 'ally').available === true);

// البيع المفروض
const doomed = mk({ cash: 0, mrr: 100, pmf: 5, reputation: 0 });
doomed.flags.hostilePressure = HOSTILE_RULES.forceAt;
const rev = hostileReview(doomed);
check('الضغط الأقصى يفرض البيع', rev && rev.forced === true && doomed.flags.acceptedBuyout === true);
check('البيع المفروض ينتهي باستحواذ', checkEndings(doomed).type === 'acquired');
check('البيع المفروض يسجل من اشترى', doomed.flags.hostileSold && doomed.flags.hostileSold.rival.length > 0);
const safe = mk();
safe.flags.hostilePressure = 20;
check('ضغط منخفض لا يفرض شيئًا', hostileReview(safe) === null);

// الأشباح افتراضيًا واللاعب الحقيقي اختياري
const fresh = mk();
const kinds0 = rivalsByKind(fresh);
check('السوق يبدأ أشباحًا بلا لاعبين حقيقيين', kinds0.real === 0 && kinds0.ghosts > 0);
const ins = insertCompany(fresh, { name: 'شركة لاعب', share: 0.1, quality: 7 });
check('إدراج شركة لاعب ينجح', ins.ok === true && ins.rival.name === 'شركة لاعب');
check('المدرَجة تُعدّ لاعبًا حقيقيًا', rivalsByKind(fresh).real === 1);
check('الإدراج بلا بطاقة مرفوض', insertCompany(fresh, {}).ok === false);

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('hostile ok');
