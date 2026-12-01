// يقارن بقاء الروبوتات بلا مهارات / بمهارة ابتدائية فقط / مع المتجر، ويفصّل بحسب ندرة المهارة الابتدائية.
import { playRun, isVictory } from '../js/engine/headless.js';
import { SKILLS, TIERS } from '../js/data/skills.js';
const N = Number(process.argv[2] || 300);
const pols = ['random', 'prudent', 'reckless'];
function run(mode, opt = {}) {
  const o = {};
  for (const pol of pols) {
    let win = 0, s12 = 0, cash = 0;
    for (let i = 0; i < N; i++) {
      const r = playRun({ seedCode: 'S' + String(i).padStart(4, '0') + 'M', policy: pol, skillMode: mode, ...opt(i) });
      if (isVictory(r.ending)) win++; if (r.months > 12) s12++; cash += r.state.cash;
    }
    o[pol] = { win: +(win / N * 100).toFixed(1), survive12: +(s12 / N * 100).toFixed(1) };
  }
  return o;
}
console.log('بلا مهارات', JSON.stringify(run('none', () => ({}))));
console.log('مهارة ابتدائية', JSON.stringify(run('start', () => ({}))));
console.log('مع المتجر', JSON.stringify(run('shop', () => ({}))));
// أثر ندرة المهارة الابتدائية (سياسة prudent): نفرض مهارة عشوائية من الفئة
for (const tier of Object.keys(TIERS)) {
  const pool = SKILLS.filter(s => s.tier === tier); let win = 0, n = 0;
  for (let i = 0; i < N; i++) { const r = playRun({ seedCode: 'S' + String(i).padStart(4, '0') + 'M', policy: 'prudent', skillMode: 'start', startSkill: pool[i % pool.length].id }); n++; if (isVictory(r.ending)) win++; }
  console.log('فئة', tier, 'نسبة الفوز prudent', (win / n * 100).toFixed(1));
}
