// منحنى البقاء لكل سياسة: tools/survival-curve.mjs [عدد_الألعاب] — يقيس البقاء عند 6/12/24/36/48/60.
import { playRun } from '../js/engine/headless.js';
import { BACKGROUNDS } from '../js/data/backgrounds.js';
import { DIFFICULTY } from '../js/engine/difficulty.js';
const N = Number(process.argv[2]) || 300;
if (process.env.DIFF) Object.assign(DIFFICULTY, JSON.parse(process.env.DIFF));
const marks = [6, 12, 24, 36, 48, 60];
const out = {};
for (const policy of ['prudent', 'random', 'reckless']) {
  const alive = Object.fromEntries(marks.map(m => [m, 0]));
  for (let i = 0; i < N; i++) {
    const r = playRun({ seedCode: 'S' + String(100000 + i).slice(1) + 'Q', backgroundId: BACKGROUNDS[i % 3].id, policy });
    const reached = r.ending === 'survivor' ? 61 : (r.ending === 'timeout' ? 61 : r.months);
    for (const m of marks) if (reached > m) alive[m]++;
  }
  out[policy] = marks.map(m => Math.round(100 * alive[m] / N));
}
console.log('بقاء % عند', marks.join('/'));
for (const k of Object.keys(out)) console.log(k.padEnd(9), out[k].join('/'));
