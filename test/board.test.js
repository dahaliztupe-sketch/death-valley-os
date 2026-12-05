// المجلس: من يجلس، الثقة، التصويت، الإقالة، وأثر كل اقتراح.
import { boardSeats, hasBoard, boardTrust, boardVote, applyMotion, boardReview, BOARD_RULES, MOTIONS } from '../js/engine/board.js';
import { checkEndings } from '../js/data/endings.js';
import { newGame } from '../js/engine/state.js';

let failures = 0;
const check = (name, ok) => { if (ok) console.log('PASS ' + name); else { failures++; console.error('FAIL ' + name); } };

const round = (seat = true) => ({ id: 'round-1', name: 'جولة بذرة', month: 6, pre: 131000, raise: 26000, pct: 16.6, boardSeat: seat });
const mk = (over = {}) => {
  const st = newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode: 'BOARD' });
  st.month = 9; st.cash = 60000; st.mrr = 5000; st.pmf = 45; st.reputation = 5;
  return Object.assign(st, over);
};

check('بلا جولة لا مجلس', hasBoard(mk()) === false && boardSeats(mk()).length === 1);
check('جولة بلا مقعد لا تفتح المجلس', hasBoard(mk({ rounds: [round(false)] })) === false);
const withSeat = mk({ rounds: [round(true)] });
check('جولة بمقعد تفتح المجلس', hasBoard(withSeat) && boardSeats(withSeat).length === 2);
check('اسم المستثمر من الجولة', boardSeats(withSeat)[1].name.includes('جولة بذرة'));

const trust = boardTrust(withSeat);
check('الثقة بين 0 و100', trust >= 0 && trust <= 100);
const poor = mk({ rounds: [round(true)], cash: 3000, mrr: 500, health: 20, reputation: 0 });
check('سيولة أقل وصحة أقل = ثقة أقل', boardTrust(poor) < trust);
check('ثقة الشركة القوية أعلى من الحد', trust > BOARD_RULES.fireBelow);

// التصويت
const sellVote = boardVote(withSeat, 'sell');
check('البيع يحتاج عائدًا ثلاثة أضعاف', sellVote.votes[1].yes === (131000 / 26000 >= 3));
check('البيع لا يمرّ بلا موافقة المستثمر', (131000 / 26000 >= 3) ? sellVote.passed === true : sellVote.passed === false);
check('التعادل لا يمرّ', boardVote(mk({ rounds: [round(true), { ...round(true), id: 'r2', name: 'جولة توسع' }] }), 'cut').passed === (boardVote(mk({ rounds: [round(true), { ...round(true), id: 'r2', name: 'جولة توسع' }] }), 'cut').yes > boardVote(mk({ rounds: [round(true), { ...round(true), id: 'r2', name: 'جولة توسع' }] }), 'cut').no));
const growVote = boardVote(withSeat, 'grow');
check('النمو يمر بمدرج آمن', growVote.votes[1].yes === true);
const cutVote = boardVote(poor, 'cut');
check('الخفض يمر بمدرج قصير', cutVote.votes[1].yes === true);
check('لا تصويت على اقتراح غير موجود', boardVote(withSeat, 'x') === null);
check('ثلاثة اقتراحات معلنة', MOTIONS.length === 3);

// أثر الاقتراحات
const cutState = mk({ rounds: [round(true)] });
cutState.employees = [{ id: 'e1', loyalty: 60, salary: 1200 }, { id: 'e2', loyalty: 40, salary: 900 }];
const cashBefore = cutState.cash;
applyMotion(cutState, 'cut');
check('الخفض يزيد السيولة', cutState.cash > cashBefore);
check('الخفض يجرح الولاء', cutState.employees.every((e) => e.loyalty <= 55));
const nanState = mk({ rounds: [round(true)] });
nanState.employees = [{ id: 'x', loyalty: 50 }]; // موظف بلا راتب: حفظ قديم
applyMotion(nanState, 'cut');
check('موظف بلا راتب لا يحوّل السيولة إلى NaN', Number.isFinite(nanState.cash));

const growState = mk({ rounds: [round(true)] });
const cash2 = growState.cash, pmf2 = growState.pmf;
applyMotion(growState, 'grow');
check('النمو يخرج سيولة ويرفع الملاءمة', growState.cash < cash2 && growState.pmf > pmf2);

const sellState = mk({ rounds: [round(true)] });
applyMotion(sellState, 'sell');
check('البيع يفتح نهاية الاستحواذ', checkEndings(sellState) && checkEndings(sellState).type === 'acquired');

// الاجتماع والإقالة
check('لا اجتماع في غير الربع', boardReview(mk({ rounds: [round(true)], month: 10 })) === null);
const weak = mk({ rounds: [round(true)], month: 9, cash: 1000, mrr: 0, health: 10, reputation: 0 });
const rev = boardReview(weak);
check('اجتماع الربع يُقال عند الثقة المنخفضة', rev && rev.fired === true && weak.flags.boardFired === true);
check('الإقالة تنتهي بالطريق الصحيح', checkEndings(weak).type === 'fired');
const strong = mk({ rounds: [round(true)], month: 9 });
const rev2 = boardReview(strong);
check('الثقة العالية لا تُقيل', rev2 && rev2.fired === false && !strong.flags.boardFired);

// الحفظ
const saved = JSON.parse(JSON.stringify(weak));
check('الحفظ يحمل الإقالة', saved.flags.boardFired === true && checkEndings(saved).type === 'fired');

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('board ok');
