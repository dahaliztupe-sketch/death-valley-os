// V2 طور 11: السوق المحلي الحتمي — بذرة واحدة تعطي سوقًا واحدًا، ولا يمس اقتصاد اللاعب.
import { initMarket, tickMarket, marketSnapshot, playerShare, SEGMENTS, applyMarketAction, actionState, COMP_ACTIONS } from '../js/data/market.js';
import { newGame } from '../js/engine/state.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('FAIL', m); } };

const mk = (seed) => newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout', seedCode: seed });

{
  const s = mk('ALPHA');
  const m = initMarket(s);
  ok(m.competitors.length >= 10 && m.competitors.length <= 14, 'عدد المنافسين 10-14: ' + m.competitors.length);
  const names = new Set(m.competitors.map((c) => c.name));
  ok(names.size === m.competitors.length, 'أسماء المنافسين فريدة');
  ok(m.competitors.every((c) => c.share > 0 && SEGMENTS.some((x) => x.id === c.segment)), 'كل منافس بشريحة وحصة');
  const snap = marketSnapshot(s);
  ok(snap.rows.length > 0 && snap.rows.every((r) => Number.isFinite(r.cash) && r.cash >= 0), 'صف السوق يحمل سيولة المنافس');
  const byId = new Map(m.competitors.map((c) => [c.id, c]));
  ok(snap.rows.every((r) => byId.has(r.id) && r.cash === Math.round(byId.get(r.id).cash)), 'السيولة في الصف هي سيولة المحرّك لا رقم آخر');
}

// الحتمية: نفس البذرة ونفس الشهر تعطيان نفس اللقطة مرتين
{
  const a = mk('BETA'), b = mk('BETA');
  for (let i = 1; i <= 12; i++) { a.month = i; b.month = i; a.pmf = b.pmf = 40; a.mrr = b.mrr = 500; tickMarket(a); tickMarket(b); }
  const A = JSON.stringify(marketSnapshot(a)), B = JSON.stringify(marketSnapshot(b));
  ok(A === B, 'حتمية: نفس البذرة ⇒ نفس السوق');
  const c = mk('GAMMA');
  for (let i = 1; i <= 12; i++) { c.month = i; c.pmf = 40; c.mrr = 500; tickMarket(c); }
  ok(JSON.stringify(marketSnapshot(c)) !== A, 'بذرة مختلفة ⇒ سوق مختلف');
}

// 24 شهرًا: السوق يبقى حيًّا، يولد ويموت، والحصص تبقى مجموع 1
{
  const s = mk('DELTA');
  s.pmf = 45; s.mrr = 900;
  let deaths = 0, births = 0;
  for (let i = 1; i <= 24; i++) {
    s.month = i;
    const r = tickMarket(s);
    deaths += r.deaths; births += r.births;
    const snap = marketSnapshot(s);
    ok(snap.alive >= 8 && snap.alive <= 20, 'عدد الأحياء معقول في الشهر ' + i + ': ' + snap.alive);
    const total = snap.rows.reduce((a, x) => a + x.share, 0) + snap.playerShare;
    ok(Math.abs(total - 100) < 1.5, 'مجموع الحصص 100% في الشهر ' + i + ' (' + total + ')');
  }
  ok(deaths > 0 && births > 0, 'دخل وخروج خلال 24 شهرًا: ' + deaths + '/' + births);
}

// لا يمس اقتصاد اللاعب
{
  const s = mk('EPS');
  s.month = 6;
  const before = { cash: s.cash, mrr: s.mrr, pmf: s.pmf, techDebt: s.techDebt, health: s.health, mental: s.mental };
  tickMarket(s);
  ok(s.cash === before.cash && s.mrr === before.mrr && s.pmf === before.pmf && s.techDebt === before.techDebt, 'السوق لا يغيّر أرقام اللاعب');
  ok(s.health === before.health && s.mental === before.mental, 'السوق لا يغيّر الصحة أو الذهن');
}

// حصة اللاعب ترتفع مع ملاءمة المنتج والإيراد، ومحدودة
{
  const s = mk('ZETA');
  s.pmf = 0; s.mrr = 0; const low = playerShare(s);
  s.pmf = 80; s.mrr = 5000; const high = playerShare(s);
  ok(high > low, 'الحصة ترتفع مع PMF والإيراد');
  ok(high <= 0.42, 'الحصة محدودة بسقف');
}

// أفعال المنافسين: كلفة معلنة، رفض بلا سيولة، ومرة واحدة في الشهر
{
  const s = mk('ETA');
  s.month = 4; s.cash = 50000; s.reputation = 40;
  const m = initMarket(s);
  const c = m.competitors.find((x) => x.alive);
  const st = actionState(s, c);
  ok(st.length === COMP_ACTIONS.length, 'ثلاثة أفعال لكل منافس');
  ok(st.every((a) => a.cost > 0), 'لكل فعل كلفة معلنة');
  const r1 = applyMarketAction(s, c.id, 'partner');
  ok(r1 && typeof r1.narrative === 'string', 'الشراكة تُطبّق بسمعة كافية');
  ok(s.flags.marketAct[c.id] === s.month, 'الفعل مسجّل لهذا الشهر');
  ok(applyMarketAction(s, c.id, 'partner') === null, 'لا يتكرر الفعل في نفس الشهر');
  const poor = mk('THETA'); poor.month = 5; poor.cash = 10;
  const m2 = initMarket(poor); const c2 = m2.competitors.find((x) => x.alive);
  ok(applyMarketAction(poor, c2.id, 'undercut') === null, 'لا فعل بلا سيولة');
  const weak = mk('IOTA'); weak.month = 6; weak.cash = 50000;
  const m3 = initMarket(weak);
  const low = m3.competitors.find((x) => x.quality <= 60);
  if (low) ok(applyMarketAction(weak, low.id, 'copy') === null, 'لا نسخ من جودة متوسطة');
}
if (bad) process.exit(1);
console.log('market ok');
