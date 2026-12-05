// قياس طور 5: (1) تنوع القائمة عبر الأشهر والمراحل، (2) أثر سياسة تلتقط قرارات المرحلة على البقاء مقارنة بالأساس.
import { playRun, POLICIES } from '../js/engine/headless.js';
import { updateJourney, journeyPosition } from '../js/data/journey.js';
import { stageMenu, STAGE_DECISIONS } from '../js/data/stagedecisions.js';
const N = +process.argv[2] || 200;
const surv = (e) => e === 'survivor' || e === 'acquired';
const shown = {}; let menus = 0, repeatsNext = 0;
function stagePolicy(base) {
  let prev = null;
  return (s, rng) => {
    updateJourney(s);
    const pos = journeyPosition(s);
    const m = pos.current ? stageMenu(s, pos.current.id, 2) : [];
    const ids = m.map(d => d.id);
    for (const id of ids) shown[id] = (shown[id] || 0) + 1;
    if (prev) menus++, ids.some(i => prev.includes(i)) && repeatsNext++;
    prev = ids;
    // يلتقط قرار المرحلة في أشهر الفرد فقط (محاكاة لاعب يبدّل بين قرارات المرحلة وقراراته المعتادة)
    return (s.month % 2 === 0 && m[0]) ? m[0].label : base(s, rng);
  };
}
const res = {};
for (const pol of ['prudent', 'random']) {
  const a = [], b = [];
  for (let i = 0; i < N; i++) {
    const seed = 'SB' + i;
    a.push(surv(playRun({ seedCode: seed, policy: pol }).ending));
    b.push(surv(playRun({ seedCode: seed, policy: stagePolicy(POLICIES[pol]) }).ending));
  }
  const pa = Math.round(100 * a.filter(Boolean).length / N), pb = Math.round(100 * b.filter(Boolean).length / N);
  console.log(pol, 'baseline survival', pa + '%', '| with stage decisions every 2nd month', pb + '%');
}
const total = Object.values(STAGE_DECISIONS).reduce((n, l) => n + l.length, 0);
console.log('stage options', total, 'shown at least once', Object.keys(shown).length, '| menu repeats from previous month', Math.round(100 * repeatsNext / Math.max(1, menus)) + '%');
const never = Object.values(STAGE_DECISIONS).flat().filter(d => !shown[d.id]).map(d => d.id);
console.log('never shown:', never.join(',') || 'none');
