// الخروج: عرض بيع من السوق، بوابة اكتتاب بأسباب مكتوبة، وصفقة مسجلة تنتهي بنهاية صحيحة.
import { acquisitionOffer, ipoGate, takeAcquisition, fileIpo, exitBoard, EXIT_RULES } from '../js/engine/exit.js';
import { checkEndings } from '../js/data/endings.js';
import { newGame, computeValuation } from '../js/engine/state.js';

let failures = 0;
const check = (n, ok, d = '') => { if (ok) console.log('PASS ' + n); else { failures++; console.error('FAIL ' + n + ' ' + d); } };
const mk = (o = {}) => Object.assign(newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode: 'EXIT1' }), { month: 30, cash: 60000, mrr: 40000, pmf: 60, reputation: 25 }, o);

const young = mk({ month: 6 });
check('قبل الشهر 18 لا عرض بيع', acquisitionOffer(young).available === false);
check('سبب المنع مكتوب', /18/.test(acquisitionOffer(young).reason));
check('إيراد صغير لا يبيع', acquisitionOffer(mk({ mrr: 500 })).available === false);

const st = mk();
const offer = acquisitionOffer(st);
check('العرض متاح لشركة ناضجة', offer.available === true && offer.price > 0);
check('المشتري من السوق', typeof offer.buyer === 'string' && offer.buyer.length > 1);
check('السعر من التقييم نفسه', offer.price <= computeValuation(st));
check('حصة المؤسس محسوبة', offer.payout > 0 && offer.payout <= offer.price);
check('بلا جولات المؤسس يأخذ السعر كاملًا', offer.stakePct === 100 && offer.payout === offer.price);
const funded = mk({ equity: { rounds: [{ name: 'بذرة', pct: 20, cash: 100000, month: 8, post: 500000 }] } });
check('بجولة: المؤسس يأخذ حصته فقط', acquisitionOffer(funded).payout < acquisitionOffer(funded).price);
const pressured = mk({ cash: 0, mrr: 4000, pmf: 20, reputation: 2 });
const pressuredOffer = acquisitionOffer(pressured);
check('الضغط يخصم من السعر', pressuredOffer.available === true && pressuredOffer.discountPct >= 0 && pressuredOffer.price <= computeValuation(pressured));

const gate = ipoGate(mk());
check('الاكتتاب متاح عند الشروط', gate.ready === true && gate.price > offer.price);
check('الاكتتاب يقيّم أعلى من البيع', gate.price > computeValuation(mk()));
const badGate = ipoGate(mk({ mrr: 5000 }));
check('الاكتتاب مرفوض بلا إيراد كافٍ', badGate.ready === false && badGate.reasons.length > 0);
check('سبب الرفض مكتوب بالرقم', badGate.reasons.some((r) => r.includes(String(EXIT_RULES.ipoMinMrr))));

const buy = takeAcquisition(mk());
check('البيع يسجل الصفقة', buy.ok === true && buy.offer.price > 0);
const sold = mk();
takeAcquisition(sold);
check('الصفقة تنتهي باستحواذ', checkEndings(sold).type === 'acquired');
check('الصفقة تسجل المشتري والسعر', sold.flags.exitRecord.buyer === buy.offer.buyer);

const ipo = mk();
check('الاكتتاب يفتح الملف', fileIpo(ipo).ok === true);
check('الاكتتاب ينتهي بالاكتتاب العام', checkEndings(ipo).type === 'ipo');
check('الاكتتاب يرفع السمعة', ipo.reputation > 25);
check('اكتتاب مرفوض لا يفتح ملفًا', fileIpo(mk({ mrr: 100 })).ok === false);

const board = exitBoard(mk());
check('لوحة الخروج فيها الثلاثة', board.offer.available === true && board.ipo.ready === true && board.independent.available === true);

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('exit ok');
