import { JOURNEY, updateJourney, journeyPosition } from '../js/data/journey.js';
import { newGame } from '../js/engine/state.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('FAIL', m); } };
const s = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout' });
ok(journeyPosition(s).index === 0, 'يبدأ من المرحلة الأولى بلا حقل journey (حفظ قديم)');
const before = JSON.stringify({ ...s, journey: undefined });
ok(updateJourney(s).length === 0, 'لا مرحلة بلا شروط');
ok(JSON.stringify({ ...s, journey: undefined }) === before, 'التحديث لا يغيّر شيئًا غير journey');
s.decisionsLog = [1, 2, 3]; s.pmf = 40; s.features = ['x']; s.mrr = 1200;
const f = updateJourney(s);
ok(f.map(x => x.id).join() === 'idea,mvp,revenue', 'تتسلسل ثلاث مراحل معًا عند تحقق الشروط: ' + f.map(x => x.id));
ok(journeyPosition(s).current.id === 'team', 'الحالية: الفريق');
// أحادية: لا تراجع حتى لو هبطت الأرقام
s.mrr = 0; s.pmf = 0; updateJourney(s);
ok(s.journey.done.length === 3, 'ما أُنجز لا يتراجع');
// لا قفز فوق بوابة غير منجزة
const t = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout' });
t.mrr = 90000; t.employees = [1, 2, 3, 4, 5]; t.highestValuation = 9e6; t.month = 60;
updateJourney(t);
ok(t.journey.done.length === 0, 'البوابة الأولى تحجب ما بعدها');
ok(JOURNEY.length === 8, 'ثماني مراحل');
// حفظ تالف الشكل يُصلح نفسه
const u = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout' }); u.journey = { done: 'bad', at: 5 };
updateJourney(u); ok(Array.isArray(u.journey.done), 'journey تالف يُصلح');
// حفظ قديم: fit منجزة بلا team → team تُعدّ منجزة
const o = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout' }); o.journey = { done: ['idea', 'mvp', 'revenue', 'fit'], at: {} };
updateJourney(o); ok(o.journey.done.indexOf('team') >= 0, 'حفظ قديم يكمل مرحلة الفريق');
if (bad) process.exit(1); console.log('journey ok');
