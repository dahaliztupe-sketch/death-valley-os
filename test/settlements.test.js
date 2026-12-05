// V2 طور 8: اختبار بطاقة حسم الشهر — فروع صالحة، ربط النص بالمعرّف، توقيت حتمي، ولا تعارض نصوص.
import { SETTLEMENTS, SETTLE_INTENT_BY_TEXT, SETTLE_OUTCOMES, monthSettlement } from '../js/data/settlements.js';
import { STAGE_TEXTS } from '../js/data/stagedecisions.js';
import { newGame, rngFor } from '../js/engine/state.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('FAIL', m); } };
const KEYS = new Set(['cash', 'mrr', 'pmf', 'techDebt', 'health', 'mental', 'morale', 'reputation']);

const seenLabels = new Set();
for (const st of SETTLEMENTS) {
  ok(st.id && st.title && st.sub, 'بطاقة معرفة: ' + st.id);
  ok(st.branches.length === 3, 'ثلاثة فروع: ' + st.id);
  for (const b of st.branches) {
    ok(b.label && b.tags, 'فرع بنص ووسوم: ' + b.id);
    ok(!seenLabels.has(b.label), 'لا تكرار نص: ' + b.id); seenLabels.add(b.label);
    ok(STAGE_TEXTS.indexOf(b.label) < 0, 'لا تعارض مع نصوص المراحل: ' + b.id);
    ok(SETTLE_INTENT_BY_TEXT.get(b.label) === b.id, 'ربط النص بالمعرّف: ' + b.id);
    ok(SETTLE_OUTCOMES[b.id] && typeof SETTLE_OUTCOMES[b.id].apply === 'function', 'ناتج مسجل: ' + b.id);
    for (let i = 0; i < 30; i++) {
      const s = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout', seedCode: 'S' + i });
      s.cash = 500 + i * 900; s.mrr = i * 250; s.pmf = i * 3; s.techDebt = i * 2;
      const r = SETTLE_OUTCOMES[b.id].apply(s, rngFor(s));
      ok(r && typeof r.narrative === 'string' && r.narrative.length > 30, 'سرد: ' + b.id);
      for (const [k, v] of Object.entries(r.deltas || {})) ok(KEYS.has(k) && Number.isFinite(v), `دلتا صالحة ${b.id}.${k}`);
    }
  }
}

// كل بطاقة قابلة للوصول: نصنع حالة تحقق شرطها.
const reach = [
  { id: 'stl_surplus', patch: (s) => { s.cash = 20000; s.mrr = 900; } },
  { id: 'stl_squeeze', patch: (s) => { s.cash = 800; } },
  { id: 'stl_team', patch: (s) => { s.employees = [{ id: 'e1' }, { id: 'e2' }]; } },
  { id: 'stl_debt', patch: (s) => { s.techDebt = 60; } },
  { id: 'stl_market', patch: (s) => { s.pmf = 70; } },
];
for (const r of reach) {
  const s = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout' });
  r.patch(s); s.month = 3;
  const got = monthSettlement(s);
  ok(got && got.id === r.id, 'البطاقة تصل: ' + r.id + ' (جاء ' + (got && got.id) + ')');
}

// التوقيت: كل ثلاثة أشهر فقط، ولا تظهر مع أزمة معلقة، وحتمية.
{
  const s = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout' });
  s.cash = 20000; s.mrr = 900;
  let shown = 0;
  for (let m = 1; m <= 24; m++) {
    s.month = m;
    const got = monthSettlement(s);
    if (got) { shown++; ok(m % 3 === 0, 'لا تظهر إلا في شهر من مضاعفات ثلاثة (شهر ' + m + ')'); }
    ok((got && got.id) === (monthSettlement(s) && monthSettlement(s).id), 'حتمية في الشهر ' + m);
  }
  ok(shown === 8, 'ثماني بطاقات في 24 شهرًا: ' + shown);
  s.month = 6; s.pendingCrisis = { id: 'x', choices: [1, 2] };
  ok(monthSettlement(s) === null, 'لا حسم مع أزمة معلقة');
}
if (bad) process.exit(1);
console.log('settlements ok', SETTLEMENTS.length, 'cards');
