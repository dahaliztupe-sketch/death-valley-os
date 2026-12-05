// أثر كل قرار مرحلة منفردًا: يُستخدم كلما كانت المرحلة تطابقه، كل 3 أشهر، فوق سياسة prudent. يكشف القرار الضار أو المهيمن.
import { playRun, POLICIES } from '../js/engine/headless.js';
import { updateJourney, journeyPosition } from '../js/data/journey.js';
import { STAGE_DECISIONS } from '../js/data/stagedecisions.js';
const N = +process.argv[2] || 80;
const surv = (e) => e === 'survivor' || e === 'acquired';
const base = []; for (let i = 0; i < N; i++) base.push(surv(playRun({ seedCode: 'SE' + i, policy: 'prudent' }).ending));
const pb = Math.round(100 * base.filter(Boolean).length / N);
console.log('baseline prudent', pb + '%');
const ctl = { label: 'xx', id: 'control(no-op)' };
for (const [stage, list] of Object.entries(STAGE_DECISIONS)) for (const d of [ctl, ...list]) {
  let ok = 0;
  for (let i = 0; i < N; i++) {
    const pol = (s, rng) => { updateJourney(s); const p = journeyPosition(s); return (p.current && p.current.id === stage && s.month % 3 === 0) ? d.label : POLICIES.prudent(s, rng); };
    if (surv(playRun({ seedCode: 'SE' + i, policy: pol }).ending)) ok++;
  }
  const v = Math.round(100 * ok / N);
  console.log(stage.padEnd(8), d.id.padEnd(16), v + '%', (v - pb >= 0 ? '+' : '') + (v - pb));
}
