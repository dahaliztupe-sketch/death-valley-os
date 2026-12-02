// B4: campaign tests. Run 1 sets character states, run 2 must show the matching callbacks (legacy carries over).
import { playRun } from '../js/engine/headless.js';
import { activateLegacy, commitRun, resetLegacy, activeLegacy, LEGACY_KEY } from '../js/engine/legacy.js';
const mem = {}; const st = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
globalThis.localStorage = st;
let ok = true; const fail = (m) => { ok = false; console.log('FAIL', m); };
const tick = (s) => { if (s.month >= 3) { s.health = Math.max(s.health, 70); s.mental = Math.max(s.mental, 60); s.morale = Math.max(s.morale, 60); s.cash = Math.max(s.cash, 200000); s.reputation = Math.max(s.reputation, 30); s.cash = Math.min(s.cash, 800000 - s.mrr * 2); } };
// Run 1: choose by plan, record the narratives seen.
function play(seed, plan, seen, months = 40) {
  const r = playRun({ seedCode: seed, policy: 'prudent', maxMonths: months, tick, skillMode: 'start',
    crisisPick: (id, n, c) => { if (id.startsWith('camp-')) { seen[id] = c.narrative; return plan[id] ?? 0; } return null; } });
  return r;
}
function play2(seed, seen, order) {
  return playRun({ seedCode: seed, policy: 'prudent', maxMonths: 40, tick, skillMode: 'start',
    crisisPick: (id, n, c) => { if (id.startsWith('camp-')) { seen[id] = c.narrative; order.push(id); return 0; } return null; } });
}
const plan1 = { 'camp-salma-1': 1, 'camp-amin-1': 2, 'camp-tariq-1': 1, 'camp-rania-1': 0, 'camp-salma-2': 1, 'camp-tariq-2': 1, 'camp-rania-2': 1, 'camp-amin-2': 2 }; // salma used, amin betrayed, tariq used, rania trusted
let good = 0, tries = 0, withAll = 0;
for (let i = 0; i < 150; i++) {
  resetLegacy(st); activateLegacy(st);
  const seen1 = {}; const r1 = play('CAMP' + i, plan1, seen1, 40);
  const camp1 = r1.state.flags.camp;
  if (!(camp1.salma === 'used' && camp1.amin === 'betrayed' && camp1.tariq === 'used' && camp1.rania === 'trusted')) continue;
  withAll++;
  commitRun(r1.state, r1.ending, st); activateLegacy(st);
  const l = activeLegacy();
  if (l.chars.salma !== 'used' || l.chars.amin !== 'betrayed' || l.runs !== 1) { fail('commit ' + JSON.stringify(l)); continue; }
  const seen2 = {}; const order2 = [];
  play2('CAMP' + (i + 500), seen2, order2); tries++;
  const n = seen2['camp-salma-2'], a = seen2['camp-amin-2'];
  // قاعدة اللعبة: قرار التشغيل الحالي يسبق ذاكرة التشغيلات السابقة. أحداث التصادم
  // (collide) وأحداث الفصل 1 تعيد كتابة حالة الشخصية داخل الجولة، فلو سبقت بطاقة
  // العودة في نفس الجولة يصبح نص «الحالة الجديدة» هو الصحيح، لا نص الذاكرة.
  const salmaPreempted = order2.indexOf('camp-salma-2') > -1 && order2.slice(0, order2.indexOf('camp-salma-2')).some(id => id === 'camp-collide-1' || id === 'camp-salma-1');
  const aminPreempted = order2.indexOf('camp-amin-2') > -1 && order2.slice(0, order2.indexOf('camp-amin-2')).some(id => id === 'camp-collide-2' || id === 'camp-amin-1');
  const salmaOk = salmaPreempted || (n && n.includes('أخذ الفضل'));
  const aminOk = aminPreempted || (a && a.includes('بلا موعد'));
  if (n && a && salmaOk && aminOk && !salmaPreempted && !aminPreempted) good++;
  else {
    if (n && !salmaOk) fail('salma callback text wrong: ' + n);
    if (a && !aminOk) fail('amin callback text wrong: ' + a);
  }
}
console.log('runs completing all ch1 states:', withAll, '| run2 with both callbacks matching legacy:', good, '/', tries);
if (withAll < 3) fail('too few runs reached all four chapter-1 events');
if (good < 1) fail('no run showed carried-over callbacks');
console.log(ok ? 'campaign OK' : 'campaign FAILED'); process.exit(ok ? 0 : 1);
