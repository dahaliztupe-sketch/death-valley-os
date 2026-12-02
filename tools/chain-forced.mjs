import {playRun} from '../js/engine/headless.js';
const modes={ 'accept-all':{ 'dark-shady-money':2,'dark-shady-call':2,'dark-threat':1,'dark-threat-end':2,'dark-blackmail':2},
 'accept-then-protect':{ 'dark-shady-money':2,'dark-shady-call':2,'dark-threat':0,'dark-threat-end':0},
 'accept-then-close':{ 'dark-shady-money':2,'dark-shady-call':1,'dark-threat':1,'dark-threat-end':1},
 'refuse-call-then-ignore':{ 'dark-shady-money':2,'dark-shady-call':0,'dark-threat':2,'dark-threat-end':2}};
for(const [name,m] of Object.entries(modes)){ const reach={},ends={},de={}; let errs=0;
 for(let i=0;i<200;i++){ const seq=[];
  try{ const r=playRun({seedCode:'G'+String(i).padStart(5,'0')+'W',policy:'prudent',maxMonths:60,
   crisisPick:(id)=>{ if(id.startsWith('dark-'))seq.push(id); return m[id]??null},
   tick:(s)=>{ if(s.month>=19&&!s.flags['seen:dark-shady-money']){ s.cash=Math.min(s.cash,Math.max(0,640000-s.mrr*3)); s.health=Math.max(s.health,70); s.mental=Math.max(s.mental,60); s.morale=Math.max(s.morale,60); s.cash=Math.max(s.cash,150000);} else if(s.month>20){ s.health=Math.max(s.health,70); s.mental=Math.max(s.mental,60); s.morale=Math.max(s.morale,60); s.cash=Math.max(s.cash,150000);} }});
   for(const k of Object.keys(r.state.flags)) if(/^seen:dark-/.test(k)) reach[k.slice(5)]=(reach[k.slice(5)]||0)+1;
   ends[r.ending]=(ends[r.ending]||0)+1; if(r.state.flags.darkEnding) de[r.state.flags.darkEnding]=(de[r.state.flags.darkEnding]||0)+1;
  }catch(e){errs++; console.log(e.message)} }
 console.log(name,'errs',errs,JSON.stringify(reach),'endings',JSON.stringify(ends),'darkEnding',JSON.stringify(de)); }
