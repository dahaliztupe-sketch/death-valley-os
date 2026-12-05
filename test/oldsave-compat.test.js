// حفظ من النسخة الحالية على main (بلا logo/journey/equity/session) يجب أن يعمل في فروع V2.
import { newGame, rngFor, syncRng } from '../js/engine/state.js';
import { endMonth } from '../js/engine/sim.js';
import { migrateState, isPlayableState } from '../js/engine/migrations.js';
import { logoSvg } from '../js/data/logo.js';
import { capTable } from '../js/data/funding.js';
import { journeyPosition } from '../js/data/journey.js';
import { beginSession } from '../js/engine/session.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('FAIL', m); } };
const s0 = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'corporate', seedCode: 'OLD1' });
delete s0.founder.logo; delete s0.journey; delete s0.equity; delete s0.session;
const saved = JSON.parse(JSON.stringify(s0));
const s = migrateState(saved);
ok(s && isPlayableState(s), 'الحفظ القديم صالح للعب');
ok(logoSvg(s.founder.logo, 40).indexOf('<svg') === 0, 'شعار افتراضي لحفظ بلا شعار');
ok(capTable(s).founder === 100 && journeyPosition(s).index === 0, 'حصص ورحلة افتراضية');
ok(beginSession(s, 1).n === 1, 'جلسة جديدة');
const rng = rngFor(s);
let threw = null;
try { for (let i = 0; i < 40 && !s.gameOver; i++) { const r = endMonth(s, rng); if (r.crisis && r.crisis.pending) delete s.pendingCrisis; } } catch (e) { threw = e; }
ok(!threw, 'أربعون شهرًا بلا استثناء: ' + (threw && threw.message));
ok(s.journey && Array.isArray(s.journey.done), 'journey يُنشأ تلقائيًا');
syncRng(s, rng);
if (bad) process.exit(1); console.log('old-save compat ok');
