// معايرة: يشغل N لعبة آلية لكل سياسة ويقارن البقاء بالأرقام الواقعية الموثقة في js/data/realdata.js
import { playRun, isVictory, POLICIES } from '../js/engine/headless.js';
import { BACKGROUNDS } from '../js/data/backgrounds.js';
import { REAL } from '../js/data/realdata.js';
const N = Number(process.argv[2] || 300);
const code = (i) => 'B' + String(100000 + i).slice(1) ;
const out = {};
for (const policy of Object.keys(POLICIES)) {
  const endings = {}; let alive12 = 0, alive24 = 0;
  for (let i = 0; i < N; i++) {
    const r = playRun({ seedCode: code(i) + 'A', backgroundId: BACKGROUNDS[i % BACKGROUNDS.length].id, policy });
    endings[r.ending] = (endings[r.ending] || 0) + 1;
    if (r.months > 12) alive12++;
    if (isVictory(r.ending)) alive24++;
  }
  out[policy] = { endings, survive12: +(100 * alive12 / N).toFixed(1), survive24: +(100 * alive24 / N).toFixed(1) };
}
console.log(JSON.stringify(out, null, 1));
console.log(`مرجع واقعي (BLS، منشآت القطاع الخاص الأمريكي): بقاء سنة ${REAL.bls.survival.y1}%، سنتان ${REAL.bls.survival.y2}%.`);
