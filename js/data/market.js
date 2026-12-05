// V2 طور 11 (النصف الأول): سوق محلي حتمي يبني نفسه.
// لا خادم، لا شبكة، لا بيانات لاعبين: كل شيء يُحسب من بذرة اللعبة ورقم الشهر.
// لا يستهلك rng اللعبة إطلاقًا (مولّد مستقل)، حتى لا تتغير المعايرة القائمة.

import { companyNameFor } from './conames.js';

export const SEGMENTS = [
  { id: 'cafes', name: 'مقاهي ومطاعم صغيرة', size: 4200, pay: 35, growth: 12 },
  { id: 'shops', name: 'متاجر تجزئة', size: 6100, pay: 60, growth: 8 },
  { id: 'clinics', name: 'عيادات ومراكز طبية', size: 1800, pay: 120, growth: 20 },
  { id: 'agencies', name: 'وكالات ودور تصميم', size: 900, pay: 210, growth: 16 },
  { id: 'schools', name: 'مراكز تعليمية', size: 1400, pay: 90, growth: 10 },
];

const CO_NAMES = ['بيّاع', 'دفتر', 'كاشير بلس', 'ميزان', 'حسابك', 'فاتورة', 'رِبح', 'صندوق', 'مخزني', 'طلباتي', 'سوقي', 'خطوة', 'أساس', 'مدار'];
const FOUNDER_NAMES = ['هدى', 'كريم', 'منى', 'طارق', 'سلمى', 'أنس', 'ليلى', 'زياد', 'نور', 'حسن', 'ريم', 'خالد', 'أمل', 'باسل'];

function hashStr(s) {
  let h = 2166136261;
  const t = String(s || 'DVOS');
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function lcg(seed) {
  let s = seed >>> 0;
  return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

export function marketSeed(state) {
  return hashStr((state && state.seedCode ? state.seedCode : 'DVOS') + ':' + ((state && state.month) || 1));
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// حصة اللاعب من السوق: من ملاءمة المنتج والإيراد. قراءة فقط في هذا النصف.
export function playerShare(state) {
  const pmf = Math.max(0, Math.min(100, state.pmf || 0));
  const mrr = Math.max(0, state.mrr || 0);
  return Math.min(0.42, (pmf / 100) * 0.24 + Math.min(0.18, mrr / 70000));
}

// مولّد أسماء منفصل: الاسم لا يسحب من مولّد أرقام السوق، فتبقى أرقام السوق كما هي.
// العدّاد القديم وحالة الأسماء لكل سوق على حدة (لا على مستوى الوحدة)،
// وإلا تسرّبت الحالة بين سوقين في نفس العملية وتغيّرت الأرقام.
function makeCompetitor(r, id, taken, tag, legacyPool) {
  // عدد السحوب من مولّد السوق يجب أن يبقى كما كان بالضبط، وإلا تغيّرت أرقام السوق كلها.
  // لذلك نُبقي حلقة العدّ على المخزون القديم (CO_NAMES) كما هي، ونأخذ الاسم المعروض من المولّد الجديد.
  const pool = legacyPool || [];
  let legacy = CO_NAMES[0], tries = 0;
  do { legacy = CO_NAMES[Math.floor(r() * CO_NAMES.length)]; tries += 1; } while (pool.indexOf(legacy) >= 0 && tries < 40);
  pool.push(legacy);
  const name = companyNameFor(String(tag || 'DVOS') + ':' + id, taken);
  const seg = SEGMENTS[Math.floor(r() * SEGMENTS.length)];
  const cash0 = Math.round(20000 + r() * 200000);
  const share0 = 0.03 + r() * 0.06;
  return {
    id: 'c' + id,
    name,
    founder: FOUNDER_NAMES[Math.floor(r() * FOUNDER_NAMES.length)],
    segment: seg.id,
    share: share0,
    price: Math.round(seg.pay * (0.7 + r() * 0.9)),
    quality: 30 + Math.floor(r() * 50),
    cash: cash0,
    alive: true,
    months: 0,
    lastMove: 0,
    note: '',
    stance: 'neutral', // صديق/محايد/عدو: تتغير بالأفعال لا بالعشوائية
    // الفئة من رأس مالها: كبيرة/متوسطة/ناشئة تظهر من الشهر الأول ولا تمسّ حساب الإيراد.
    tier: (share0 >= 0.12 || cash0 >= 250000) ? 'big' : ((share0 >= 0.06 || cash0 >= 90000) ? 'mid' : 'startup'),
  };
}

export function initMarket(state) {
  if (state.market && state.market.competitors && state.market.competitors.length) return state.market;
  const r = lcg(hashStr(state.seedCode || 'DVOS'));
  const n = 10 + Math.floor(r() * 5);
  const comps = [];
  const taken = [];
  const legacyPool = [];
  const nameTag = String(state.seedCode || 'DVOS');
  for (let i = 0; i < n; i++) { const c = makeCompetitor(r, i, taken, nameTag, legacyPool); taken.push(c.name); comps.push(c); }
  state.market = { competitors: comps, month: state.month || 1, births: 0, deaths: 0, nextId: n, playerShare: playerShare(state), legacyPool, nameTag };
  return state.market;
}

export function segmentById(id) {
  for (const s of SEGMENTS) if (s.id === id) return s;
  return SEGMENTS[0];
}

// خطوة شهر: جودة تنجرف، سعر ينجرف، حصة تتحرك، من يخرج يُستبدل. حتمية تمامًا.
export function tickMarket(state) {
  const m = initMarket(state);
  const r = lcg(marketSeed(state));
  const before = {};
  for (const c of m.competitors) before[c.id] = c.share;

  for (const c of m.competitors) {
    if (!c.alive) continue;
    const seg = segmentById(c.segment);
    c.months += 1;
    c.quality = Math.max(5, Math.min(98, c.quality + (r() * 6 - 2.2)));
    c.price = Math.max(5, Math.round(c.price * (0.97 + r() * 0.08)));
    c.cash = Math.max(0, c.cash + Math.round((c.share * 400000 * (seg.pay / 60)) / 100 - 3000 - c.quality * 20));
    const pull = ((c.quality - 45) / 100 - (c.price - seg.pay) / (seg.pay * 2)) * 0.012;
    c.share = clamp01(c.share + pull + (r() * 0.004 - 0.002));
    // الحركة تُقاس قبل التطبيع، وإلا محاها إعادة القياس الجماعي.
    c.lastMoveRaw = c.share - (before[c.id] || 0);
    // الفئة: الحصة أو رأس المال، حتى لا تُقرأ «كبيرة» على شركة حصتها 4%.
    c.tier = (c.share >= 0.12 || c.cash >= 250000) ? 'big' : ((c.share >= 0.06 || c.cash >= 90000) ? 'mid' : 'startup');
    if (c.cash <= 0 || c.share < 0.006) { c.alive = false; c.note = c.cash <= 0 ? 'نفد رأس مالها' : 'ذابت حصتها'; c.share = 0; }
  }

  let notable = '';
  const dead = m.competitors.filter((c) => !c.alive && !c.replaced);
  for (const c of dead) {
    m.deaths += 1; c.replaced = true;
    notable = `«${c.name}» خرج من السوق: ${c.note}.`;
  }
  // السوق يتقلص ويتوسع: يُعوَّض النقص حتى الأرضية، ووافد جديد يظهر أحيانًا مع نمو الشرائح.
  const FLOOR = 8, CAP = 16;
  const aliveNow = () => m.competitors.filter((x) => x.alive).length;
  let entrants = 0;
  while (aliveNow() < FLOOR) {
    const taken = m.competitors.map((x) => x.name);
    const fresh = makeCompetitor(r, m.nextId++, taken, m.nameTag, m.legacyPool);
    fresh.share = 0.03 + r() * 0.03;
    m.competitors.push(fresh); entrants += 1;
    if (!notable) notable = `دخل «${fresh.name}» السوق بمنتج في ${segmentById(fresh.segment).name}.`;
  }
  if (aliveNow() < CAP && r() < 0.1) {
    const taken = m.competitors.map((x) => x.name);
    const fresh = makeCompetitor(r, m.nextId++, taken, m.nameTag, m.legacyPool);
    fresh.share = 0.02 + r() * 0.03;
    m.competitors.push(fresh); entrants += 1;
    if (!notable) notable = `وافد جديد: «${fresh.name}» في ${segmentById(fresh.segment).name}.`;
  }
  m.births += entrants;

  // مكافأة الحصة المكتسبة بالأفعال تتلاشى 10% شهريًا: الشراء يبقى أثرًا، ولا يتراكم للأبد.
  m.shareBoost = Math.max(0, Math.min(0.24, (m.shareBoost || 0) * 0.9));
  const alive = m.competitors.filter((c) => c.alive);
  const ps = playerShare(state) + m.shareBoost;
  let total = ps;
  for (const c of alive) total += c.share;
  if (total > 0) { for (const c of alive) c.share = c.share / total; state.market.playerShare = ps / total; }
  else state.market.playerShare = 0;

  let top = null, topGain = 0;
  for (const c of alive) {
    const gain = c.lastMoveRaw || 0;
    c.lastMove = gain;
    if (gain > topGain) { topGain = gain; top = c; }
  }
  if (!notable && top && topGain > 0.012) notable = `«${top.name}» كسب أكبر حصة هذا الشهر (${Math.round(topGain * 100)} نقطة).`;

  m.month = state.month || m.month;
  m.alive = alive.length;
  return { line: notable, notable: !!notable, deaths: dead.length, births: dead.length, alive: alive.length };
}

// لقطة للعرض: مرتّبة بالحصة، مع اسم الشريحة ونسبة الحصة.
export function marketSnapshot(state) {
  const m = initMarket(state);
  const rows = m.competitors.filter((c) => c.alive).map((c) => ({
    id: c.id, name: c.name, founder: c.founder, segment: segmentById(c.segment).name,
    share: Math.round(c.share * 1000) / 10, price: c.price, quality: Math.round(c.quality),
    move: Math.round((c.lastMove || 0) * 1000) / 10, months: c.months,
    // السيولة تُمرَّر لأن الواجهة تقارنها: بلا هذا الحقل تعرض المقارنة $0 كذبًا
    cash: Math.round(Number(c.cash) || 0),
    tier: c.tier || 'startup', stance: c.stance || 'neutral',
  }));
  rows.sort((a, b) => b.share - a.share);
  return { playerShare: Math.round((m.playerShare || 0) * 1000) / 10, rows, alive: rows.length, deaths: m.deaths, births: m.births };
}

// V2 طور 11 (النصف الثالث): أفعال على المنافسين — بضغطة، بكلفة معلنة، ومرة واحدة لكل منافس في الشهر.
// لا rng: النجاح محسوب من حالة الشركة، حتى لا يتغير مجرى العشوائية المحايرة.
export const COMP_ACTIONS = [
  {
    id: 'copy',
    label: 'انسخ ميزتهم',
    tags: 'pmf↑ techDebt↑ cash↓',
    cost: (s, c) => 600 + Math.round(c.quality * 12),
    why: (s, c) => (c.quality > 60 ? '' : 'جودتهم متوسطة: لا شيء يستحق النسخ'),
    apply: (s, c) => { const m = initMarket(s); m.shareBoost = Math.min(0.24, (m.shareBoost || 0) + 0.016); c.stance = 'hostile';
      return { deltas: { cash: -(600 + Math.round(c.quality * 12)), pmf: 2, techDebt: 3 }, severity: 'neutral',
      narrative: `فكّكت ما يفعله «${c.name}» وأعدت بناءه في منتجك. صار عندك ما عندهم، وصار عندك دين تقني جديد.` }; },
  },
  {
    id: 'undercut',
    label: 'سعّر أرخص منهم',
    tags: 'mrr↓ pmf↑ cash↓',
    cost: () => 500,
    why: (s, c) => (c.price > 60 ? '' : 'سعرهم منخفض أصلًا: التسعير تحته انتحار'),
    apply: (s, c) => { const m = initMarket(s); m.shareBoost = Math.min(0.24, (m.shareBoost || 0) + 0.025); c.stance = 'hostile'; c.share = Math.max(0.004, c.share - 0.008);
      return { deltas: { cash: -500, mrr: -80, pmf: 1 }, severity: 'neutral',
        narrative: `نزلت تحت سعر «${c.name}» بعشرة بالمئة. أخذت منهم عملاء، وأخذت من نفسك هامشًا.` }; },
  },
  {
    id: 'partner',
    label: 'اعرض شراكة',
    tags: 'mrr↑ reputation↑ cash↓',
    cost: () => 1200,
    why: () => '',
    apply: (s, c) => {
      const ok = (s.reputation || 0) >= 20;
      if (ok) { const m = initMarket(s); m.shareBoost = Math.min(0.24, (m.shareBoost || 0) + 0.020); c.stance = 'friendly'; c.share = Math.max(0.004, c.share - 0.004);
        return { deltas: { cash: -1200, mrr: 150, reputation: 2 }, severity: 'good',
          narrative: `«${c.name}» قبلت التكامل. عملاؤهم صاروا يرون اسمك داخل منتجهم، وهذا أرخص من أي إعلان.` }; }
      c.stance = 'hostile';
      return { deltas: { cash: -1200, reputation: -1 }, severity: 'bad',
        narrative: `«${c.name}» قرأت عرضك ولم تجب. سمعتك لم تكن كافية بعد، والمكالمة كلّفتك وقتًا ومالًا.` };
    },
  },
];

// سعر الاستحواذ من الحصة لا من رقم ثابت: نقدّر إيراد السوق السنوي من حصتك أنت،
// ثم نضرب حصة الهدف فيه، ثم نضيف مضاعفًا بحسب جودة الشركة (1.45 إلى 1.7).
// الحدود (50 ألف إلى 20 مليون) تمنع أن يتحول السعر إلى رقم فلكي حين تكون حصتك صغيرة جدًا.
export function acquirePrice(state, c) {
  // السعر من حجمك أنت أولًا: ثلاث سنوات من إيرادك السنوي، مضروبة في نسبة حجم الهدف إلى حجمك.
  // (النسخة الأولى قدّرت إيراد السوق من حصتك، فأنتجت أسعارًا بعشرات الملايين لا يملكها لاعب في الشهر 14.)
  // الحصة تصل من مصدرين: كسر (0.089) من كائن السوق، أو نسبة (8.9) من لقطة السوق التي تعرضها الواجهة.
  // بلا التوحيد هنا كان السعر المعروض يتضخم مئة مرة عن السعر الذي يُخصم فعلًا.
  const norm = (v) => (v > 1 ? v / 100 : v);
  const ps = Math.max(0.02, norm(playerShare(state)));
  const base = Math.max(20000, (state.mrr || 0) * 12 * 3);
  const ratio = Math.max(0.05, norm(c.share) / ps);
  const mult = 1.2 + (c.quality || 5) / 20;
  const price = base * ratio * (mult / 2);
  return Math.max(500, Math.min(20000000, Math.round(price / 100) * 100));
}

// V2 طور 12: الاستحواذ — تبتلع منافسًا فتدخل حصته إليك ويختفي من السوق.
// السعر من حصته وجودته؛ والشرط: سيولة كافية وعلاقة ليست عداءً صريحًا (العدو لا يبيع لك).
// الرفض له كلفة: أتعاب مستشارين وسمعة، والهدف يصبح عدوًا صريحًا بعد أن رُفض عرضك أمام السوق.
COMP_ACTIONS.push({
  id: 'acquire',
  label: 'استحوذ على الشركة',
  tags: 'cash↓↓ mrr↑',
  cost: (s, c) => acquirePrice(s, c),
  why: (s, c) => {
    if (c.stance === 'hostile') return 'عدوّ لك: لن يبيع — وأي عرض يكلّفك أتعابًا وسمعة';
    if (c.tier === 'big') return 'كبيرة جدًا على استحواذك الآن';
    return '';
  },
  apply: (s, c) => {
    const price = acquirePrice(s, c);
    // القبول ليس مضمونًا: صديق يقبل بخصم، وغريب بسمعة أقل من 25 يرفض ويكلّفك أتعابًا.
    const rep = s.reputation || 0;
    if (c.stance !== 'friendly' && rep < 25) {
      const fee = Math.max(200, Math.round((price * 0.02) / 100) * 100);
      c.stance = 'hostile';
      return { deltas: { cash: -fee, reputation: -1 }, severity: 'bad',
        narrative: `رفضت «${c.name}» عرضك: سمعة ${rep} لا تكفي ليجلس معك على طاولة. الأتعاب (${fee}$) خرجت، والرفض انتشر، وصارت عدوًا صريحًا.` };
    }
    const m = initMarket(s);
    const gained = Math.round(c.share * 5000) / 10000;
    m.shareBoost = Math.min(0.24, (m.shareBoost || 0) + gained);
    c.share = 0; c.alive = false; c.note = 'استحوذت عليها'; c.replaced = true;
    m.deaths += 1;
    const finalPrice = c.stance === 'friendly' ? Math.round((price * 0.9) / 100) * 100 : price;
    return { deltas: { cash: -finalPrice, reputation: 2 }, severity: 'good',
      narrative: `وقّعت شراء «${c.name}» بـ${finalPrice}$. فريقها وأرقامها صارت لك، وخرج اسم من السوق إلى الأبد.` };
  },
});

export function compActionById(id) {
  for (const a of COMP_ACTIONS) if (a.id === id) return a;
  return null;
}

// يطبّق الفعل إن كان مسموحًا. يعيد null إن رُفض، وإلا نتيجة الفعل.
export function applyMarketAction(state, compId, actionId) {
  const m = initMarket(state);
  const c = m.competitors.find((x) => x.id === compId && x.alive);
  const a = compActionById(actionId);
  if (!c || !a) return null;
  state.flags = state.flags || {};
  state.flags.marketAct = state.flags.marketAct || {};
  const used = state.flags.marketAct[compId];
  if (used === state.month) return null;
  const cost = a.cost(state, c);
  if ((state.cash || 0) < cost) return null;
  const blocked = a.why(state, c);
  if (blocked) {
    // محاولة استحواذ مرفوضة: أتعاب 2% من السعر (200$ على الأقل) وسمعة ناقصة، والهدف يصير عدوًا.
    if (a.id === 'acquire') {
      const fee = Math.max(200, Math.round((cost * 0.02) / 100) * 100);
      c.stance = 'hostile';
      state.flags.marketAct[compId] = state.month;
      return { deltas: { cash: -fee, reputation: -1 }, severity: 'bad',
        narrative: `رفضت «${c.name}» عرضك. الأتعاب خرجت من خزينتك (${fee}$)، والرفض انتشر: من رُفض عرضه أمام السوق يصير عدوًا، وسعره في المرة القادمة أعلى.` };
    }
    return null;
  }
  const res = a.apply(state, c);
  state.flags.marketAct[compId] = state.month;
  return res;
}

// ما هو متاح الآن لكل منافس (للعرض فقط): الكلفة والسبب إن كان ممنوعًا.
export function actionState(state, c) {
  const m = state.flags && state.flags.marketAct ? state.flags.marketAct[c.id] : 0;
  const used = m === state.month;
  return COMP_ACTIONS.map((a) => {
    const cost = a.cost(state, c);
    const why = used ? 'استُخدم هذا الشهر' : (a.why(state, c) || ((state.cash || 0) < cost ? 'السيولة لا تكفي' : ''));
    return { id: a.id, label: a.label, tags: a.tags, cost, disabled: !!why, why, enemy: c.stance === 'hostile' };
  });
}

// V2 طور 12 (الاتجاه الثاني): شركة أكبر تريد أن تلتهمك.
// لا rng: الشروط من حالة الشركة، فتكون حتمية وقابلة للقياس.
export function takeoverOffer(state) {
  const m = initMarket(state);
  if (state.flags && state.flags.acceptedBuyout) return null;
  if ((state.month || 1) < 6) return null;
  if (state.flags && state.flags.buyoutAskedMonth && state.month - state.flags.buyoutAskedMonth < 6) return null;
  const ps = playerShare(state);
  const mine = Math.max(0.01, ps);
  const bigs = m.competitors.filter((c) => c.alive && c.share >= mine * 3 && c.share >= 0.09);
  if (!bigs.length) return null;
  const weak = mine < 0.05 || (state.cash || 0) < 4000;
  if (!weak) return null;
  const c = bigs.sort((a, b) => b.share - a.share)[0];
  const price = Math.round(((state.mrr || 0) * 18 + (state.cash || 0) + (state.pmf || 0) * 900) / 100) * 100;
  return { id: c.id, name: c.name, share: Math.round(c.share * 1000) / 10, price: Math.max(2000, price) };
}

// قرار اللاعب في العرض: بيع (نهاية الاستحواذ)، رفض (سمعة وعقل)، أو مفاوضة (تنجح بسمعة 30+).
export function resolveTakeover(state, choice, offer) {
  const o = offer || takeoverOffer(state);
  if (!o) return null;
  state.flags = state.flags || {};
  state.flags.buyoutAskedMonth = state.month;
  if (choice === 'sell') {
    state.cash = (state.cash || 0) + o.price;
    state.flags.acceptedBuyout = true;
    return { ok: true, sold: true, price: o.price, line: `وقّعت البيع لـ«${o.name}» بـ${o.price}$. الشركة ليست لك بعد الآن، والنهاية تُحسب استحواذًا.` };
  }
  if (choice === 'counter') {
    if ((state.reputation || 0) >= 30) {
      const better = Math.round(o.price * 1.25 / 100) * 100;
      state.cash = (state.cash || 0) + better;
      state.flags.acceptedBuyout = true;
      return { ok: true, sold: true, price: better, line: `فاوضت فرفعوا العرض إلى ${better}$. وقعت.` };
    }
    state.reputation = Math.max(0, (state.reputation || 0) - 1);
    return { ok: true, sold: false, line: 'طلبت أكثر فسحبوا العرض. سمعة أقل من 30 لا تفاوض.' };
  }
  state.reputation = Math.max(0, (state.reputation || 0) - 2);
  state.mental = Math.max(1, (state.mental || 0) - 6);
  return { ok: true, sold: false, line: `رفضت «${o.name}». سمعتك دفعت الثمن، والضغط سيبقى.` };
}
