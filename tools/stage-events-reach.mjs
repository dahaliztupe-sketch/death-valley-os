// كم من الأشواط ترى كل أزمة مرحلة (وتُحسم) خلال 60 شهرًا، لسياسة prudent
import { playRun } from '../js/engine/headless.js';
import { STAGE_EVENTS } from '../js/data/stageevents.js';
const N = +process.argv[2] || 300; const c = {}; let any = 0;
for (let i = 0; i < N; i++) {
  const r = playRun({ seedCode: 'SV' + i, policy: 'prudent' });
  let n = 0; for (const e of STAGE_EVENTS) if (r.state.flags['done:' + e.id]) { c[e.id] = (c[e.id] || 0) + 1; n++; }
  if (n) any++;
}
console.log(STAGE_EVENTS.map(e => e.id + ' ' + Math.round(100 * (c[e.id] || 0) / N) + '%').join('\n'));
console.log('runs seeing at least one:', Math.round(100 * any / N) + '%');
