// التمويل: الحصة حساب، والقيود بوابات، والحفظ يحمل جدول الحصص.
import { offerFor, acceptOffer, capTableOf, fundingEligibility, ROUND_RULES } from '../js/engine/funding.js';
import { computeValuation } from '../js/engine/state.js';

let failures = 0;
const check = (name, ok) => { if (ok) console.log('PASS ' + name); else { failures++; console.error('FAIL ' + name); } };

const base = () => ({ month: 9, mrr: 5000, pmf: 45, cash: 60000, features: ['a'], reputation: 5, booksCollected: [] });

const st = base();
const offer = offerFor(st);
check('عرض موجود عند تجاوز البوابات', !!offer);
check('التقييم قبل الجولة = computeValuation', offer.pre === computeValuation(st));
check('الحصة = raise ÷ (pre + raise)', Math.abs(offer.pct - (offer.raise / (offer.pre + offer.raise)) * 100) < 0.06);
check('تقييم بعد الجولة = pre + raise', offer.post === offer.pre + offer.raise);

const cashBefore = st.cash;
acceptOffer(st, offer);
check('السيولة زادت بالمبلغ بالضبط', st.cash === cashBefore + offer.raise);
check('الجولة سُجلت بشهرها', st.rounds.length === 1 && st.rounds[0].month === 9);

const cap = capTableOf(st);
check('جدول الحصص يبدأ بالمؤسس', cap[0].kind === 'founder');
check('مجموع الحصص 100', Math.abs(cap.reduce((s, r) => s + r.pct, 0) - 100) < 0.2);
check('حصة المؤسس = 100 − حصة المستثمر', Math.abs(cap[0].pct - (100 - offer.pct)) < 0.2);

// الحفظ والتحميل
const loaded = JSON.parse(JSON.stringify(st));
check('الحفظ يحمل جدول الحصص', JSON.stringify(capTableOf(loaded)) === JSON.stringify(cap));
check('الحفظ يحمل الجولات', loaded.rounds.length === 1 && loaded.rounds[0].raise === offer.raise);

// التبريد
const soon = JSON.parse(JSON.stringify(st)); soon.month = 10;
check('لا جولة قبل انقضاء التبريد', offerFor(soon) === null);
const later = JSON.parse(JSON.stringify(st)); later.month = 12;
check('جولة ثانية بعد التبريد', !!offerFor(later));
later.rounds.push(acceptOffer(later, offerFor(later)));
check('لا ثالثة بعد الحد الأقصى', offerFor(later) === null && later.rounds.length === ROUND_RULES.maxRounds);

// البوابات
check('لا عرض قبل الشهر السادس', offerFor({ ...base(), month: 5 }) === null);
check('لا عرض بإيراد أقل من الحد', offerFor({ ...base(), mrr: 1000 }) === null);
check('لا عرض بملاءمة أقل من الحد', offerFor({ ...base(), pmf: 20 }) === null);
check('سبب الغياب مقروء', fundingEligibility({ ...base(), mrr: 0 }).reason.length > 0);

// حفظ قديم بلا rounds لا ينهار
const oldSave = base();
check('حفظ قديم بلا rounds: لا عرض ولا انهيار', offerFor(oldSave) !== null && capTableOf(oldSave).length === 1);

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('funding ok');
