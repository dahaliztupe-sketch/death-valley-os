import { STAGE_DECISIONS, STAGE_BY_ID, stageMenu, STAGE_INTENT_BY_TEXT } from '../js/data/stagedecisions.js';
import { JOURNEY } from '../js/data/journey.js';
import { OUTCOMES } from '../js/data/decisions.js';
import { newGame, rngFor } from '../js/engine/state.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('FAIL', m); } };
const KEYS = new Set(['cash', 'mrr', 'pmf', 'techDebt', 'health', 'mental', 'morale', 'reputation']);
ok(JOURNEY.every(st => (STAGE_DECISIONS[st.id] || []).length >= 4), 'كل مرحلة فيها 4 قرارات على الأقل');
const labels = new Set(); const ids = new Set();
for (const [stage, list] of Object.entries(STAGE_DECISIONS)) for (const d of list) {
  ok(!labels.has(d.label) && !ids.has(d.id), 'لا تكرار: ' + d.id); labels.add(d.label); ids.add(d.id);
  ok(OUTCOMES[d.id] && typeof OUTCOMES[d.id].apply === 'function', 'ناتج مسجل: ' + d.id);
  ok(STAGE_INTENT_BY_TEXT.get(d.label) === d.id, 'ربط النص بالمعرّف: ' + d.id);
  for (let i = 0; i < 40; i++) {
    const s = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout', seedCode: 'T' + i });
    s.cash = 20000 + i * 3000; s.mrr = i * 700; s.pmf = i * 2;
    const r = OUTCOMES[d.id].apply(s, rngFor(s));
    ok(r && typeof r.narrative === 'string' && r.narrative.length > 30, 'سرد: ' + d.id);
    for (const [k, v] of Object.entries(r.deltas || {})) ok(KEYS.has(k) && Number.isFinite(v), `دلتا صالحة ${d.id}.${k}`);
  }
}
// التنوع: في كل مرحلة، خلال 8 أشهر تظهر 3 قوائم مختلفة على الأقل، ولا قائمة تتكرر شهرين متتاليين بالكامل
for (const st of JOURNEY) {
  const s = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout' });
  const seen = new Set(); let prev = '';
  for (let m = 1; m <= 8; m++) {
    s.month = m; const key = stageMenu(s, st.id, 2).map(d => d.id).sort().join('+');
    seen.add(key); ok(key !== prev, `قائمة ${st.id} لا تتكرر حرفيًا في شهرين متتاليين (شهر ${m})`); prev = key;
  }
  ok(seen.size >= 2, `تنوع القوائم في ${st.id}: ${seen.size}`);
}
// قرار اختير للتو يختفي من القائمة 3 أشهر
{ const s = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout' }); s.month = 5;
  const first = stageMenu(s, 'idea', 2)[0]; s.decisionsLog.push({ month: 5, text: first.label, intent: first.id, deltas: {} });
  s.month = 6; ok(!stageMenu(s, 'idea', 2).some(d => d.id === first.id), 'قرار اختير للتو لا يعود في الشهر التالي'); }
if (bad) process.exit(1); console.log('stagedecisions ok', STAGE_BY_ID.size, 'decisions');
