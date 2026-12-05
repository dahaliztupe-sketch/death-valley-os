// حفظ تالف الشكل لا يُحمَّل ولا يُلقي استثناءً (لقطة تدقيق جاهزية-2)
const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const { loadGame, newGame, saveGame } = await import('../js/engine/state.js');
const bad = ['{{{x', '', 'null', '[]', '42', '{"month":5}', '{"month":"x","cash":"abc"}', '{"month":3,"cash":1}'];
let fails = 0;
for (const v of bad) { store.dvos_save_v1 = v; let r; try { r = loadGame(); } catch (e) { console.log('THROWS', v, e.message); fails++; continue; } if (r !== null) { console.log('should be null:', v); fails++; } }
const g = newGame ? newGame({ founderName: 'اختبار', companyName: 'شركة', seedCode: 'SR1' }) : null;
if (g) { saveGame(g); const back = loadGame(); if (!back || back.month !== g.month) { console.log('valid save lost'); fails++; } }
// حفظ قديم (schemaVersion 1) ينقصه كل ما أضافه الإصدار الحالي: يُرقّى ويبقى فريقه
{
  const { migrateState, CURRENT_SCHEMA } = await import('../js/engine/migrations.js');
  const old = { schemaVersion: 1, month: 9, cash: 15000, employees: [{ id: 'a1', name: 'طارق', role: 'dev', level: 'junior', salary: 1000, skill: 5, loyalty: 60, stress: 30, ego: 20 }] };
  const up = migrateState(JSON.parse(JSON.stringify(old)));
  const arrays = ['tasks', 'candidates', 'newsLog', 'features', 'rivals', 'booksCollected', 'decisionsLog', 'marketLog'];
  const missing = arrays.filter((k) => !Array.isArray(up[k]));
  if (missing.length) { console.log('مصفوفات ناقصة بعد الترقية:', missing.join(',')); fails++; }
  if (up.schemaVersion !== CURRENT_SCHEMA) { console.log('نسخة المخطط لم تُرفع:', up.schemaVersion); fails++; }
  if (!up.employees.length || up.employees[0].name !== 'طارق' || up.employees[0].salary !== 1000) { console.log('الفريق ضاع في الترقية'); fails++; }
  if (!up.employees[0].face || typeof up.employees[0].face !== 'object') { console.log('الوجه لم يُكمل'); fails++; }
  const { portraitHTML } = await import('../js/data/employees.js');
  let html = '';
  try { html = portraitHTML(null); } catch (e) { console.log('portraitHTML(null) THROWS', e.message); fails++; }
  if (!/<img/.test(html)) { console.log('بلا وجه لا صورة'); fails++; }
  store.dvos_save_v1 = JSON.stringify(old);
  const loaded = loadGame();
  if (!loaded || !loaded.employees || loaded.employees.length !== 1) { console.log('الحفظ القديم لم يُحمَّل بفريقه'); fails++; }
}

if (fails) { console.log('save-robust FAIL', fails); process.exit(1); }
console.log('save-robust OK');
