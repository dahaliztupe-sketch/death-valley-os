// لوحة المتصدرين: ترتيب، تنظيف الاسم، سقف الصفوف، وفرق «فشل جلب» عن «لوحة فاضية».
import { leaderboardRows, leaderboardState, endingTitle, submitKey, LEADER_LIMIT } from '../js/engine/leaderboard.js';

let failures = 0;
const check = (n, ok, d = '') => { if (ok) console.log('PASS ' + n); else { failures++; console.error('FAIL ' + n + ' ' + d); } };

check('null = خطأ لا فاضي', leaderboardState(null) === 'error');
check('غير مصفوفة = خطأ', leaderboardState({}) === 'error');
check('مصفوفة فاضية = فاضي', leaderboardState([]) === 'empty');
check('فيها صفوف = جاهزة', leaderboardState([{ name: 'أ', valuation: 1 }]) === 'ready');

const rows = leaderboardRows([
  { name: 'سعد', months: 20, valuation: 500000, ending: 'survivor' },
  { name: 'أحمد', months: 60, valuation: 500000, ending: 'ipo' },
  { name: 'نورة', months: 30, valuation: 2000000, ending: 'acquired' },
]);
check('الأعلى تقييمًا أولًا', rows[0].alias === 'نورة' && rows[0].rank === 1);
check('التعادل يحسمه الشهر', rows[1].alias === 'أحمد' && rows[2].alias === 'سعد');
check('النهاية تترجم لعنوان', rows[0].ending === 'الاستحواذ' && rows[1].ending === 'الاكتتاب العام');
check('نهاية مجهولة لا تكسر الصف', endingTitle('xyz') === 'نهاية غير معروفة');
check('اسم فاضي = مجهول', leaderboardRows([{ valuation: 1 }])[0].alias === 'مجهول');
check('الاسم مقصوص عند 20', leaderboardRows([{ name: 'ا'.repeat(40), valuation: 1 }])[0].alias.length === 20);
check('رموز التحكم تُنظف', leaderboardRows([{ name: 'أ\u202eب', valuation: 1 }])[0].alias === 'أب');
check('سقف الصفوف', leaderboardRows(Array.from({ length: 50 }, (_, i) => ({ name: 'x' + i, valuation: i })), 5).length === 5);
check('السقف لا يتجاوز الحد الثابت', leaderboardRows(Array.from({ length: 60 }, (_, i) => ({ name: 'x' + i, valuation: i })), 99).length === LEADER_LIMIT);
check('الشهور مقصوصة عند 60', leaderboardRows([{ months: 99, valuation: 1 }])[0].months === 60);
check('التقييم السالب يصير صفرًا', leaderboardRows([{ valuation: -5 }])[0].valuation === 0);
check('مفتاح الإرسال ثابت لنفس الجولة', submitKey({ seedCode: 'AB12', month: 12 }, 'survivor') === submitKey({ seedCode: 'AB12', month: 12 }, 'survivor'));
check('مفتاح الإرسال يتغير بنهاية مختلفة', submitKey({ seedCode: 'AB12', month: 12 }, 'survivor') !== submitKey({ seedCode: 'AB12', month: 12 }, 'ipo'));

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('leaderboard ok');
