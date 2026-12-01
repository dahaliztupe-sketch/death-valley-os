// اختبار ضغط: آلاف الألعاب بسياسات مختلفة + حالات حدية (إفلاس مبكر، حفظ/استعادة، ترقية قديمة، فشل السحابة).
import { playRun, isVictory } from '../js/engine/headless.js';
import { newGame, rngFor } from '../js/engine/state.js';
import { endMonth } from '../js/engine/sim.js';
import { migrateState } from '../js/engine/migrations.js';
import { createCloud } from '../js/engine/cloud.js';
import { levelOf } from '../js/data/skills.js';
import { STORY_EVENTS } from '../js/data/stories.js';
const N = Number(process.argv[2] || 1000);
const bad = [];
const scan = (o, path, tag) => { for (const [k, v] of Object.entries(o)) { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`${tag}:${path}${k}=${v}`); else if (v && typeof v === 'object' && !Array.isArray(v)) scan(v, path + k + '.', tag); } };
const stats = {}; const seen = {}; const ach = {}; let games = 0, off = 0, towerOk = 0, hqCash = 0, lvSum = 0;
for (const pol of ['random', 'prudent', 'reckless']) for (const mode of ['none', 'start', 'shop']) {
  let win = 0, s12 = 0;
  for (let i = 0; i < N / 3; i++) {
    const r = playRun({ seedCode: 'Z' + String(i).padStart(5, '0') + 'K', policy: pol, skillMode: mode });
    games++; scan(r.state, '', `${pol}/${mode}/${i}`);
    if (isVictory(r.ending)) win++; if (r.months > 12) s12++;
    for (const k of Object.keys(r.state.flags)) if (k.startsWith('arc:') && !k.includes(':at') && !k.includes(':path') && r.state.flags[k] === 99) seen[k] = (seen[k] || 0) + 1;
    for (const a of (r.state.prog.ach || [])) ach[a] = (ach[a] || 0) + 1;
    if (r.state.highestValuation >= 500000) off++;
    if (levelOf(r.state.prog.xp) >= 7) lvSum++;
    if (r.state.cash >= 60000) hqCash++;
  }
  stats[`${pol}/${mode}`] = { win: +(win / (N / 3) * 100).toFixed(1), s12: +(s12 / (N / 3) * 100).toFixed(1) };
}
console.log('games', games); console.log(JSON.stringify(stats));
console.log('arcs finished', JSON.stringify(seen));
console.log('achievements', JSON.stringify(ach));
console.log('valuation>=500k (office stage by value):', off, '| level>=7:', lvSum, '| cash>=60k at end:', hqCash);
// حالات حدية
const g = newGame({ founderName: 'ت', companyName: 'ت', backgroundId: 'x', seedCode: 'EDGE01' });
g.cash = -9000; g.mental = 0; g.health = 0; g.mrr = 0; g.employees = [];
const rng = rngFor(g); const e1 = endMonth(g, rng); scan(g, '', 'bankrupt'); console.log('early bankruptcy ending:', e1.ending && e1.ending.type);
const old = newGame({ founderName: 'ت', companyName: 'ت', backgroundId: 'x', seedCode: 'OLD001' }); delete old.prog; old.schemaVersion = 1;
const m = migrateState(JSON.parse(JSON.stringify(old))); console.log('migrate v1 ok:', !!m && !!m.prog && m.schemaVersion >= 3);
const rt = playRun({ seedCode: 'RT0001', policy: 'prudent' }).state; const back = migrateState(JSON.parse(JSON.stringify(rt)));
console.log('save roundtrip identical:', JSON.stringify(back) === JSON.stringify(rt));
const s2 = migrateState(JSON.parse(JSON.stringify(rt))); const r2 = rngFor(s2); try { endMonth(s2, r2); console.log('continue after restore ok'); } catch (e) { bad.push('restore:' + e.message); }
// فشل السحابة
const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
for (const [name, fetchFn] of [['offline throws', async () => { throw new TypeError('Failed to fetch'); }], ['http 500', async () => ({ ok: false, status: 500, json: async () => ({}) })], ['http 403', async () => ({ ok: false, status: 403, json: async () => ({}) })]]) {
  const c = createCloud({ config: { apiKey: 'k', projectId: 'p' }, fetchFn, storage: mem });
  try { const a = await c.saveSlot(rt); const b = await c.loadSlot(); const t = await c.topScores(5); console.log('cloud', name, '-> save ok:', a && a.ok, '| load:', b, '| top:', Array.isArray(t) ? t.length : t); } catch (e) { bad.push('cloud ' + name + ': ' + e.message); }
}
console.log('story events:', STORY_EVENTS.length);
console.log('BAD:', bad.length, bad.slice(0, 10));
