// شاشة البطاقات: قرار واحد لكل شاشة (على نسق Reigns)، سحب أو لمس، مع إحساس لمسي.
import { el, qs, fmtMoney } from '../lib/dom.js';
import { sfx } from '../lib/sfx.js';
import { computeRunway } from '../engine/state.js';
import { portraitHTML } from '../data/employees.js';
import { SUGGESTIONS } from '../data/decisions.js';

const OPTS = {
  launch_feature: ['أطلق الميزة المطلوبة', 0, '🚀'], marketing: ['احرق ميزانية على التسويق', 1, '📣'],
  refactor: ['سدّد الدين التقني', 2, '🧹'], overwork: ['اعمل بلا نوم', 3, '☕'],
  raise_prices: ['ارفع الأسعار', 4, '💲'], cut_costs: ['اقطع كل صرف زائد', 5, '✂️'],
  pivot: ['انعطف لسوق جديد', 6, '↪️'], sales_push: ['20 مكالمة مبيعات بنفسك', 7, '📞'],
  dirty_trick: ['العبها قذرة', 8, '🃏'], rest: ['أسبوع راحة', 9, '🛌'],
  layoff: ['سرّح أضعف حلقة', 10, '🪓'], partnership: ['اعقد شراكة كبرى', 11, '🤝'],
  focus_retention: ['ركّز على العملاء الحاليين', 12, '🫶'], fundraise: ['اطلب جولة تمويل', 13, '🏦'],
};

function scoreOpts(s) {
  const rw = computeRunway(s), emp = (s.employees || []).length;
  const sc = {
    rest: Math.max(0, 60 - s.mental) + Math.max(0, 60 - s.health), refactor: s.techDebt - 40,
    fundraise: rw < 4 ? 50 : 0, cut_costs: rw < 3 ? 45 : 0, sales_push: s.mrr < 2000 ? 30 : 10,
    launch_feature: s.pmf < 50 ? 35 : 15, marketing: s.cash > 8000 ? 20 : 0, focus_retention: s.mrr > 3000 ? 25 : 5,
    raise_prices: s.mrr > 1500 ? 15 : 5, partnership: 10, pivot: s.pmf < 25 ? 30 : 0, overwork: 8, dirty_trick: 6,
    layoff: emp > 2 && rw < 3 ? 30 : 0,
  };
  const keys = Object.keys(sc), k = s.month || 1;
  return keys.map((x, i) => [x, sc[x] + ((i * 7 + k * 13) % 11)]).sort((a, b) => b[1] - a[1]).map(a => a[0]);
}

let api = null, S = null, queue = [], busy = false, root = null, drawer = null, last = null;
const vib = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch { /* ignore */ } };

export function cardModeOn() { return document.body.classList.contains('card-mode'); }

// اعتراض سطور الطرفية وتحويلها إلى «لقطات» تُعرض واحدة تلو الأخرى
export function sinkLine(text, cls) {
  if (!busy) return;
  if (cls === 'term-user' || text.startsWith('—') || text.startsWith('الأزمة تنتظر')) return;
  if (cls === 'term-delta') { const q = queue[queue.length - 1]; if (q) q.deltas = (q.deltas ? q.deltas + ' | ' : '') + text; return; }
  const q = queue[queue.length - 1];
  const merge = q && q.cls === cls && (cls === 'term-sys' || cls === 'term-good');
  if (merge) q.text += '\n' + text; else queue.push({ text, cls });
}

export function initCards(opts) {
  api = opts; S = opts.getState;
  document.body.classList.add('card-mode');
  root = el('section', 'card-screen'); root.id = 'card-screen';
  root.setAttribute('aria-live', 'polite');
  drawer = el('div', 'drawer'); drawer.id = 'drawer'; drawer.setAttribute('aria-hidden', 'true');
  const bar = el('div', 'card-bar');
  const open = el('button', 'bar-btn', '☰ الشركة'); open.type = 'button';
  open.addEventListener('click', () => { sfx.click(); vib(8); toggleDrawer(true); });
  const mus = qs('#music-btn'); if (mus) bar.append(mus);
  bar.append(open);
  const head = el('div', 'drawer-head');
  const close = el('button', 'bar-btn', '✕ إغلاق'); close.type = 'button';
  close.addEventListener('click', () => { sfx.click(); toggleDrawer(false); });
  head.append(close);
  const tabs = qs('nav.tabs'); const body = el('div', 'drawer-body');
  drawer.append(head, tabs);
  for (const p of document.querySelectorAll('.tab-page')) body.append(p);
  for (const a of document.querySelectorAll('aside.side')) body.append(a);
  drawer.append(body);
  const t = tabs.querySelector('[data-tab=terminal]'); if (t) t.textContent = 'السجل';
  const main = qs('main.layout'); main.textContent = ''; main.append(root);
  document.body.append(bar, drawer);
  render();
}

function toggleDrawer(on) { drawer.classList.toggle('open', on); drawer.setAttribute('aria-hidden', String(!on)); }

function portrait(kind) {
  const s = S(), box = el('div', 'card-portrait');
  let html;
  if (kind === 'team' && s.employees && s.employees.length) {
    const e = [...s.employees].sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
    html = portraitHTML(e.face || { seed: 1 }, e.stress || 20);
    box.dataset.who = e.name;
  } else html = '<img src="assets/portraits/founder.jpg" alt="المؤسس" style="object-position:50% 35%">';
  box.innerHTML = html; return box;
}

function frame(kind, tone) {
  root.textContent = '';
  const card = el('div', `card tone-${tone || 'sys'}`);
  card.append(portrait(kind));
  const body = el('div', 'card-body'); card.append(body);
  root.append(card); card.classList.add('enter');
  return { card, body };
}

function say(cls) { return cls === 'term-bad' || cls === 'term-news' ? 'bad' : cls === 'term-good' || cls === 'term-book' ? 'good' : 'sys'; }

function showBeat() {
  const b = queue.shift(); if (!b) return render();
  const tone = say(b.cls);
  const { card, body } = frame(b.cls === 'term-reaction' ? 'team' : 'founder', tone);
  if (b.cls === 'term-news') body.append(el('div', 'card-kicker', 'خبر عاجل'));
  if (b.cls === 'term-book') body.append(el('div', 'card-kicker', 'درس من كتاب'));
  if (b.cls === 'term-reaction') body.append(el('div', 'card-kicker', 'من الفريق'));
  body.append(el('p', 'card-text', b.text.replace(/^خبر عاجل:\s*/, '')));
  if (b.deltas) body.append(el('div', 'card-deltas', b.deltas));
  const next = el('button', 'big-btn', queue.length ? 'التالي ◂' : 'تابع ◂'); next.type = 'button';
  next.addEventListener('click', () => { sfx.click(); vib(10); showBeat(); });
  body.append(next);
  if (tone === 'bad') { vib([60, 40, 90]); card.classList.add('shake'); }
  sfx.typeTick && sfx.typeTick(); next.focus({ preventScroll: true });
}

async function act(fn) {
  if (busy) return; busy = true; queue = [];
  try { await fn(); } finally { busy = false; }
  if (queue.length) showBeat(); else render();
}

function crisisCard() {
  const s = S(), pc = s.pendingCrisis;
  const { card, body } = frame('founder', 'bad');
  body.append(el('div', 'card-kicker', 'أزمة: قرر الآن'));
  body.append(el('p', 'card-headline', pc.headline));
  if (!last || last !== pc.id) body.append(el('p', 'card-text', pc.narrative));
  last = pc.id;
  const row = el('div', 'choice-row');
  pc.choices.forEach((c, i) => {
    const b = el('button', `big-btn ${i === 0 ? 'opt-a' : 'opt-b'}`, c.label); b.type = 'button';
    b.addEventListener('click', () => { sfx.click(); vib(25); act(() => api.pickCrisis(i)); });
    row.append(b);
  });
  body.append(row);
  if (pc.choices.length === 2) bindSwipe(card, pc.choices, (i) => act(() => api.pickCrisis(i)));
  if (pc.choices.length === 2) body.append(el('div', 'swipe-hint', 'اسحب البطاقة يمينًا أو يسارًا، أو اضغط'));
}

function bindSwipe(card, choices, pick) {
  let x0 = null, dx = 0;
  const L = el('div', 'swipe-tag left', choices[1].label), R = el('div', 'swipe-tag right', choices[0].label);
  card.append(L, R);
  card.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; x0 = e.clientX; card.setPointerCapture(e.pointerId); });
  card.addEventListener('pointermove', e => {
    if (x0 === null) return; dx = e.clientX - x0;
    card.style.transform = `translateX(${dx}px) rotate(${dx / 30}deg)`;
    R.style.opacity = dx > 20 ? Math.min(1, dx / 90) : 0; L.style.opacity = dx < -20 ? Math.min(1, -dx / 90) : 0;
  });
  const end = () => {
    if (x0 === null) return; const d = dx; x0 = null; dx = 0;
    if (Math.abs(d) > 90) { vib(30); pick(d > 0 ? 0 : 1); return; }
    card.style.transform = ''; R.style.opacity = L.style.opacity = 0;
  };
  card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
}

function decisionCard() {
  const s = S(), rw = computeRunway(s);
  const { body } = frame('founder', 'sys');
  body.append(el('div', 'card-kicker', `الشهر ${s.month}`));
  const rwt = rw === Infinity ? 'بلا حرق' : `${Math.max(0, Math.floor(rw))} شهر من السيولة`;
  body.append(el('p', 'card-headline', 'ما قرارك لهذا الشهر؟'));
  body.append(el('p', 'card-sub', `${fmtMoney(s.cash)} في الخزينة. ${rwt}.`));
  const list = el('div', 'opt-list');
  scoreOpts(s).slice(0, 3).forEach((k, i) => list.append(optBtn(k, i)));
  body.append(list);
  const more = el('button', 'ghost-btn', 'قرارات أخرى أو اكتب قرارك ▾'); more.type = 'button';
  more.addEventListener('click', () => { sfx.click(); showMore(body, more); });
  body.append(more);
}

function optBtn(k, i) {
  const [label, idx] = OPTS[k];
  const b = el('button', `big-btn opt-${'abc'[i % 3]}`); b.type = 'button';
  b.append(el('span', 'opt-ico', String(i + 1)), el('span', 'opt-lbl', label));
  b.addEventListener('click', () => { sfx.deal(); vib(20); act(() => api.submit(SUGGESTIONS[idx])); });
  return b;
}

function showMore(body, btn) {
  btn.remove();
  const sheet = el('div', 'more-sheet');
  Object.keys(OPTS).forEach((k, i) => sheet.append(optBtn(k, i)));
  const row = el('div', 'free-row'); const inp = el('input', 'free-input'); inp.placeholder = 'أو اكتب قرارك بجملة'; inp.maxLength = 200;
  const go = el('button', 'big-btn', 'نفّذ'); go.type = 'button';
  const run = () => { const t = inp.value.trim(); if (t) act(() => api.submit(t)); };
  go.addEventListener('click', run); inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  row.append(inp, go); sheet.append(row); body.append(sheet);
}

export function render() {
  if (!root || busy || queue.length) return;
  const s = S();
  if (!s || s.gameOver) { root.textContent = ''; return; }
  if (s.pendingCrisis) crisisCard(); else decisionCard();
}
