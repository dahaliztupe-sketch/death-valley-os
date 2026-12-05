import { FUNDING_EVENTS, capTable, offerFor, investorMeeting, founderStakeValue } from '../js/data/funding.js';
import { CHAOS_EVENTS, resolveCrisisChoice } from '../js/data/events.js';
import { createRng } from '../js/lib/rng.js';
import { newGame, rngFor } from '../js/engine/state.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('FAIL', m); } };
const mk = () => { const s = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout', seedCode: 'F1' }); s.month = 10; s.pmf = 50; s.mrr = 3000; return s; };
const ev = FUNDING_EVENTS[0];
ok(CHAOS_EVENTS.some(e => e.id === 'seed-offer'), 'الحدث مسجل في CHAOS_EVENTS');
let s = mk();
ok(ev.when(s), 'مؤهل عند ملاءمة 40+ وإيراد 2000+');
s.mrr = 500; ok(!ev.when(s), 'غير مؤهل بإيراد ضعيف'); s.mrr = 3000;
s.pmf = 20; ok(!ev.when(s), 'غير مؤهل بملاءمة ضعيفة'); s.pmf = 50;
s.flags.fundingCooldown = 8; ok(!ev.when(s), 'فترة تبريد 6 أشهر بعد الرفض'); s.flags.fundingCooldown = 3; ok(ev.when(s), 'تبريد منتهٍ');
// قبول
s = mk(); const cash0 = s.cash; const o = offerFor(s, 15);
ok(o.cash > 0 && o.post === o.pre + o.cash && Math.abs(o.cash / o.post - 0.15) < 0.01, 'حساب الجولة: المستثمر ~15% من ما بعد التمويل');
let r = resolveCrisisChoice(s, rngFor(s), 'seed-offer', 0);
ok(r && r.deltas.cash === o.cash, 'القبول يضيف المبلغ المعروض');
ok(capTable(s).founder === 85 && capTable(s).investors === 15, 'جدول الحصص 85/15');
ok(!ev.when(s), 'لا عرض ثانٍ بعد جولة');
// رفض
s = mk(); r = resolveCrisisChoice(s, rngFor(s), 'seed-offer', 2);
ok(capTable(s).founder === 100 && s.flags.fundingCooldown === s.month, 'الرفض لا يغيّر الحصص ويبدأ التبريد');
// تفاوض: مئة محاولة، النتيجتان ممكنتان والحصة 100 أو 90 فقط
let got = { win: 0, lose: 0 };
for (let i = 0; i < 100; i++) { const t = mk(); const rg = createRng(1000 + i * 7919); resolveCrisisChoice(t, rg, 'seed-offer', 1); const f = capTable(t).founder; ok(f === 90 || f === 100, 'تفاوض: حصة غير متوقعة ' + f); if (f === 90) got.win++; else got.lose++; }
ok(got.win > 20 && got.lose > 20, 'التفاوض خطر حقيقي: ' + JSON.stringify(got));
// حفظ قديم بلا equity
ok(capTable(mk()).founder === 100, 'بلا equity = 100%');
// اجتماع المستثمر
s = mk(); ok(investorMeeting(s) === null, 'لا اجتماع بلا جولة');
resolveCrisisChoice(s, rngFor(s), 'seed-offer', 0);
ok(investorMeeting(s) === null, 'لا اجتماع قبل ستة أشهر');
s.month += 6; s.mrr = 3000 * 1.3; let m = investorMeeting(s);
ok(m && m.deltas.mental > 0, 'نمو 30% يرضيه');
ok(investorMeeting(s) === null, 'الاجتماع التالي بعد ستة أشهر أخرى');
s.month += 6; s.mrr = s.mrr * 1.05; m = investorMeeting(s);
ok(m && m.deltas.mental < 0 && m.deltas.reputation < 0, 'نمو 5% يخيّبه');
ok(founderStakeValue(s, 1000000) === 850000, 'حصة المؤسس 85% من مليون');
if (bad) process.exit(1); console.log('funding ok', JSON.stringify(got));
