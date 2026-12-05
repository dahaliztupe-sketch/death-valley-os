// اختبار منطق المحرك: محاكاة جولات كاملة بلا واجهة.
// التشغيل: node test/sim.test.js

import { newGame, rngFor, syncRng, computeBurn, computeValuation, computeRunway } from '../js/engine/state.js';
import { classify } from '../js/engine/parser.js';
import { OUTCOMES, SUGGESTIONS } from '../js/data/decisions.js';
import { endMonth, applyDecisionDeltas } from '../js/engine/sim.js';
import { genCandidate } from '../js/data/employees.js';
import { seedToCode, codeToSeed } from '../js/lib/rng.js';
import { memoryArchive, founderMemoryArchive, memoryEntries, founderMemoryEntries, remember, rememberFounder, onHire, memoryDrift, tagOf } from '../js/engine/relations.js';

let failures = 0;
function check(name, cond) {
  if (cond) console.log(`PASS ${name}`);
  else { console.error(`FAIL ${name}`); failures++; }
}

// 0) أرشيف الذاكرة: كل الأسطر مترجمة وبالترتيب، ويتسامح مع الغائب والمجهول
const arch = memoryArchive({ memory: ['hired-early', 'overworked', 'big-win'] });
check('memory archive returns all lines in order', arch.length === 3 && arch[0].includes('مرآب') && arch[2].includes('فوز'));
check('memory archive tolerates missing memory', memoryArchive({}).length === 0);
check('memory archive skips unknown tags', memoryArchive({ memory: ['nope-tag', 'big-win'] }).length === 1);
const farch = founderMemoryArchive({ founder: { memory: ['first-hire', 'led-honor', 'near-death'] } });
check('founder archive uses founder dictionary', farch.length === 3 && farch[0].includes('وظيفة') && farch[2].includes('الهاوية'));
// وسوم الذاكرة تحمل شهر التسجيل، والقراء يتسامحون مع النصوص القديمة والمختلطة
const e1 = {}; remember(e1, 'big-win', 12);
check('remember stores month', e1.memory[0].t === 'big-win' && e1.memory[0].m === 12);
remember(e1, 'big-win', 30);
check('remember dedupes by tag across months', e1.memory.length === 1);
const st1 = { month: 9, founder: {} }; rememberFounder(st1, 'first-hire');
check('rememberFounder stores month', st1.founder.memory[0].t === 'first-hire' && st1.founder.memory[0].m === 9);
const mixed = memoryEntries({ memory: ['big-win', { t: 'saw-war', m: 5 }, { t: 'gone-tag', m: 1 }] });
check('entries tolerate mixed legacy strings and objects', mixed.length === 2 && mixed[1].m === 5 && mixed[0].m === null);
const fmix = founderMemoryEntries({ founder: { memory: ['led-honor', { t: 'near-death', m: 20 }] } });
check('founder entries tolerate mixed shapes', fmix.length === 2 && fmix[1].m === 20);
check('memoryArchive still returns strings', memoryArchive({ memory: [{ t: 'big-win', m: 3 }] })[0].includes('فوز'));
// وسوم الذاكرة الجديدة: التوظيف في العاصفة، الانعطاف بفرعيه، والراحة
const hs = newGame({ founderName: 'ع', companyName: 'و', backgroundId: 'corporate', seedCode: 'HSTORM1' });
hs.month = 9; hs.cash = 3000; hs.mrr = 0;
const hcand = genCandidate(rngFor(hs), 9, 9); hs.employees.push(hcand);
onHire(hs, hcand);
check('hired-in-storm on low runway hire', hcand.memory.some(x => tagOf(x) === 'hired-in-storm'));
const ps = newGame({ founderName: 'ع', companyName: 'و', backgroundId: 'corporate', seedCode: 'PIVOT01' });
ps.pmf = 20; ps.employees.push(genCandidate(rngFor(ps), 5, 5));
OUTCOMES.pivot.apply(ps, rngFor(ps));
check('necessary pivot leaves weathered-pivot', ps.employees[0].memory.some(x => tagOf(x) === 'weathered-pivot'));
const ps2 = newGame({ founderName: 'ع', companyName: 'و', backgroundId: 'corporate', seedCode: 'PIVOT02' });
ps2.pmf = 60; ps2.employees.push(genCandidate(rngFor(ps2), 5, 5));
OUTCOMES.pivot.apply(ps2, rngFor(ps2));
check('unneeded pivot leaves pivot-wound', ps2.employees[0].memory.some(x => tagOf(x) === 'pivot-wound'));
const rs = newGame({ founderName: 'ع', companyName: 'و', backgroundId: 'corporate', seedCode: 'REST001' });
rs.employees.push(genCandidate(rngFor(rs), 4, 4));
OUTCOMES.rest.apply(rs, rngFor(rs));
check('rest leaves saw-rest', rs.employees[0].memory.some(x => tagOf(x) === 'saw-rest'));
check('pivot-wound drifts negative', memoryDrift({ memory: ['pivot-wound'] }) < 0);
check('hired-in-storm drifts positive', memoryDrift({ memory: [{ t: 'hired-in-storm', m: 3 }] }) > 0);

// 1) البذرة: نفس الكود = نفس البذرة
const s1 = codeToSeed('X7K2P9');
check('seed code roundtrip', seedToCode(s1) === 'X7K2P9');

// 2) المحلل
for (const [i, intent] of [[5,'cut_costs'],[6,'pivot'],[9,'rest']]) check(`suggestion ${i} classifies as ${intent}`, classify(SUGGESTIONS[i]).intent === intent);
check('every suggestion is understood', SUGGESTIONS.every(t => classify(t).intent !== 'unknown'));
check('parser launch', classify('أطلق ميزة جديدة طلبها العملاء').intent === 'launch_feature');
check('parser marketing', classify('حملة تسويقية كبيرة').intent === 'marketing');
check('parser rest', classify('أخذ إجازة وأستريح').intent === 'rest');
check('parser dirty', classify('انشر إشاعة تضرب سمعة المنافس').intent === 'dirty_trick');
check('parser fundraise', classify('أعرض على مستثمرين جولة تمويل').intent === 'fundraise');
check('parser unknown', classify('أشرب قهوة مع أمي').intent === 'unknown');
check('parser normalize hamza', classify('إطلاق ميزة').intent === 'launch_feature');
check('parser layoff', classify('سرّح أضعف حلقة في الفريق').intent === 'layoff');
check('parser partnership', classify('أعقد شراكة مع شركة أكبر').intent === 'partnership');
check('parser retention', classify('شهر كامل للاحتفاظ بالعملاء الحاليين').intent === 'focus_retention');
check('parser expand gulf', classify('توسع إلى السوق السعودية').intent === 'expand');

// 3) لعبة كاملة 24 شهرًا بقرارات متنوعة دون انهيار
const state = newGame({ founderName: 'اختبار', companyName: 'تجربة', backgroundId: 'corporate', seedCode: 'TEST99' });
check('initial month 1', state.month === 1);
check('initial cash', state.cash === 22000);

const script = ['أطلق ميزة جديدة', 'حملة تسويقية', 'أعد هيكلة الكود', 'دورة مبيعات مكثفة', 'ارفع الأسعار', 'خذ إجازة'];
let rng = rngFor(state);
for (let m = 0; m < 24 && !state.gameOver; m++) {
  const text = script[m % script.length];
  const { intent } = classify(text);
  const outcome = OUTCOMES[intent].apply(state, rng);
  applyDecisionDeltas(state, outcome.deltas);
  state.decisionsLog.push({ month: state.month, text, intent, deltas: outcome.deltas });
  // وظّف أول مرشح كل 3 أشهر إن سمحت السيولة
  if (m % 3 === 1 && state.candidates[0] && state.cash > state.candidates[0].salary * 3) {
    state.employees.push({ ...state.candidates[0] });
    state.candidates.shift();
  }
  // أسند كل مهمة لأول موظف أو المؤسس
  for (const t of state.tasks) {
    if (!t.assignee) t.assignee = state.employees[0] ? state.employees[0].id : 'founder';
  }
  const res = endMonth(state, rng);
  check(`month ${m + 1} resolves`, Number.isFinite(state.cash) && Number.isFinite(state.pmf));
  if (res.ending) { console.log(`  game over at month ${state.month}: ${res.ending.type}`); break; }
}
syncRng(state, rng);
check('valuation finite', Number.isFinite(computeValuation(state)));
check('runway computable', computeRunway(state) >= 0 || computeRunway(state) === Infinity);
check('candidates refreshed', state.candidates.length >= 3);

// 4) التحديدية: نفس البذرة ونفس القرارات = نفس النتيجة
function playScript(seedCode, turns) {
  const st = newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode });
  const r = rngFor(st);
  for (let i = 0; i < turns; i++) {
    const { intent } = classify(script[i % script.length]);
    const out = OUTCOMES[intent].apply(st, r);
    applyDecisionDeltas(st, out.deltas);
    endMonth(st, r);
  }
  return [st.cash, st.pmf, st.techDebt, st.mrr].join('|');
}
check('deterministic runs', playScript('ABCDE1', 8) === playScript('ABCDE1', 8));

// 5) الإفلاس ينهي اللعبة
const broke = newGame({ founderName: 'م', companyName: 'ن', backgroundId: 'dropout', seedCode: 'ZZZZZ9' });
broke.cash = -5;
const resBroke = endMonth(broke, rngFor(broke));
check('bankruptcy ending fires', resBroke.ending && resBroke.ending.type === 'bankruptcy');

// 5ب) نهايتا الانتصار تعملان
import { checkEndings } from '../js/data/endings.js';
const rich = newGame({ founderName: 'غ', companyName: 'ظ', backgroundId: 'corporate', seedCode: 'WIN0001' });
rich.month = 15; rich.highestValuation = 9_000_000; rich.flags.acceptedBuyout = true;
check('acquired ending fires', checkEndings(rich)?.type === 'acquired');
const old = newGame({ founderName: 'ق', companyName: 'ك', backgroundId: 'corporate', seedCode: 'WIN0002' });
old.month = 61; old.highestValuation = 50_000;
check('survivor ending fires', checkEndings(old)?.type === 'survivor');

// 5ج) التسريح يقلص الفريق ويرفع الإحصاء
const laySt = newGame({ founderName: 'ل', companyName: 'ي', backgroundId: 'corporate', seedCode: 'LAYOFF1' });
laySt.employees.push(genCandidate(rngFor(laySt), 1, 1));
const beforeLay = laySt.employees.length;
OUTCOMES.layoff.apply(laySt, rngFor(laySt));
check('layoff removes employee', laySt.employees.length === beforeLay - 1 && laySt.stats.fired === 1);

// 5د) الحيلة القذرة تزرع بذرة، والفوضى قد تحصدها
import { rollChaos, resolveCrisisChoice, mitigateWithBooks, CHAOS_EVENTS } from '../js/data/events.js';
const dt = newGame({ founderName: 'س', companyName: 'ش', backgroundId: 'corporate', seedCode: 'DIRTY01' });
OUTCOMES.dirty_trick.apply(dt, rngFor(dt));
check('dirty trick plants seed', dt.flags.dirtySeed === 1);

// 5هـ) أحداث الخيارين: كل خيار يطبق بلا انهيار وأرقام صحيحة
const choiceEvents = CHAOS_EVENTS.filter(e => e.choices || e.buildChoices);
check('choice events exist', choiceEvents.length >= 6);
for (const ev of choiceEvents) {
  for (const idx of [0, 1]) {
    const st = newGame({ founderName: 'خ', companyName: 'د', backgroundId: 'corporate', seedCode: 'CHOICE1' });
    st.month = 8; st.mrr = 2000; st.techDebt = 70; st.reputation = 50;
    st.employees.push(genCandidate(rngFor(st), 1, 1));
    st.employees.push(genCandidate(rngFor(st), 2, 2));
    // أهلية أحداث العالم الحي المبنية: منافس دافئ العلاقة، رابط مؤسس قوي، ذاكرة موظف ممتلئة، زوج متخاصم، وذاكرة مؤسس قيادية
    const emp0 = st.employees[0];
    if (emp0) { st.relations = st.relations || {}; st.relations[[emp0.id, 'founder'].sort().join('|')] = 60; emp0.memory = ['hired-early', 'overworked', 'big-win', 'returned-defector'];
      // قصص الفريق تحتاج موظفًا له تاريخ: أشهر، توتر، وعودة من تدريب
      emp0.months = 6; emp0.stress = 70; emp0.justReturned = st.month; emp0.trainingName = 'معهد متخصص'; }
    if (emp0 && st.employees[1]) st.relations[[emp0.id, st.employees[1].id].sort().join('|')] = -30;
    if (st.founder) st.founder.memory = [{ t: 'led-honor', m: 6 }];
    if (st.rivals && st.rivals[0]) { st.rivals[0].relation = 40; st.rivals[0].betrayed = st.month; st.defectors = [{ id: 'e9', name: 'ليان', face: { seed: 2 }, role: 'eng', rivalId: st.rivals[0].id, month: st.month - 4, faced: 0 }, { id: 'e10', name: 'سامر', face: { seed: 3 }, role: 'eng', salary: 2000, skill: 6, trait: 'team-glue', rivalId: st.rivals[0].id, month: st.month - 9, faced: 1 }]; } // دفء وغدر ومنشق جاهز للأحداث المبنية (جديد لم يُواجَه + قديم واجهته)
    const rng = rngFor(st);
    // هيئ الهدف للاحداث المبنية (poach يحتاج flags جاهزة عبر buildChoices أولًا)
    if (ev.buildChoices) ev.buildChoices(st, rng);
    const res = resolveCrisisChoice(st, rng, ev.id, idx);
    check(`crisis ${ev.id} choice ${idx + 1} applies`, !!res && Number.isFinite(st.cash) && Number.isFinite(st.mrr));
  }
}

// 5ط) أطراف الأزمة (actors): الأحداث الديناميكية ترفق أطرافها لتعرض بطاقة الأزمة وجوههم
function actorSeed(code) {
  const st = newGame({ founderName: 'ط', companyName: 'ر', backgroundId: 'corporate', seedCode: code });
  st.month = 15; st.mrr = 3000;
  st.employees.push(genCandidate(rngFor(st), 1, 1));
  st.employees.push(genCandidate(rngFor(st), 2, 2));
  const [e0, e1] = st.employees;
  st.relations = st.relations || {};
  st.relations[[e0.id, e1.id].sort().join('|')] = -30;
  st.relations[[e0.id, 'founder'].sort().join('|')] = 60;
  e0.memory = ['hired-early', 'overworked', 'big-win'];
  e0.months = 12;
  if (st.founder) st.founder.memory = [{ t: 'led-honor', m: 6 }];
  return st;
}
{
  const fst = actorSeed('ACTFEUD');
  const fBuilt = CHAOS_EVENTS.find(e => e.id === 'living-feud').buildChoices(fst, rngFor(fst));
  check('feud crisis carries both feuding actors', Array.isArray(fBuilt.actors) && fBuilt.actors.length === 2 && fBuilt.actors.every(id => fst.employees.some(e => e.id === id)));
  const ast = actorSeed('ACTANN');
  const aBuilt = CHAOS_EVENTS.find(e => e.id === 'living-anniversary').buildChoices(ast, rngFor(ast));
  check('anniversary crisis carries the veteran actor', Array.isArray(aBuilt.actors) && aBuilt.actors.length === 1 && ast.employees.some(e => e.id === aBuilt.actors[0]));
  const mst2 = actorSeed('ACTMIR');
  const mBuilt = CHAOS_EVENTS.find(e => e.id === 'living-mirror').buildChoices(mst2, rngFor(mst2));
  check('mirror crisis carries senior and junior', Array.isArray(mBuilt.actors) && mBuilt.actors.length === 2 && mBuilt.actors.every(id => mst2.employees.some(e => e.id === id)));
  const tst = actorSeed('ACTTRU');
  const tBuilt = CHAOS_EVENTS.find(e => e.id === 'late-trust-tested').buildChoices(tst);
  check('trust-tested carries the trusting employee', Array.isArray(tBuilt.actors) && tBuilt.actors.length === 1 && tst.employees.some(e => e.id === tBuilt.actors[0]));
  const vst = actorSeed('ACTVET');
  const vBuilt = CHAOS_EVENTS.find(e => e.id === 'late-veteran-founder').buildChoices(vst);
  check('veteran-founder carries the veteran', Array.isArray(vBuilt.actors) && vBuilt.actors.length === 1 && vst.employees.some(e => e.id === vBuilt.actors[0]));
  const pst = actorSeed('ACTPCH');
  const pBuilt = CHAOS_EVENTS.find(e => e.id === 'poach-attempt').buildChoices(pst, rngFor(pst), 0);
  check('poach carries its target', Array.isArray(pBuilt.actors) && pBuilt.actors[0] === pst.flags.poachTarget);
  const sst = actorSeed('ACTSIDE');
  const sBuilt = CHAOS_EVENTS.find(e => e.id === 'living-side-project').buildChoices(sst, rngFor(sst));
  check('side-project carries the builder', Array.isArray(sBuilt.actors) && sBuilt.actors.length === 1 && sst.employees.some(e => e.id === sBuilt.actors[0]) && sBuilt.choices.length === 3);
  const mst3 = actorSeed('ACTMENT');
  const mtBuilt = CHAOS_EVENTS.find(e => e.id === 'living-mentor-ask').buildChoices(mst3, rngFor(mst3));
  check('mentor-ask carries junior and senior', Array.isArray(mtBuilt.actors) && mtBuilt.actors.length === 2 && mtBuilt.actors.every(id => mst3.employees.some(e => e.id === id)) && mtBuilt.choices.length === 3);
  const est = actorSeed('ACTEXIT');
  const eBuilt = CHAOS_EVENTS.find(e => e.id === 'living-exit-whisper').buildChoices(est, rngFor(est));
  check('exit-whisper carries the drifting employee', Array.isArray(eBuilt.actors) && eBuilt.actors.length === 1 && est.employees.some(e => e.id === eBuilt.actors[0]) && eBuilt.choices.length === 3);
  let withActors = 0, staticNoActors = true;
  for (let i = 0; i < 200 && withActors < 3; i++) {
    const rst2 = actorSeed('ACTR' + String(i).padStart(3, '0'));
    const cr = rollChaos(rst2, rngFor(rst2));
    if (cr && cr.pending && Array.isArray(cr.actors)) withActors++;
    if (cr && cr.pending && !cr.actors && cr.id.startsWith('living-')) staticNoActors = false;
  }
  check('rollChaos propagates actors to pending crisis', withActors >= 1);
  check('living events always carry actors', staticNoActors);
}

// 5خ2) أطراف الأحداث القصصية: actorTags تُحسم لموظفين حقيقيين، وwithFounder يبني ثنائيًا
{
  const { resolveActorIds } = await import('../js/data/events.js');
  const rs = actorSeed('ACTR2X1');
  const [ra, rb] = rs.employees;
  ra.skill = 3; rb.skill = 9; ra.months = 12; rb.months = 2; ra.stress = 10; rb.stress = 60;
  check('actor pickers resolve first/last/skilled/newest/stress/early', resolveActorIds(rs, ['first'])[0] === ra.id && resolveActorIds(rs, ['last'])[0] === rb.id && resolveActorIds(rs, ['skilled'])[0] === rb.id && resolveActorIds(rs, ['newest'])[0] === rb.id && resolveActorIds(rs, ['stress'])[0] === rb.id && resolveActorIds(rs, ['early'])[0] === ra.id);
  check('actor resolution dedupes a collapsed pair', resolveActorIds(rs, ['first', 'first']).length === 1 && resolveActorIds(rs, ['first', 'last']).length === 2);
  check('actor resolution tolerates no staff', resolveActorIds(newGame({ founderName: 'x', companyName: 'y', backgroundId: 'corporate', seedCode: 'ACTR2X2' }), ['skilled']).length <= 1);
  const g1 = CHAOS_EVENTS.find(e => e.id === 'arc-genius-1');
  const g2 = CHAOS_EVENTS.find(e => e.id === 'arc-genius-2');
  const t3 = CHAOS_EVENTS.find(e => e.id === 'arc-tender-3');
  const s1 = CHAOS_EVENTS.find(e => e.id === 'arc-simple-1');
  check('story events declare their parties', g1.actorTags.join() === 'first' && g2.actorTags.join() === 'first,last' && t3.withFounder === true && s1.withFounder === true);
  // 5خ3) أحداث الفصول المتأخرة تعلن أطرافها أيضًا، والمظلمة تبقى بلا وجوه موظفين (قرار تصميمي)
  const lateIds = ['late-key-person-exit', 'late-culture-drift', 'late-burnout-wave', 'late-talent-war', 'late-benefits-revolt', 'late-founder-succession', 'late-generation-gap'];
  const lateTagged = lateIds.map(id => CHAOS_EVENTS.find(e => e.id === id));
  check('seven late events declare their parties', lateTagged.every(e => e && Array.isArray(e.actorTags) && e.actorTags.length));
  check('generation gap casts the veteran against the newcomer', lateTagged[6].actorTags.join() === 'early,newest' && resolveActorIds(rs, lateTagged[6].actorTags).length === 2);
  check('dark events keep their founder-only cards', CHAOS_EVENTS.filter(e => e.dark).every(e => !e.actorTags));
  // 5د5) دفعة تحولات السوق: أربعة أحداث بثلاثة خيارات ودلالات صحيحة
  const d5 = ['late-free-tier-shock', 'late-consolidation-shift', 'late-layoff-wave', 'late-algorithm-shift'].map(id => CHAOS_EVENTS.find(e => e.id === id));
  check('market-shift batch exists with 3 choices each', d5.every(e => e && e.choices.length === 3 && e.minMonth >= 12 && e.weight === 2));
  const d5st = actorSeed('D5TEST01');
  const layRes = d5[2].choices[2].apply(d5st);
  check('squeezing a layoff wave costs morale and pays cash', layRes.morale === -8 && layRes.cash === 3000 && layRes.reputation === -2);
  const algRes = d5[3].choices[0].apply(d5st);
  check('owned channels cost cash and grow mrr slowly', algRes.cash === -3000 && algRes.mrr === 150);
  let sawG2 = false, sawT3 = false;
  for (let i = 0; i < 400 && !(sawG2 && sawT3); i++) {
    const st2 = actorSeed('ACT2' + String(i).padStart(3, '0'));
    st2.flags['arc:genius'] = 1; st2.flags['arc:genius:at'] = st2.month - 2;
    st2.flags['arc:tender'] = 2; st2.flags['arc:tender:at'] = st2.month - 3; st2.flags['arc:tender:path'] = 'clean';
    const cr = rollChaos(st2, rngFor(st2));
    if (cr && cr.id === 'arc-genius-2') sawG2 = Array.isArray(cr.actors) && cr.actors.length === 2 && !cr.withFounder;
    if (cr && cr.id === 'arc-tender-3') sawT3 = Array.isArray(cr.actors) && cr.actors.length === 1 && cr.withFounder === true;
  }
  check('genius-2 fires with its two parties', sawG2);
  check('tender-3 fires as a founder+lead duo', sawT3);
}

// 5ث) علامات ذاكرة دفعة 3: خيارات أحداث العالم الحي الجديدة تسجل في ذاكرة الموظف والمؤسس
{
  const spEv = CHAOS_EVENTS.find(e => e.id === 'living-side-project');
  const sp1 = actorSeed('MEMSP01');
  sp1.buildChoices ? null : null;
  const spB0 = spEv.buildChoices(sp1, rngFor(sp1));
  const builder1 = sp1.employees.find(e => e.id === spB0.actors[0]);
  spB0.choices[0].apply(sp1);
  check('side-project choice 1 records trusted-with-freedom + backed-initiative', builder1.memory.some(x => tagOf(x) === 'trusted-with-freedom') && sp1.founder.memory.some(x => tagOf(x) === 'backed-initiative'));
  const sp2 = actorSeed('MEMSP02');
  const spB1 = spEv.buildChoices(sp2, rngFor(sp2));
  const builder2 = sp2.employees.find(e => e.id === spB1.actors[0]);
  spB1.choices[1].apply(sp2);
  check('side-project choice 2 records idea-adopted', builder2.memory.some(x => tagOf(x) === 'idea-adopted'));
  const sp3 = actorSeed('MEMSP03');
  const spB2 = spEv.buildChoices(sp3, rngFor(sp3));
  const builder3 = sp3.employees.find(e => e.id === spB2.actors[0]);
  spB2.choices[2].apply(sp3);
  check('side-project choice 3 records idea-killed + killed-initiative', builder3.memory.some(x => tagOf(x) === 'idea-killed') && sp3.founder.memory.some(x => tagOf(x) === 'killed-initiative'));
  const mn = actorSeed('MEMMEN1');
  const mnB = CHAOS_EVENTS.find(e => e.id === 'living-mentor-ask').buildChoices(mn, rngFor(mn));
  const juniorM = mn.employees.find(e => e.id === mnB.actors[0]);
  const seniorM = mn.employees.find(e => e.id === mnB.actors[1]);
  mnB.choices[0].apply(mn);
  check('mentor-ask records was-mentored on junior and mentored-someone on senior', juniorM.memory.some(x => tagOf(x) === 'was-mentored') && seniorM.memory.some(x => tagOf(x) === 'mentored-someone'));
  const ex1 = actorSeed('MEMEX01');
  const exB = CHAOS_EVENTS.find(e => e.id === 'living-exit-whisper').buildChoices(ex1, rngFor(ex1));
  const drifter = ex1.employees.find(e => e.id === exB.actors[0]);
  exB.choices[0].apply(ex1);
  check('exit-whisper choice 1 records heard-and-stayed', drifter.memory.some(x => tagOf(x) === 'heard-and-stayed'));
  const ex2 = actorSeed('MEMEX02');
  const exB2 = CHAOS_EVENTS.find(e => e.id === 'living-exit-whisper').buildChoices(ex2, rngFor(ex2));
  exB2.choices[2].apply(ex2);
  check('exit-whisper firing registers witnesses and founder', !ex2.employees.some(e => e.id === exB2.actors[0]) && ex2.employees.every(e => e.memory.some(x => tagOf(x) === 'saw-firing')) && ex2.founder.memory.some(x => tagOf(x) === 'first-firing'));
  check('idea-killed drifts negative', memoryDrift({ memory: ['idea-killed'] }) < 0);
  check('idea-adopted drifts positive', memoryDrift({ memory: [{ t: 'idea-adopted', m: 14 }] }) > 0);
}

// 5ش) هدنة المنافس المكتوبة: لا عداء طوال سريانها، والرد على الانفتاح قد يكون جسرًا أو كمينًا
{
  const trSt = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'TRUCE01' });
  trSt.month = 20; trSt.mrr = 3000; trSt.pmf = 50;
  trSt.employees.push(genCandidate(rngFor(trSt), 1, 1));
  trSt.rivals = [{ id: 't1', name: 'نمو', aggression: 0.95, cash: 50000, pmf: 50, lastMove: '', steals: 0, relation: 40, truceMonths: 6 }];
  const mrr0 = trSt.mrr, pmf0 = trSt.pmf, loy0 = trSt.employees[0].loyalty;
  let endNote = false;
  for (let i = 0; i < 6; i++) { const tk = rivalsTurn(trSt, rngFor(trSt)); if (tk.some(t => t.includes('انتهت هدنة'))) endNote = true; }
  check('written truce blocks all hostile moves while active', trSt.mrr === mrr0 && trSt.pmf === pmf0 && trSt.employees[0].loyalty === loy0 && trSt.rivals[0].truceMonths === 0 && endNote);
  const truceEv = CHAOS_EVENTS.find(e => e.id === 'late-rival-truce');
  const tt = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'TRUCE02' });
  tt.rivals[0].relation = 30;
  const ttB = truceEv.buildChoices(tt);
  ttB.choices[0].apply(tt);
  check('accepting written truce sets 12 pact months', tt.rivals[0].truceMonths === 12);
  const tt3 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'TRUCE03' });
  tt3.rivals[0].relation = 30; tt3.rivals[0].truceMonths = 12;
  const tt3B = truceEv.buildChoices(tt3);
  tt3B.choices[2].apply(tt3);
  check('signing then poaching breaks the pact and provokes retaliation', tt3.rivals[0].truceMonths === 0 && tt3.rivals[0].retaliate === 2 && tt3.rivals[0].relation <= -20);
  const dtSt = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'TRUCE04' });
  dtSt.rivals = [{ id: 't1', name: 'نمو', aggression: 0.5, cash: 50000, pmf: 50, lastMove: '', steals: 0, relation: 40, truceMonths: 8 }];
  OUTCOMES.dirty_trick.apply(dtSt, { chance: () => false, int: (a) => a, pick: (arr) => arr[0], next: () => 0.5 });
  check('successful dirty trick breaks the pact', dtSt.rivals[0].truceMonths === 0 && dtSt.rivals[0].retaliate === 2);
  const echoEv = CHAOS_EVENTS.find(e => e.id === 'living-rival-echo');
  const eg = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'ECHO001' });
  eg.month = 18; eg.rivals[0].relation = 60; eg.rivals[0].aggression = 0.4;
  const egB = echoEv.buildChoices(eg);
  const relG = eg.rivals[0].relation;
  const egR = egB.choices[0].apply(eg);
  check('echo genuine branch offers 3 choices and joint PR warms relation', egB.choices.length === 3 && eg.rivals[0].relation === relG + 10 && egR.reputation === 4);
  const et = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'ECHO002' });
  et.month = 18; et.rivals[0].relation = 40; et.rivals[0].aggression = 0.9;
  const etB = echoEv.buildChoices(et);
  const etR = etB.choices[0].apply(et);
  check('echo trap branch ambushes naive acceptance', etB.choices.length === 2 && etR.reputation === -4 && et.rivals[0].relation <= 20);
  check('echo genuine branch tags the answering rival', egB.rivalId === eg.rivals[0].id);
  check('echo trap branch tags the answering rival', etB.rivalId === et.rivals[0].id);
  check('truce offer tags the offering rival', ttB.rivalId === tt.rivals[0].id);
}

// 5و3) هوية المنافسين: لكل منافس مؤسس باسم ووجه، والحفظات القديمة تشتق هوية حتمية
{
  const g = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RIDENT1' });
  check('new rivals carry founder and face', g.rivals.every(r => r.founder && r.face && Number.isFinite(r.face.seed)));
  check('rival founders are distinct fictional names', new Set(g.rivals.map(r => r.founder)).size === g.rivals.length);
  const idN = rivalIdentity({ id: 'namou', name: 'نمو' });
  check('legacy known rival derives fixed identity', idN.founder === 'جاد' && idN.face.seed === 6);
  const idA = rivalIdentity({ id: 'entrant-22', name: 'وثبة' });
  const idB = rivalIdentity({ id: 'entrant-22', name: 'وثبة' });
  check('unknown rival identity is stable and non-empty', !!idA.founder && idA.founder === idB.founder && idA.face.seed === idB.face.seed);
  // إفلاس منافس يولّد وافدًا جديدًا بهوية مؤسس كاملة
  const bk = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RIDENT2' });
  bk.rivals[0].cash = 0;
  rivalsTurn(bk, rngFor(bk));
  const entrant = bk.rivals.find(r => String(r.id).startsWith('entrant-'));
  check('bankrupt rival is replaced by an entrant with founder identity', !!entrant && !!entrant.founder && !!entrant.face && Number.isFinite(entrant.face.seed));
  const truceEv2 = CHAOS_EVENTS.find(e => e.id === 'late-rival-truce');
  const tt9 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RIDENT3' });
  tt9.rivals[0].relation = 30;
  const tt9B = truceEv2.buildChoices(tt9);
  check('truce narrative names the founder', tt9B.narrative.includes(rivalIdentity(tt9.rivals[0]).founder) && tt9B.rivalId === tt9.rivals[0].id);
}

// 5و4) صوت المؤسس المنافس في الشريط: الحرب والإفلاس والوافد تُسمّيه بتصريف صحيح للنوع
{
  const w = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RVOICE1' });
  w.rivals = [{ id: 'namou', name: 'نمو', aggression: 0.5, cash: 50000, pmf: 50, lastMove: '', steals: 0, relation: -60, founder: 'جاد', face: { seed: 6 } }];
  const wk = rivalsTurn(w, rngFor(w));
  check('war declaration names the founder', wk.some(t => t.includes('جاد') && t.includes('أعلنها حربًا')));
  const wf = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RVOICE2' });
  wf.rivals = [{ id: 'qafza', name: 'قفزة', aggression: 0.5, cash: 50000, pmf: 50, lastMove: '', steals: 0, relation: -60, founder: 'ريم', face: { seed: 3, female: true } }];
  const wkf = rivalsTurn(wf, rngFor(wf));
  check('female founder gets feminine verb forms', wkf.some(t => t.includes('ريم') && t.includes('مؤسِّسة') && t.includes('أعلنتها')));
  const bk2 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RVOICE3' });
  bk2.rivals[0].cash = 0;
  const bkTk = rivalsTurn(bk2, rngFor(bk2));
  check('bankruptcy ticker names the fallen founder', bkTk.some(t => t.includes('جاد') && t.includes('إفلاس')));
  check('entrant arrival ticker names the new founder', bkTk.some(t => t.includes('يدخل السوق بشركة') || t.includes('تدخل السوق بشركة')));
}

// 5و5) مواجهة الغدور: نكث الهدنة يستدعي مواجهة علنية بوجه المؤسس المغدور
{
  const b1 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'BTRY01' });
  b1.rivals[0].relation = 30;
  const truceEv3 = CHAOS_EVENTS.find(e => e.id === 'late-rival-truce');
  truceEv3.buildChoices(b1).choices[2].apply(b1);
  check('poaching after signing plants the betrayal flag', b1.rivals[0].betrayed === b1.month);
  const b2 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'BTRY02' });
  b2.rivals = [{ id: 't1', name: 'نمو', aggression: 0.5, cash: 50000, pmf: 50, lastMove: '', steals: 0, relation: 40, truceMonths: 8 }];
  OUTCOMES.dirty_trick.apply(b2, { chance: () => false, int: (a) => a, pick: (arr) => arr[0], next: () => 0.5 });
  check('dirty trick through a pact plants the betrayal flag', b2.rivals[0].betrayed === b2.month);
  const confEv = CHAOS_EVENTS.find(e => e.id === 'living-rival-confront');
  const b3 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'BTRY03' });
  check('confront event needs a betrayal', !confEv.when(b3));
  b3.rivals[0].betrayed = b3.month; b3.rivals[0].relation = -50;
  const b3B = confEv.buildChoices(b3);
  check('confront card carries rival identity and 3 choices', b3B.rivalId === b3.rivals[0].id && b3B.choices.length === 3 && b3B.narrative.includes('جاد'));
  const ap = b3B.choices[0].apply(b3);
  check('public apology compensates and cools the rival', b3.rivals[0].betrayed === 0 && b3.rivals[0].relation >= -10 && b3.rivals[0].retaliate === 0 && ap.cash === -4000);
  check('facing the betrayed founder leaves a founder memory', (b3.founder.memory || []).some(e => tagOf(e) === 'faced-betrayal'));
  const b4 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'BTRY04' });
  b4.rivals[0].betrayed = b4.month;
  const b4B = confEv.buildChoices(b4);
  b4B.choices[2].apply(b4);
  check('public escalation burns the bridge completely', b4.rivals[0].relation === -100 && b4.rivals[0].retaliate === 3 && b4.rivals[0].betrayed === 0);
}

// 5ح) سجل الأخبار: أسطر الشريط تُحفظ بشهرها وبحد أقصى 40
{
  const nw = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'NEWS001' });
  const before = (nw.newsLog || []).length;
  const outN = endMonth(nw, rngFor(nw));
  check('news log records ticker lines with their month', outN.ticker.length === 0 || (nw.newsLog.length === before + outN.ticker.length && nw.newsLog.every(e => Number.isFinite(e.m) && typeof e.t === 'string')));
  const nw2 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'NEWS002' });
  for (let i = 0; i < 30 && !nw2.gameOver; i++) endMonth(nw2, rngFor(nw2));
  check('news log is capped at 40 entries', (nw2.newsLog || []).length <= 40 && (nw2.newsLog || []).length > 0);
}

// 5و6) سمعة ناكث العهود: الغدرة الثانية ترفع الثمن وتغيّر الخطاب
{
  const tEv = CHAOS_EVENTS.find(e => e.id === 'late-rival-truce');
  const r1 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RPT001' });
  r1.rivals[0].relation = 30;
  tEv.buildChoices(r1).choices[2].apply(r1);
  check('first betrayal is counted', r1.flags.betrayalCount === 1);
  const r5 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RPT005' });
  r5.rivals = [{ id: 't1', name: 'نمو', aggression: 0.5, cash: 50000, pmf: 50, lastMove: '', steals: 0, relation: 40, truceMonths: 8 }];
  OUTCOMES.dirty_trick.apply(r5, { chance: () => false, int: (a) => a, pick: (arr) => arr[0], next: () => 0.5 });
  check('dirty trick betrayal is counted', r5.flags.betrayalCount === 1);
  const confEv2 = CHAOS_EVENTS.find(e => e.id === 'living-rival-confront');
  const r2 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RPT002' });
  r2.flags.betrayalCount = 2; r2.rivals[0].betrayed = r2.month; r2.rivals[0].relation = -50;
  const r2B = confEv2.buildChoices(r2);
  check('repeat betrayer gets the colder confrontation', r2B.narrative.includes('ليست ورقتك الأولى'));
  const ap2 = r2B.choices[0].apply(r2);
  check('repeat apology costs more and cools less', ap2.cash === -6000 && r2.rivals[0].relation === -20 && r2.rivals[0].retaliate === 1);
  const r3 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RPT003' });
  r3.flags.betrayalCount = 2; r3.rivals[0].relation = 30;
  const r3B = tEv.buildChoices(r3);
  check('repeat betrayer is asked for a deposit', r3B.narrative.includes('ضمان حسن نية'));
  const acc = r3B.choices[0].apply(r3);
  check('deposit truce costs cash and still holds 12 months', acc.cash === -3000 && r3.rivals[0].truceMonths === 12);
  const r4 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'RPT004' });
  r4.rivals[0].relation = 30;
  const acc4 = tEv.buildChoices(r4).choices[0].apply(r4);
  check('first-time truce needs no deposit and no counter', acc4.cash === undefined && !r4.flags.betrayalCount);
}

// 5ط) المنشق: الاصطياد الناجح يعبر بالموظف إلى المنافس ويواجهك لاحقًا بوجهه
{
  const rigged = { chance: (p) => p <= 0.3, int: () => 0, pick: (arr) => arr[0], next: () => 0.5 };
  const mkRival = () => [{ id: 'namou', name: 'نمو', aggression: 0.5, cash: 50000, pmf: 50, lastMove: '', steals: 0, relation: 0, founder: 'جاد', face: { seed: 6 } }];
  const df = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'DEFEC01' });
  df.mrr = 0; df.rivals = mkRival();
  df.employees = [genCandidate(rngFor(df), 1, 1)]; df.employees[0].loyalty = 12;
  const dTk = rivalsTurn(df, rigged);
  check('shaken employee defects to the poaching rival', df.employees.length === 0 && df.defectors.length === 1 && df.defectors[0].rivalId === 'namou' && dTk.some(t => t.includes('وافق')));
  const df2 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'DEFEC02' });
  df2.mrr = 0; df2.rivals = mkRival();
  df2.employees = [genCandidate(rngFor(df2), 1, 1)]; df2.employees[0].loyalty = 60;
  rivalsTurn(df2, rigged);
  check('loyal employee survives the poach attempt', df2.employees.length === 1 && !df2.defectors);
  const defEv = CHAOS_EVENTS.find(e => e.id === 'living-defector');
  const df3 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'DEFEC03' });
  df3.defectors = [{ id: 'e9', name: 'ليان', face: { seed: 2, female: true }, role: 'eng', rivalId: df3.rivals[0].id, month: df3.month, faced: 0 }];
  check('defector event waits three months', !defEv.when(df3));
  df3.defectors[0].month = df3.month - 4;
  const df3B = defEv.buildChoices(df3);
  check('defector card carries rival and defector identity', df3B.rivalId === df3.rivals[0].id && df3B.defector.name === 'ليان' && df3B.choices.length === 3 && df3B.narrative.includes('ليان'));
  const dres = df3B.choices[1].apply(df3);
  check('facing the defector closes the arc and leaves memory', df3.defectors[0].faced === 1 && dres.pmf === 2 && (df3.founder.memory || []).some(e => tagOf(e) === 'faced-defector'));
  const df4 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'DEFEC04' });
  df4.defectors = [{ id: 'e9', name: 'ليان', face: { seed: 2 }, role: 'eng', rivalId: 'gone-rival', month: df4.month - 4, faced: 0 }];
  check('defector arc dies with a bankrupt rival', !defEv.when(df4));
}

// 5ط2) عمق المنشق: يصطاد من فريقك بدوره، وقد يطرق بابك طالبًا العودة
{
  const poachEv = CHAOS_EVENTS.find(e => e.id === 'living-defector-poach');
  const retEv = CHAOS_EVENTS.find(e => e.id === 'living-defector-return');
  const mkDef = (st, over) => Object.assign({ id: 'e9', name: 'ليان', face: { seed: 2, female: true }, role: 'eng', female: true, salary: 2000, skill: 6, trait: 'team-glue', rivalId: st.rivals[0].id, month: st.month - 5, faced: 1 }, over || {});
  const p1 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'POACH01' });
  p1.employees = [genCandidate(rngFor(p1), 1, 1), genCandidate(rngFor(p1), 2, 1)];
  p1.defectors = [mkDef(p1)];
  check('poach-back event builds with identity and 3 choices', (() => { const b = poachEv.buildChoices(p1); return b && b.rivalId === p1.rivals[0].id && b.defector.name === 'ليان' && b.choices.length === 3 && b.narrative.includes('ليان'); })());
  p1.employees[0].loyalty = 30; p1.employees[1].loyalty = 80;
  const p1B = poachEv.buildChoices(p1);
  const before = p1.employees.length;
  const pmfBefore = p1.pmf;
  const pres = p1B.choices[0].apply(p1);
  check('honest answer loses a shaken employee to the rival', p1.employees.length === before - 1 && p1.defectors.length === 2 && p1.defectors[1].rivalId === p1.rivals[0].id && pres.pmf === -2 && p1.pmf === pmfBefore);
  check('poached employee record keeps rehire data', p1.defectors[1].salary > 0 && p1.defectors[1].skill > 0);
  const p2 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'POACH02' });
  p2.employees = [genCandidate(rngFor(p2), 1, 1), genCandidate(rngFor(p2), 2, 1)];
  p2.employees[0].loyalty = 80; p2.employees[1].loyalty = 85;
  p2.defectors = [mkDef(p2)];
  const p2B = poachEv.buildChoices(p2);
  const p2res = p2B.choices[0].apply(p2);
  check('honest answer keeps a loyal employee and is remembered', p2.employees.length === 2 && p2res.morale === 2 && (p2.employees[0].memory || []).some(e => tagOf(e) === 'chose-you-over-money'));
  const p3 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'POACH03' });
  p3.defectors = [mkDef(p3)];
  check('return event waits eight months after facing', !retEv.when(p3));
  p3.defectors[0].month = p3.month - 9;
  const p3B = retEv.buildChoices(p3);
  check('return event builds with the defector card', p3B && p3B.defector.name === 'ليان' && p3B.choices.length === 3);
  const empBefore = p3.employees.length;
  const rPmfBefore = p3.rivals[0].pmf;
  p3B.choices[0].apply(p3);
  const reh = p3.employees.find(e => e.id === 'e9');
  check('rehire moves the defector back on clear terms', p3.employees.length === empBefore + 1 && !p3.defectors.some(d => d.id === 'e9') && reh && reh.salary === 1700 && (reh.memory || []).some(e => tagOf(e) === 'returned-defector') && p3.rivals[0].pmf === rPmfBefore - 2);
  const p4 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'POACH04' });
  p4.defectors = [mkDef(p4, { month: p4.month - 9 })];
  const p4B = retEv.buildChoices(p4);
  const empBefore4 = p4.employees.length;
  const p4res = p4B.choices[1].apply(p4);
  check('polite refusal closes the return without a rehire', p4.employees.length === empBefore4 && p4.defectors[0].returned === 2 && p4res.reputation === 1 && !retEv.when(p4));
}

// 5ط3) نهاية قوس المنشق: ورشة العائد تدرّع الفريق، والمنافس يبيع بدفترك
{
  const shEv = CHAOS_EVENTS.find(e => e.id === 'living-defector-shield');
  const pbEv = CHAOS_EVENTS.find(e => e.id === 'living-rival-playbook');
  const s1 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'SHLD001' });
  s1.employees = [genCandidate(rngFor(s1), 1, 1)];
  check('shield event waits for a returned defector', !shEv.when(s1));
  s1.employees[0].memory = [{ t: 'returned-defector', m: s1.month - 1 }];
  const s1B = shEv.buildChoices(s1);
  check('shield event builds around the returnee', s1B && s1B.actors[0].id === s1.employees[0].id && s1B.choices.length === 3 && s1B.narrative.includes(s1.employees[0].name));
  const loy0 = s1.employees[0].loyalty;
  shEv.buildChoices(s1).choices[0].apply(s1);
  check('thanking the returnee arms a 6-month shield', s1.flags.poachShieldMonths === 6 && s1.employees[0].loyalty === Math.min(100, loy0 + 10));
  check('an armed shield keeps the event from refiring', !shEv.when(s1));
  const rigged = { chance: (p) => p <= 0.3, int: () => 0, pick: (arr) => arr[0], next: () => 0.5 };
  const s2 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'SHLD002' });
  s2.mrr = 0; s2.rivals = [{ id: 'namou', name: 'نمو', aggression: 0.5, cash: 50000, pmf: 50, lastMove: '', steals: 0, relation: 0, founder: 'جاد', face: { seed: 6 } }];
  s2.employees = [genCandidate(rngFor(s2), 1, 1)]; s2.employees[0].loyalty = 12;
  s2.flags.poachShieldMonths = 3;
  const s2Tk = rivalsTurn(s2, rigged);
  check('shielded team sheds a poach attempt that would have succeeded', s2.employees.length === 1 && s2.employees[0].loyalty === 9 && !s2.defectors && s2.flags.poachShieldMonths === 2 && s2Tk.some(t => t.includes('ورشة العائد')));
  const s3 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'SHLD003' });
  s3.flags.poachShieldMonths = 1;
  const s3Tk = rivalsTurn(s3, rngFor(s3));
  check('the shield fades with a notice when it expires', s3.flags.poachShieldMonths === 0 && s3Tk.some(t => t.includes('أثر ورشة العائد')));
  const p5 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'PLBK001' });
  check('playbook needs a defector at a live rival', !pbEv.when(p5));
  p5.pmf = 50;
  p5.defectors = [{ id: 'e9', name: 'ليان', face: { seed: 2 }, role: 'eng', rivalId: p5.rivals[0].id, month: p5.month - 3, faced: 0 }];
  const p5B = pbEv.buildChoices(p5);
  check('playbook builds with rival and defector identity', p5B && p5B.rivalId === p5.rivals[0].id && p5B.defector.name === 'ليان' && p5B.choices.length === 3 && p5B.narrative.includes('ليان'));
  const rel0 = p5.rivals[0].relation || 0; const rpmf0 = p5.rivals[0].pmf;
  const p5res = p5B.choices[2].apply(p5);
  check('leaking to press costs both sides', p5res.reputation === -3 && (p5.rivals[0].relation || 0) === rel0 - 15 && p5.rivals[0].pmf === rpmf0 - 2);
  const p6 = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'PLBK002' });
  p6.pmf = 50; p6.defectors = [{ id: 'e9', name: 'ليان', face: { seed: 2 }, role: 'eng', rivalId: 'gone-rival', month: p6.month - 3, faced: 0 }];
  check('playbook dies with a bankrupt rival', !pbEv.when(p6));
}

// 5د4) ضغط المستثمرين والمجلس: أربعة أحداث ممولة فقط، بذاكرة مؤسس ونبرات
{
  const bg = CHAOS_EVENTS.find(e => e.id === 'living-board-growth');
  const im = CHAOS_EVENTS.find(e => e.id === 'living-investor-metrics');
  const bo = CHAOS_EVENTS.find(e => e.id === 'living-bridge-offer');
  const bh = CHAOS_EVENTS.find(e => e.id === 'living-board-hire');
  const mk = (code, over) => { const st = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: code }); st.employees.push(genCandidate(rngFor(st), 1, 1), genCandidate(rngFor(st), 2, 2)); Object.assign(st, over || {}); return st; };
  const unf = mk('BRD0001');
  check('board events need the funded flag', !bg.when(unf) && !im.when(unf) && !bh.when(unf));
  const f1 = mk('BRD0002', { flags: { funded: 1 } });
  check('board-growth builds 3 choices with a stressed actor tag', f1.flags.funded && bg.when(f1) && bg.buildChoices(f1).choices.length === 3 && bg.actorTags[0] === 'stress');
  const r1 = bg.buildChoices(f1).choices[0].apply(f1);
  check('refusing blitzscale leaves a founder memory', r1.morale === 1 && r1.reputation === -1 && (f1.founder.memory || []).some(e => tagOf(e) === 'resisted-blitzscale'));
  const f2 = mk('BRD0003', { flags: { funded: 1 } });
  const r2a = im.buildChoices(f2).choices[0].apply(f2);
  check('showing the ugly number pays reputation', r2a.reputation === 2 && (f2.founder.memory || []).some(e => tagOf(e) === 'showed-ugly-number'));
  const f3 = mk('BRD0004', { flags: { funded: 1 } });
  const r3a = im.buildChoices(f3).choices[2].apply(f3);
  check('painting the report leaves a mark', r3a.mental === -3 && (f3.founder.memory || []).some(e => tagOf(e) === 'painted-numbers'));
  const rich = mk('BRD0005', { flags: { funded: 1 }, cash: 900000, mrr: 50000 });
  check('bridge offer waits for a tight runway', !bo.when(rich));
  const tight = mk('BRD0006', { flags: { funded: 1 }, cash: 3000, mrr: 100 });
  check('bridge offer fires when the runway is short', bo.when(tight) && bo.buildChoices(tight).choices.length === 3);
  const r4 = bo.buildChoices(tight).choices[2].apply(tight);
  check('taking the bridge returns its price', r4.cash === 8000 && r4.reputation === -3);
  const f5 = mk('BRD0007', { flags: { funded: 1 } });
  check('board-hire carries the veteran actor', bh.actorTags[0] === 'early' && bh.when(f5));
  const r5 = bh.buildChoices(f5).choices[0].apply(f5);
  check('refusing the parachute hire is remembered', r5.reputation === -2 && r5.morale === 2 && (f5.founder.memory || []).some(e => tagOf(e) === 'kept-hiring-keys'));
  const solo = newGame({ founderName: 'هـ', companyName: 'د', backgroundId: 'corporate', seedCode: 'BRD0008' });
  solo.flags.funded = 1; solo.employees = [genCandidate(rngFor(solo), 1, 1)];
  check('board-hire waits for a real team', !bh.when(solo));
}

// 5ي) كلمة مع المنافس: العلاقة تدفأ تدريجيًا، والعدو المعلن يرد ببرود دون انهيار
{
  const rt1 = newGame({ founderName: 'و', companyName: 'م', backgroundId: 'corporate', seedCode: 'RTALK01' });
  rt1.rivals[0].relation = 25;
  const rel0 = rt1.rivals[0].relation;
  const ro1 = OUTCOMES.rival_talk.apply(rt1, rngFor(rt1));
  check('rival talk warms warm rival', rt1.rivals[0].relation > rel0 && !!ro1.narrative && ro1.severity === 'good');
  const rt2 = newGame({ founderName: 'و', companyName: 'م', backgroundId: 'corporate', seedCode: 'RTALK02' });
  rt2.rivals.forEach(r => { r.relation = -80; });
  const ro2 = OUTCOMES.rival_talk.apply(rt2, rngFor(rt2));
  check('declared-war rival refuses coldly, no crash', !!ro2 && ro2.severity === 'bad' && Number.isFinite(rt2.cash) && rt2.rivals.every(r => r.relation < 0));
  const rt3 = newGame({ founderName: 'و', companyName: 'م', backgroundId: 'corporate', seedCode: 'RTALK03' });
  rt3.rivals = [];
  const ro3 = OUTCOMES.rival_talk.apply(rt3, rngFor(rt3));
  check('rival talk handles empty market', !!ro3 && ro3.severity === 'bad');
  check('suggestion text classifies to rival_talk', classify('كلّم منافسًا على قهوة').intent === 'rival_talk');
}

// 5و) الكتب تخفف الأزمات
const mst = newGame({ founderName: 'م', companyName: 'ن', backgroundId: 'corporate', seedCode: 'MITIG01' });
mst.booksCollected.push('psychology-money');
const mit = mitigateWithBooks(mst, 'runway', { cash: -1000, mrr: -200, reputation: 3 });
check('book mitigation softens losses', mit.bookId === 'psychology-money' && mit.deltas.cash === -600 && mit.deltas.mrr === -120 && mit.deltas.reputation === 3);
const noMit = mitigateWithBooks(mst, 'marketing', { cash: -1000 });
check('no mitigation without matching book', noMit.bookId === null && noMit.deltas.cash === -1000);

// 5ز) المنافس يفلس ويخرج، ووافد جديد يدخل
import { rivalsTurn, rivalIdentity } from '../js/data/rivals.js';
const rst = newGame({ founderName: 'ر', companyName: 'ف', backgroundId: 'corporate', seedCode: 'RIVAL01' });
rst.rivals[0].cash = -100;
const before = rst.rivals.length;
const rTicker = rivalsTurn(rst, rngFor(rst));
check('bankrupt rival exits and entrant arrives', !rst.rivals.some(r => r.id === 'namou') && rst.rivals.length === before && rTicker.some(t => t.includes('إفلاس')));

// 6) مرشح يولد بحقول سليمة
const c = genCandidate(rngFor(state), 1, 1);
check('candidate fields', c.name && c.salary > 0 && c.skill >= 2 && c.skill <= 9 && c.face);

// 7) ردود فعل الفريق
import { teamReaction, INTENT_TONES, CRISIS_CHOICE_TONES, PATTERN_LINES } from '../js/data/reactions.js';
const rEmpty = newGame({ founderName: 'ف', companyName: 'ر', backgroundId: 'corporate', seedCode: 'REACT01' });
rEmpty.employees = [];
check('teamReaction null without employees', teamReaction(rEmpty, rngFor(rEmpty), 'honor') === null);
check('teamReaction null on unknown tone', teamReaction(state, rngFor(state), 'nope') === null);
const rFull = newGame({ founderName: 'ف', companyName: 'ر', backgroundId: 'corporate', seedCode: 'REACT02' });
rFull.employees.push(genCandidate(rngFor(rFull), 1, 1));
const rLine = teamReaction(rFull, rngFor(rFull), 'bold');
check('teamReaction returns line with employee name', typeof rLine === 'string' && rLine.includes(rFull.employees[0].name));
check('INTENT_TONES covers layoff', INTENT_TONES.layoff === 'harsh');
check('CRISIS_CHOICE_TONES covers karma', Array.isArray(CRISIS_CHOICE_TONES.karma) && CRISIS_CHOICE_TONES.karma.length === 2);
check('PATTERN_LINES covers harsh', typeof PATTERN_LINES.harsh === 'string');

// 8) أزمة الكرما بخيارين تحصد البذرة القذرة
const kst = newGame({ founderName: 'ك', companyName: 'ر', backgroundId: 'corporate', seedCode: 'KARMA01' });
kst.month = 8; kst.mrr = 2000;
OUTCOMES.dirty_trick.apply(kst, rngFor(kst));
check('karma event requires dirtySeed', !!CHAOS_EVENTS.find(e => e.id === 'karma' && e.needsFlag === 'dirtySeed' && e.choices));
const kRes = resolveCrisisChoice(kst, rngFor(kst), 'karma', 0);
check('karma choice 0 applies and clears seed', !!kRes && kst.flags.dirtySeed === 0 && kRes.deltas.reputation < 0);
const kst2 = newGame({ founderName: 'ك', companyName: 'ر', backgroundId: 'corporate', seedCode: 'KARMA02' });
kst2.month = 8; kst2.mrr = 2000; kst2.flags.dirtySeed = 2;
const kRes2 = resolveCrisisChoice(kst2, rngFor(kst2), 'karma', 1);
check('karma choice 1 applies scaled deltas', !!kRes2 && kRes2.deltas.reputation === -16 && kst2.flags.dirtySeed === 0);

// 9) تنويع الأزمات مع التكرار: seen flags و variants
const seenSt = newGame({ founderName: 'س', companyName: 'ن', backgroundId: 'corporate', seedCode: 'SEEN01' });
seenSt.month = 8; seenSt.mrr = 3000;
const rngSeen = rngFor(seenSt);
let sawChoice = false;
for (let i = 0; i < 40 && !sawChoice; i++) {
  const ev = rollChaos(seenSt, rngSeen);
  if (ev && ev.pending) { sawChoice = true; check('seen flag set on choice crisis', seenSt.flags[`seen:${ev.id}`] === 1); }
}
check('a pending crisis fired within 40 months', sawChoice);
const soSt = newGame({ founderName: 'ع', companyName: 'ط', backgroundId: 'corporate', seedCode: 'OUTAGE1' });
soSt.month = 8; soSt.mrr = 2000;
soSt.flags['seen:server-outage'] = 2; // كأن الأزمة ظهرت مرتين: الثانية تستخدم نسخة التكرار
const soRes = resolveCrisisChoice(soSt, rngFor(soSt), 'server-outage', 0);
check('server-outage repeat variant applies bigger compensation', !!soRes && soRes.deltas.reputation === 7);

// 10) عرض الاستحواذ: القبول يفتح نهاية الاستحواذ، والرفض يستفز المشتري
const boSt = newGame({ founderName: 'ب', companyName: 'ع', backgroundId: 'corporate', seedCode: 'BUYOUT1' });
boSt.month = 10; boSt.mrr = 3000; boSt.highestValuation = 3000000;
const boBuilt = CHAOS_EVENTS.find(e => e.id === 'buyout-offer').buildChoices(boSt, rngFor(boSt), 0);
check('buyout offer builds with price', !!boBuilt && boBuilt.narrative.includes('$'));
const boRes = resolveCrisisChoice(boSt, rngFor(boSt), 'buyout-offer', 0);
check('accepting buyout sets flag', !!boRes && boSt.flags.acceptedBuyout === 1);
check('accepted buyout yields acquired ending', checkEndings(boSt)?.type === 'acquired');
const boSt2 = newGame({ founderName: 'ب', companyName: 'ع', backgroundId: 'corporate', seedCode: 'BUYOUT2' });
boSt2.month = 10; boSt2.mrr = 3000; boSt2.highestValuation = 3000000;
const bo2 = resolveCrisisChoice(boSt2, rngFor(boSt2), 'buyout-offer', 1);
check('rejecting buyout angers strongest rival', !!bo2 && boSt2.rivals.some(r => r.retaliate > 0));
const boSt3 = newGame({ founderName: 'ب', companyName: 'ع', backgroundId: 'corporate', seedCode: 'BUYOUT3' });
boSt3.month = 10; boSt3.mrr = 3000;
check('buyout offer comes once', CHAOS_EVENTS.find(e => e.id === 'buyout-offer').buildChoices(boSt3, rngFor(boSt3), 1) === null);

// 11) تحالف المنافسين يضغط ثم يتفكك
const alSt = newGame({ founderName: 'ت', companyName: 'ح', backgroundId: 'corporate', seedCode: 'ALLY01' });
alSt.month = 10; alSt.mrr = 4000;
const alEv = CHAOS_EVENTS.find(e => e.id === 'rival-alliance');
const alD = alEv.apply(alSt);
check('alliance sets months and hits mrr', alSt.flags.allianceMonths === 3 && alD.mrr < 0);
const alBefore = alSt.mrr;
rivalsTurn(alSt, rngFor(alSt));
check('alliance decrements', alSt.flags.allianceMonths === 2);
for (let i = 0; i < 2; i++) rivalsTurn(alSt, rngFor(alSt));
check('alliance dissolves after 3 months', alSt.flags.allianceMonths === 0);

// 12) أزمات بثلاثة مسارات: الخيار الثالث يعمل
const fw = CHAOS_EVENTS.find(e => e.id === 'funding-winter');
check('funding-winter has 3 choices', fw.choices.length === 3);
const fwSt = newGame({ founderName: 'ش', companyName: 'ت', backgroundId: 'corporate', seedCode: 'WINTER1' });
fwSt.month = 8; fwSt.mrr = 2000;
const fwRes = resolveCrisisChoice(fwSt, rngFor(fwSt), 'funding-winter', 2);
check('funding-winter negotiate bridge adds cash', !!fwRes && fwRes.deltas.cash === 3000);
const so = CHAOS_EVENTS.find(e => e.id === 'server-outage');
check('server-outage has 3 choices', so.choices.length === 3);
const fs = CHAOS_EVENTS.find(e => e.id === 'final-storm');
check('final-storm is late-game with 3+ choices', fs.minMonth >= 18 && fs.choices.length >= 3);
const fsSt = newGame({ founderName: 'ع', companyName: 'ص', backgroundId: 'corporate', seedCode: 'STORM01' });
fsSt.month = 19; fsSt.mrr = 4000;
for (const idx of [0, 1, 2]) {
  const st = newGame({ founderName: 'ع', companyName: 'ص', backgroundId: 'corporate', seedCode: 'STORM01' });
  st.month = 19; st.mrr = 4000;
  check(`final-storm choice ${idx + 1} applies`, !!resolveCrisisChoice(st, rngFor(st), 'final-storm', idx));
}
const lq = CHAOS_EVENTS.find(e => e.id === 'legacy-question');
check('legacy-question is late-game with 2 choices', lq.minMonth >= 20 && lq.choices.length === 2);

// 13) خيارات مقيدة بسجل النبرة: لا تظهر قبل الحد، وتظهر بعده
const pgLow = newGame({ founderName: 'ن', companyName: 'بر', backgroundId: 'corporate', seedCode: 'GATE01' });
pgLow.month = 6; pgLow.employees.push(genCandidate(rngFor(pgLow), 1, 1));
pgLow.employees[0].ego = 80; // يضمن اختياره هدفًا للاصطياد
const poachEv = CHAOS_EVENTS.find(e => e.id === 'poach-attempt');
const builtLow = poachEv.buildChoices(pgLow, rngFor(pgLow), 0);
check('poach base choices = 3 incl gated', builtLow.choices.length === 3 && !!builtLow.choices[2].gate);
// rollChaos يرشح الخيار المقيد خارجًا عند نقص النبرة: نحاكي مباشرة
import { } from '../js/data/events.js';
function gatedVisible(st, choices) {
  return choices.filter(c => !c.gate || ((st.stats.tones || {})[c.gate.tone] || 0) >= c.gate.min);
}
check('gate hides honor option below threshold', gatedVisible(pgLow, builtLow.choices).length === 2);
pgLow.stats.tones = { honor: builtLow.choices[2].gate.min };
check('gate shows honor option at threshold', gatedVisible(pgLow, builtLow.choices).length === 3);
// الحسم عبر resolveCrisisChoice يحترم الترشيح: بعد رفع النبرة يصبح الخيار الثالث قابلاً
pgLow.flags.poachTarget = null;
const pgRes = resolveCrisisChoice(pgLow, rngFor(pgLow), 'poach-attempt', 2);
check('gated rally keeps employee and boosts morale', !!pgRes && pgRes.deltas.morale === 8 && pgLow.employees.length === 1);

// ---- جولة 4: خيارات مقيدة إضافية، سمعة القيادة، أجواء المراحل ----
import { leadershipProfile, CRISIS_CHOICE_TONES as CCT } from '../js/data/reactions.js';
import { setAmbientPhase, ambientPhaseName } from '../js/lib/sfx.js';
for (const id of ['new-taxes', 'own-data-breach', 'key-client-threat', 'currency-crash', 'final-storm', 'data-leak-scare']) {
  const ev = CHAOS_EVENTS.find(e => e.id === id);
  const gated = ev.choices.filter(c => c.gate);
  check(`${id}: choices>=3 and tone map covers all`, ev.choices.length >= 3 && (CCT[id] || []).length === ev.choices.length);
  check(`${id}: gated option is last (index-safe)`, gated.length <= 1 && (!gated.length || ev.choices[ev.choices.length - 1].gate));
}
for (const id of ['new-taxes', 'own-data-breach', 'key-client-threat', 'currency-crash', 'final-storm']) {
  const ev = CHAOS_EVENTS.find(e => e.id === id);
  const g = ev.choices[ev.choices.length - 1].gate;
  const lo = newGame({ founderName: 'ت', companyName: 'ش', backgroundId: 'dropout', seedCode: 'GATE01' });
  lo.month = 10; lo.stats.tones = {};
  check(`${id}: gated hidden at 0`, gatedVisible(lo, ev.choices).length === ev.choices.length - 1);
  lo.stats.tones = { [g.tone]: g.min };
  check(`${id}: gated shown at min`, gatedVisible(lo, ev.choices).length === ev.choices.length);
  const r = resolveCrisisChoice(lo, rngFor(lo), id, ev.choices.length - 1);
  check(`${id}: gated option resolves`, !!r && !!r.result);
}
const lpS = { stats: { tones: { honor: 4, cheap: 1 } } };
const lp = leadershipProfile(lpS);
check('leadership profile top=honor and lists open options', lp.top === 'honor' && lp.open.length >= 2 && lp.near.length === 0);
check('leadership profile null when few decisions', leadershipProfile({ stats: { tones: { honor: 1 } } }) === null);
setAmbientPhase(3); check('ambient early', ambientPhaseName() === 'early');
setAmbientPhase(12); check('ambient mid', ambientPhaseName() === 'mid');
setAmbientPhase(20); check('ambient late', ambientPhaseName() === 'late');

// ---- جولة 5: قاعدة المحتوى، البحث، ترقية الحفظ ----
import { buildContent } from '../tools/build-content.mjs';
import { validate } from '../tools/validate-content.mjs';
import { buildIndex, searchIndex, tokenize } from '../js/lib/search.js';
import { migrateState, CURRENT_SCHEMA } from '../js/engine/migrations.js';
const cont = buildContent();
check('content validates with zero errors', validate(cont).length === 0);
check('content index covers events+books+endings', cont.index.ids.length === cont.events.length + cont.books.length + cont.endings.length);
check('search finds breach event (Arabic normalization + ال prefix)', searchIndex(cont.index, 'ثغره').includes('event:own-data-breach'));
check('search AND semantics', searchIndex(cont.index, 'ضرائب المصلحه').includes('event:new-taxes') && searchIndex(cont.index, 'ضرائب زرافه').length === 0);
check('tokenizer strips diacritics', tokenize('الشَّرِكَة')[0] === 'شركه');
const oldSave = { month: 5, stats: { hired: 1, fired: 0 } };
const mig = migrateState(oldSave);
check('migration v1->current adds tones/flags/schemaVersion', mig.schemaVersion === CURRENT_SCHEMA && !!mig.stats.tones && !!mig.flags);
check('migration is idempotent', JSON.stringify(migrateState(JSON.parse(JSON.stringify(mig)))) === JSON.stringify(mig));
check('newer-schema saves are left untouched', migrateState({ schemaVersion: 99, a: 1 }).a === 1);
check('newGame stamps schemaVersion', newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout', seedCode: 'AAAAA1' }).schemaVersion === CURRENT_SCHEMA);

// ===== جولة 6: القصص، المدير، السحابة، عامل الخدمة =====
{
  const { STORY_EVENTS } = await import('../js/data/stories.js');
  const { resolveCrisisChoice } = await import('../js/data/events.js');
  const { createCloud, scoreEntry, runFingerprint } = await import('../js/engine/cloud.js');
  const { predictRisk, directorWeight } = await import('../js/engine/director.js');
  const { readFileSync } = await import('node:fs');
  check('story beats exist', STORY_EVENTS.length >= 18);
  let beatsOk = true;
  for (const ev of STORY_EVENTS) {
    const st = newGame({ founderName: 'اختبار', companyName: 'شركة', backgroundId: 'dropout', seedCode: 'AAAAAA' });
    st.employees.length || 0;
    const rng = rngFor(st);
    try {
      const built = ev.buildChoices ? ev.buildChoices(st, rng, []) : null;
      if (ev.buildChoices && built && built.choices) for (let i = 0; i < built.choices.length; i++) { /* بناء الخيارات سليم */ }
    } catch (e) { beatsOk = false; console.error(ev.id, e.message); }
  }
  check('story beats build without throwing', beatsOk);
  const model = JSON.parse(readFileSync(new URL('../content/risk-model.json', import.meta.url)));
  const st = newGame({ founderName: 'اختبار', companyName: 'شركة', backgroundId: 'dropout', seedCode: 'BBBBBB' });
  check('risk deterministic', predictRisk(st, model) === predictRisk(st, model) && predictRisk(st, model) >= 0 && predictRisk(st, model) <= 1);
  check('model holdout auc > 0.7', model.metrics.aucHoldout > 0.7);
  check('director weight bounded', directorWeight(st, { id: 'karma' }, model) > 0);
  const off = createCloud({ config: { apiKey: '', projectId: '' } });
  check('cloud disabled by default', !off.enabled && (await off.submitScore({})).reason === 'disabled');
  const calls = [];
  const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
  const mock = async (url, opt) => { calls.push(url); return { ok: true, status: 200, json: async () => url.includes('signUp') ? { localId: 'u1', idToken: 't', expiresIn: '3600' } : [{ document: { fields: { name: { stringValue: 'x' }, valuation: { integerValue: '5' } } } }] }; };
  const on = createCloud({ masterOn: true, config: { apiKey: 'k', projectId: 'p' }, fetchFn: mock, storage: mem }); // الاختبار للطبقة نفسها لا للعلم
  const fp = await runFingerprint(st);
  const e = scoreEntry(st, 'survivor', 'اسم', fp);
  check('fingerprint is sha256 hex', fp.length === 64 && e.fp === fp);
  const longRun = { ...st, month: 47 };
  check('scoreEntry keeps long runs (cap 60, not 24)', scoreEntry(longRun, 'survivor', 'x', fp).months === 47 && scoreEntry({ ...st, month: 99 }, 'survivor', 'x', fp).months === 60);
  check('mock submit ok', (await on.submitScore(e)).ok && calls.some(u => u.includes('/leaderboard/u1')));
  check('mock leaderboard parses', (await on.topScores())[0].valuation === 5);
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const before = sw.match(/VERSION = '(\w+)'/)[1];
  const { execFileSync } = await import('node:child_process');
  execFileSync('node', [new URL('../tools/build-sw.mjs', import.meta.url).pathname]);
  const after = readFileSync(new URL('../sw.js', import.meta.url), 'utf8').match(/VERSION = '(\w+)'/)[1];
  check('sw.js is fresh (run npm run build:sw)', before === after);
}

// ===== جولة 7: المهارات والمتجر =====
{
  const sk = await import('../js/data/skills.js');
  const { migrateState } = await import('../js/engine/migrations.js');
  const counts = { common: 0, rare: 0, unique: 0, legendary: 0 };
  const N = 20000;
  for (let i = 0; i < N; i++) counts[sk.skillById(sk.rollStartSkill('Q' + i)).tier]++;
  check('start odds near target', Math.abs(counts.common / N - 0.6) < 0.03 && Math.abs(counts.legendary / N - 0.02) < 0.01);
  check('start skill deterministic', sk.rollStartSkill('ABC123') === sk.rollStartSkill('ABC123'));
  const g = newGame({ founderName: 'اختبار', companyName: 'شركة', backgroundId: 'dropout', seedCode: 'CCCCCC' });
  check('new game has one skill', g.prog.skills.length === 1 && g.prog.startSkill === g.prog.skills[0]);
  const g2 = newGame({ founderName: 'اختبار', companyName: 'شركة', backgroundId: 'dropout', seedCode: 'CCCCCC' });
  check('skill does not disturb rng', g.rngState === g2.rngState);
  const old = { v: 1, seedCode: 'CCCCCC', month: 5, schemaVersion: 2, flags: {}, stats: { tones: {} }, booksCollected: [], decisionsLog: [] };
  const mig = migrateState(old);
  check('migration adds prog', mig && mig.prog && mig.prog.skills.length === 1 && mig.schemaVersion === CURRENT_SCHEMA);
  g.cash = 100000; g.prog.xp = 0;
  check('shop level gate', !sk.canBuy(g, 'skill', 'crisis-mgmt').ok);
  g.prog.xp = 2000;
  check('shop buys and charges', sk.buy(g, 'skill', 'crisis-mgmt').ok && g.cash === 100000 - sk.TIERS.unique.price);
  check('only one legendary', (sk.buy(g, 'skill', 'lean-ops'), !sk.canBuy(g, 'skill', 'enterprise-sales').ok));
  check('soften capped', sk.activeFx(g).soften <= 0.4);
  const d = sk.modifyDeltas(g, { cash: -1000 }, { crisis: true });
  check('crisis softens loss', d.cash > -1000);
}

// العواقب المؤجلة: قرار يعود بصدى يسمّيه بعد المهلة
{
  const { scheduleEcho, dueEchoes } = await import('../js/data/echoes.js');
  const g = newGame({ founderName: 'ص', companyName: 'ص', backgroundId: 'dropout', seedCode: 'ECHO01' });
  g.decisionsLog.push({ month: g.month, text: 'اعمل بلا نوم', intent: 'overwork', deltas: {} });
  scheduleEcho(g); scheduleEcho(g);
  check('echo scheduled once', g.echoes.length === 1);
  check('echo not due early', dueEchoes(g).length === 0);
  g.month += 2;
  const due = dueEchoes(g);
  check('echo fires after delay and names decision', due.length === 1 && due[0].line.includes('اعمل بلا نوم') && due[0].deltas.health < 0);
  check('echo queue cleared', g.echoes.length === 0);
}

// تقرير النهاية: القرار المتكرر يظهر مرة واحدة، بشهر أول حدوث له
{
  const { buildPostmortem } = await import('../js/data/endings.js');
  const st = newGame({ founderName: 'x', companyName: 'y', seed: 1 });
  st.month = 9;
  st.decisionsLog = [
    { month: 2, text: 'أطلق الميزة التي يطلبها العملاء', deltas: { cash: -1000, mrr: 50 } },
    { month: 5, text: 'أطلق الميزة التي يطلبها العملاء', deltas: { cash: -900, mrr: 40 } },
    { month: 6, text: 'أطلق الميزة التي يطلبها العملاء', deltas: { cash: -800, mrr: 30 } },
    { month: 3, text: 'وظّف مهندسًا أول', deltas: { cash: -4000 } },
  ];
  const pm = buildPostmortem(st, { title: 'الإفلاس', narrative: '', type: 'bankruptcy' }, '$1');
  const texts = pm.pivotal.map((p) => p.text);
  check('postmortem: لا قرار مكرر', new Set(texts).size === texts.length, texts.join(' | '));
  check('postmortem: القرار المتكرر بشهر أول حدوث', pm.pivotal.find((p) => p.text.includes('أطلق الميزة')).month === 2);
}

console.log(failures ? `\n${failures} FAILURES` : '\nALL PASS');
process.exit(failures ? 1 : 0);
