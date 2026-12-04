import { makeGuard, FrozenError, EXIT_FROZEN, EXIT_BUDGET } from './lib/guard.mjs';
let failures = 0;
const check = (n, c, d = '') => { if (c) console.log('PASS ' + n); else { console.error('FAIL ' + n + ' ' + d); failures++; } };
const throws = (fn) => { try { fn(); return null; } catch (e) { return e; } };

let g = makeGuard({ maxConsecutive: 3 });
check('مهلتان لا تعلنان التجمد', throws(() => { g.timeout(); g.timeout(); }) === null);
check('النجاح يصفّر العداد', (g.ok(), g.consecutive === 0));
check('ثلاث مهلات متتالية تعلن التجمد برمز 75', (() => { const e = throws(() => { g.timeout(); g.timeout(); g.timeout(); }); return e instanceof FrozenError && e.kind === 'frozen' && e.exitCode === EXIT_FROZEN; })());
let t = 0;
g = makeGuard({ budgetMs: 1000, now: () => t });
check('داخل الميزانية: لا استثناء', throws(() => g.checkBudget()) === null);
t = 1001;
check('خارج الميزانية: استثناء برمز 76', (() => { const e = throws(() => g.checkBudget()); return e instanceof FrozenError && e.kind === 'budget' && e.exitCode === EXIT_BUDGET; })());
// سلوك أسوأ حالة: 56 تكرارًا × تقييمان × مهلة 20ث لا يتجاوز 3 مهلات بفضل الحارس
g = makeGuard({ maxConsecutive: 3 });
let calls = 0; const e = throws(() => { for (let i = 0; i < 1000; i++) { calls++; g.timeout('x'); } });
check('الحلقة المجمّدة تتوقف بعد 3 محاولات لا مئات', e instanceof FrozenError && calls === 3, 'calls=' + calls);
if (failures) { console.error(failures + ' FAILURES'); process.exit(1); } else console.log('ALL PASS');
