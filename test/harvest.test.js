// شاشة الحصاد: الدرجات 0-100، الترتيب ضمن النطاق، ولا NaN في الشهر الأول.
// لا jsdom في المشروع: وثيقة وهمية صغيرة تكفي لبناء العناصر.
const mkEl = (tag) => ({
  tag, className: '', children: [], style: {}, attrs: {}, _t: '', listeners: {},
  set textContent(v) { this._t = String(v); }, get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); },
  appendChild(c) { this.children.push(c); return c; },
  setAttribute(k, v) { this.attrs[k] = v; },
  addEventListener(t, f) { this.listeners[t] = f; },
});
globalThis.document = { createElement: mkEl };

const { renderHarvest, harvestScores, rankings } = await import('../js/ui/harvest.js');
const { newGame } = await import('../js/engine/state.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('FAIL', m); } };
const mk = (seed) => newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout', seedCode: seed });
const in100 = (s) => ['exit', 'impact', 'independence'].every((k) => Number.isFinite(s[k]) && s[k] >= 0 && s[k] <= 100);

// الشهر الأول: كله قرب الصفر، بلا انقسام على صفر
{
  const s = mk('HV1');
  const sc = harvestScores(s);
  ok(in100(sc), 'الشهر الأول: درجات صالحة ' + JSON.stringify(sc));
  const root = renderHarvest(s, {});
  ok(!/NaN|Infinity|undefined/.test(root.textContent), 'الشهر الأول: لا NaN في النص');
  ok(root.attrs.dir === 'rtl', 'RTL');
  ok(!/الحكم النهائي/.test(root.textContent), 'لا حكم نهائي أثناء اللعب');
}

// mrr = 0 والمدرج Infinity
{
  const s = mk('HV2'); s.mrr = 0; s.cash = 1e9; s.employees = [];
  const sc = harvestScores(s);
  ok(in100(sc), 'mrr=0: درجات صالحة');
  const z = mk('HV2'); z.mrr = 1e7; z.cash = 1e9; z.pmf = 500; z.reputation = 900; z.features = new Array(99).fill('f');
  ok(in100(harvestScores(z)), 'قيم ضخمة تبقى ≤100');
  const n = mk('HV2'); n.cash = -5e6; n.pmf = -20; n.reputation = -5;
  ok(in100(harvestScores(n)), 'قيم سالبة تبقى ≥0');
}

// الترتيب بين 1 و عدد المنافسين+1
{
  const s = mk('HV3');
  const total = 1 + s.rivals.length;
  const cases = [{ cash: 1e9, pmf: 100 }, { cash: -1e9, pmf: 0 }, { cash: 50000, pmf: 40 }];
  for (const c of cases) {
    Object.assign(s, c);
    const r = rankings(s);
    ok(r.length === 4, 'أربعة ترتيبات');
    ok(r.every((x) => x.myRank >= 1 && x.myRank <= total && Number.isFinite(x.myValue) && x.label), 'الترتيب ضمن النطاق ' + JSON.stringify(c));
  }
  s.cash = 1e9; s.pmf = 100;
  ok(rankings(s)[0].myRank === 1, 'الأغنى مركز 1');
  s.cash = -1e9; s.pmf = 0;
  ok(rankings(s)[0].myRank === total, 'الأفقر مركز أخير');
  s.rivals = [];
  ok(rankings(s).every((x) => x.myRank === 1), 'بلا منافسين: المركز 1');
}

// نهاية اللعبة: سطر حكم + onClose فقط
{
  const s = mk('HV4'); s.gameOver = true; s.month = 61;
  let closed = 0;
  const root = renderHarvest(s, { onClose: () => { closed++; } });
  ok(/الحكم النهائي/.test(root.textContent), 'نهاية اللعبة: سطر الحكم');
  const btn = root.children[root.children.length - 1];
  btn.listeners.click();
  ok(closed === 1, 'onClose يُستدعى');
  renderHarvest(s, undefined);
}

if (bad) { console.error(bad + ' فشل'); process.exit(1); }
console.log('harvest.test.js: كل الاختبارات نجحت');
