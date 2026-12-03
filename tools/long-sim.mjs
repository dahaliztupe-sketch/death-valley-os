import { playRun, isVictory } from '../js/engine/headless.js';
// STYLE=1 يثبّت موجّه الأسلوب (بند ML رقم 2) لقياس أثره على البقاء قبل الشحن
if (process.env.STYLE) { const { installStyleDirector } = await import('../js/engine/style.js'); installStyleDirector(); }
for (const pol of ['random','prudent','reckless']) {
  const N=300, alive={12:0,24:0,36:0,48:0,60:0}; const end={}; let cashSum=0, valSum=0;
  for (let i=0;i<N;i++){ const r=playRun({seedCode:'L'+String(i).padStart(5,'0')+'K',policy:pol}); for(const k of Object.keys(alive)) if(r.months>k) alive[k]++; end[r.ending]=(end[r.ending]||0)+1; cashSum+=r.state.cash; valSum+=r.state.highestValuation; }
  console.log(pol, Object.entries(alive).map(([k,v])=>k+':'+(v/N*100).toFixed(0)+'%').join(' '), JSON.stringify(end), 'avgCash', Math.round(cashSum/N), 'avgVal', Math.round(valSum/N));
}
