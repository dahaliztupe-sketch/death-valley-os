// تدقيق ثابت للأزمات: خيار مهيمن (أفضل في كل المؤشرات) أو خيار سيّئ في كل شيء، وتكرار الظهور في الألعاب المحاكاة.
import { CHAOS_EVENTS } from '../js/data/events.js';
import { playRun } from '../js/engine/headless.js';
import { newGame } from '../js/engine/state.js';
const st = newGame({ founderName: 'ت', companyName: 'ت', backgroundId: 'x', seedCode: 'AUD001' });
st.mrr = 3000; st.cash = 20000;
const W = { cash: 1 / 1000, mrr: 1 / 100, pmf: 1, techDebt: -1, mental: 1, reputation: 1 };
const score = (d) => Object.entries(d).reduce((a, [k, v]) => a + (W[k] || 0) * v, 0);
let flagged = 0;
for (const e of CHAOS_EVENTS) {
  if (!e.choices) continue;
  const rs = e.choices.map(c => { try { return c.apply(st, { next: () => .5, pick: a => a[0], int: () => 0 }) || {}; } catch { return null; } });
  if (rs.some(r => !r)) continue;
  const sc = rs.map(score);
  const max = Math.max(...sc), min = Math.min(...sc);
  const dom = rs.findIndex((r, i) => rs.every((o, j) => j === i || Object.keys({ ...r, ...o }).every(k => k.startsWith('_') || (r[k] || 0) >= (o[k] || 0)) ));
  if (dom >= 0 || max - min > 12) { flagged++; console.log(`${e.id}: scores ${sc.map(x => x.toFixed(1))}${dom >= 0 ? ' DOMINANT choice ' + (dom + 1) : ''}`); }
}
console.log('flagged', flagged, 'of', CHAOS_EVENTS.length);
const count = {}; let rep = 0;
for (let i = 0; i < 300; i++) {
  const r = playRun({ seedCode: 'Q' + String(i).padStart(5, '0'), policy: 'random' });
  for (const [k, v] of Object.entries(r.state.flags)) if (k.startsWith('seen:') && typeof v === 'number') { count[k.slice(5)] = (count[k.slice(5)] || 0) + 1; if (v > 1) rep++; }
}
const ids = new Set(CHAOS_EVENTS.map(e => e.id));
const never = [...ids].filter(id => !count[id]);
const arr = Object.entries(count).sort((a, b) => b[1] - a[1]);
console.log('300 runs: repeated-in-run', rep, '| seen', arr.length, 'of', ids.size, '| never seen:', never.join(',') || 'none');
console.log('top', arr.slice(0, 5).map(x => x.join(':')).join(' | '));
