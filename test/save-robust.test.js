// حفظ تالف الشكل لا يُحمَّل ولا يُلقي استثناءً (لقطة تدقيق جاهزية-2)
const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const { loadGame, newGame, saveGame } = await import('../js/engine/state.js');
const bad = ['{{{x', '', 'null', '[]', '42', '{"month":5}', '{"month":"x","cash":"abc"}', '{"month":3,"cash":1}'];
let fails = 0;
for (const v of bad) { store.dvos_save_v1 = v; let r; try { r = loadGame(); } catch (e) { console.log('THROWS', v, e.message); fails++; continue; } if (r !== null) { console.log('should be null:', v); fails++; } }
const g = newGame ? newGame({ founderName: 'اختبار', companyName: 'شركة', seedCode: 'SR1' }) : null;
if (g) { saveGame(g); const back = loadGame(); if (!back || back.month !== g.month) { console.log('valid save lost'); fails++; } }
if (fails) { console.log('save-robust FAIL', fails); process.exit(1); }
console.log('save-robust OK');
