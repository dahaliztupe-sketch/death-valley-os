// يقيس متى تبلغ كل سياسة كل مرحلة في الرحلة: tools/journey-reach.mjs [N]
import { playRun } from '../js/engine/headless.js';
import { BACKGROUNDS } from '../js/data/backgrounds.js';
import { JOURNEY } from '../js/data/journey.js';
const N = Number(process.argv[2]) || 200;
const med = a => a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : null;
for (const policy of ['prudent', 'random']) {
  const at = {}; JOURNEY.forEach(s => at[s.id] = []);
  for (let i = 0; i < N; i++) {
    const r = playRun({ seedCode: 'J' + String(100000 + i).slice(1) + 'Q', backgroundId: BACKGROUNDS[i % 3].id, policy });
    const j = r.state.journey || { at: {} };
    JOURNEY.forEach(s => { if (j.at[s.id] != null) at[s.id].push(j.at[s.id]); });
  }
  console.log(policy, JOURNEY.map(s => s.id + ': ' + Math.round(100 * at[s.id].length / N) + '% (شهر ' + med(at[s.id]) + ')').join(' | '));
}
