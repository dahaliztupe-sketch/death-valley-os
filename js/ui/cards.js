import { resetLegacy, activateLegacy } from '../engine/legacy.js';
// شاشة البطاقات: قرار واحد لكل شاشة (على نسق Reigns)، سحب أو لمس، مع إحساس لمسي.
import { el, qs, fmtMoney } from '../lib/dom.js';
import { sfx } from '../lib/sfx.js';
import { hapticsOn } from '../lib/settings.js';
import { openSettings } from './settings-ui.js';
import { openWorld } from './worldui.js';
import { computeRunway, avgLoyalty } from '../engine/state.js';
import { portraitHTML, PORTRAIT_POS, roleName } from '../data/employees.js';
import { cardIconSvg } from '../lib/cardicons.js';
import { rivalIdentity } from '../data/rivals.js';
import { SUGGESTIONS } from '../data/decisions.js';
import { STAGE_DECISIONS, stageMenu, stageView } from '../data/stagedecisions.js';
import { monthSettlement } from '../data/settlements.js';
import { bestAssignee, autoAssignTasks, unassignedTasks } from '../data/tasks.js';
import { openMarket } from './marketui.js';
import { journeyPosition } from '../data/journey.js';
import { logoSvg } from '../data/logo.js';

const OPTS = {
  launch_feature: ['أطلق الميزة المطلوبة', 0, '🚀'], marketing: ['احرق ميزانية على التسويق', 1, '📣'],
  refactor: ['سدّد الدين التقني', 2, '🧹'], overwork: ['اعمل بلا نوم', 3, '☕'],
  raise_prices: ['ارفع الأسعار', 4, '💲'], cut_costs: ['اقطع كل صرف زائد', 5, '✂️'],
  pivot: ['انعطف لسوق جديد', 6, '↪️'], sales_push: ['20 مكالمة مبيعات بنفسك', 7, '📞'],
  dirty_trick: ['العبها قذرة', 8, '🃏'], rest: ['أسبوع راحة', 9, '🛌'],
  layoff: ['سرّح أضعف حلقة', 10, '🪓'], partnership: ['اعقد شراكة كبرى', 11, '🤝'],
  focus_retention: ['ركّز على العملاء الحاليين', 12, '🫶'], fundraise: ['اطلب جولة تمويل', 13, '🏦'],
  rival_talk: ['كلّم المنافس على قهوة', 16, '☕'],
};

function scoreOpts(s) {
  const rw = computeRunway(s), emp = (s.employees || []).length;
  const sc = {
    rest: Math.max(0, 60 - s.mental) + Math.max(0, 60 - s.health), refactor: s.techDebt - 40,
    fundraise: rw < 4 ? 50 : 0, cut_costs: rw < 3 ? 45 : 0, sales_push: s.mrr < 2000 ? 30 : 10,
    launch_feature: s.pmf < 50 ? 35 : 15, marketing: s.cash > 8000 ? 20 : 0, focus_retention: s.mrr > 3000 ? 25 : 5,
    raise_prices: s.mrr > 1500 ? 15 : 5, partnership: 10, pivot: s.pmf < 25 ? 30 : 0, overwork: 8, dirty_trick: 6,
    layoff: emp > 2 && rw < 3 ? 30 : 0,
    rival_talk: (s.rivals || []).some(r => (r.relation || 0) >= 15) ? 25 : ((s.rivals || []).length ? 4 : 0),
  };
  // V2 طور 5: قرارات لا تناسب المرحلة تُخفى من القائمة الأولى (تبقى في «قرارات أخرى»)
  const idx = journeyPosition(s).index;
  if (idx < 4) { sc.partnership = -50; sc.fundraise = Math.min(sc.fundraise, rw < 3 ? 40 : -50); }
  if (idx >= 4) { sc.pivot = Math.min(sc.pivot, -50); }
  const keys = Object.keys(sc), k = s.month || 1;
  return keys.map((x, i) => [x, sc[x] + ((i * 7 + k * 13) % 11)]).sort((a, b) => b[1] - a[1]).map(a => a[0]);
}


// وسوم العواقب: اتجاه الأثر المعتاد لكل قرار (مقاسة من 60 محاكاة لكل قرار، بلا أرقام). ؟ = يختلف بحسب الحالة.
const FIELD = { cash: ['نقد', 'نقد', 1], mrr: ['إيراد', 'إيراد', 1], pmf: ['ملاءمة', 'ملاءمة', 1], techDebt: ['دين', 'دين تقني', -1],
  health: ['صحة', 'صحة', 1], mental: ['ذهن', 'ذهن', 1], reputation: ['سمعة', 'سمعة', 1], morale: ['ولاء', 'ولاء', 1], burn: ['حرق', 'حرق', -1] };
const TAGS = {
  launch_feature: 'mrr↑ pmf↑ techDebt↑ health↓ mental↓', marketing: 'cash↓ mrr↑ reputation↑ pmf±',
  refactor: 'techDebt↓ health↓ mental↓', pivot: 'cash↓ pmf± techDebt↑ mental↓ reputation↓',
  rest: 'health↑ mental↑', overwork: 'health↓ mental↓', raise_prices: 'mrr± pmf↓ reputation±',
  cut_costs: 'burn↓ techDebt↑ reputation↓ morale↓', sales_push: 'mrr↑ pmf↑ reputation↑ health↓',
  dirty_trick: 'mrr↑ reputation↓ morale↓ mental↓', layoff: 'burn↓ morale↓', partnership: 'cash± pmf↑ mental↓',
  focus_retention: 'mrr↑ pmf↑ health↓', fundraise: 'cash↑ health↓ mental↓ reputation±',
  open_source: 'reputation↑ pmf↑ health↓ mental↓', rival_talk: 'reputation↑ mental↑',
};
function tagRow(k, raw) {
  const row = el('span', 'opt-tags');
  (raw || TAGS[k] || '').split(' ').filter(Boolean).forEach(t => {
    if (t === 'risk!') { row.append(el('span', 'tag bad', 'خطر جسيم')); return; }
    const t2 = t.replace(/↓↓$/, '↓').replace(/↑↑$/, '↑'); t = t2; const f = FIELD[t.slice(0, -1)]; if (!f) return; const d = t.slice(-1);
    const good = d === '±' ? 'mix' : ((d === '↑') === (f[2] === 1)) ? 'good' : 'bad';
    const c = el('span', `tag ${good}`, `${f[0]} ${d === '±' ? '؟' : d}`); c.title = f[1];
    c.setAttribute('aria-label', `${f[1]} ${d === '↑' ? 'يرتفع' : d === '↓' ? 'ينخفض' : 'يختلف'}`);
    row.append(c);
  });
  return row;
}

// سبب النتيجة: يعتمد فقط على شروط موجودة فعلًا في منطق القرار وعلى حالة الشركة قبل القرار.
function whyFor(k, s) {
  if (k === 'launch_feature') {
    const teamDev = (s.employees || []).filter(e => e.role === 'dev').length;
    const speed = 1 + teamDev * 0.5 + (s.founder.skills.dev || 0) / 12;
    const ok = s.techDebt < 60 && speed >= 1.3;
    return ok ? `السبب: الدين التقني ${Math.round(s.techDebt)} (تحت 60) وسرعة البناء ${speed.toFixed(1)} (فوق 1.3).`
      : `السبب: الإطلاق يحتاج دينًا تقنيًا تحت 60 وسرعة بناء فوق 1.3؛ عندك ${Math.round(s.techDebt)} و${speed.toFixed(1)}.`;
  }
  if (k === 'marketing') return s.pmf < 35 ? `السبب: ملاءمة المنتج للسوق ${Math.round(s.pmf)}، وتحت 35 يتسرب الزوار.` : `السبب: ملاءمة المنتج ${Math.round(s.pmf)}، وفوق 35 يتحول الإعلان إلى عملاء.`;
  if (k === 'refactor') return s.techDebt > 50 ? `السبب: الدين التقني ${Math.round(s.techDebt)} فوق 50، فالسداد يعيد السرعة.` : `السبب: الدين التقني ${Math.round(s.techDebt)} ليس خطرًا بعد، فالأثر أقل.`;
  if (k === 'open_source') {
    const teamDev = (s.employees || []).filter(e => e.role === 'dev').length;
    const strength = (s.founder.skills.dev || 0) + teamDev * 4;
    return strength >= 12 ? `السبب: قوة الهندسة عندك ${strength} (فوق 12)، فالأداة ستستحق النشر.` : `السبب: النشر المفتوح يحتاج قوة هندسة فوق 12؛ عندك ${strength}، فالأداة ستخرج نصف جاهزة.`;
  }
  if (k === 'pivot') return s.pmf < 30 ? `السبب: ملاءمة المنتج ${Math.round(s.pmf)} تحت 30، فالانعطاف يصحح الاتجاه.` : `السبب: ملاءمة المنتج ${Math.round(s.pmf)} فوق 30، فالانعطاف يهدم ما نجح.`;
  if (k === 'rival_talk') {
    const rs = s.rivals || [];
    if (!rs.length) return 'السبب: لا منافسين في الساحة الآن، فالمكالمة بلا متلقٍّ.';
    const w = [...rs].sort((a, b) => (b.relation || 0) - (a.relation || 0))[0];
    const rel = w.relation || 0;
    if (rel <= -50) return `السبب: العلاقة بـ«${w.name}» عند ${rel} (حرب معلنة)، فالرد سيكون باردًا.`;
    if (rel < 15) return `السبب: العلاقة بـ«${w.name}» عند ${rel}؛ تحت 15 تكون القهوة خطوة أولى حذرة.`;
    return `السبب: العلاقة بـ«${w.name}» عند ${rel}؛ الدفء يحوّل القهوة إلى معرفة وسمعة.`;
  }
  return '';
}

let api = null, S = null, queue = [], busy = false, root = null, drawer = null, last = null;
const vib = (p) => { try { if (hapticsOn() && navigator.vibrate) navigator.vibrate(p); } catch { /* ignore */ } };

// فتح الدرج على تبويب بعينه من خارج هذه الوحدة (يستخدمه شريط الهيكل السفلي).
export function openDrawerTab(tabKey) {
  if (!drawer) return false;
  toggleDrawer(true);
  const t = drawer.querySelector(`nav.tabs button[data-tab="${tabKey}"]`)
    || [...drawer.querySelectorAll('nav.tabs button')].find((x) => (x.textContent || '').includes(tabKey));
  if (t) { t.click(); return true; }
  return false;
}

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
  const gear = el('button', 'bar-btn', '⚙'); gear.type = 'button'; gear.setAttribute('aria-label', 'الإعدادات');
  gear.addEventListener('click', () => { sfx.click(); openSettings(S); });
  const mkt = el('button', 'bar-btn', 'السوق'); mkt.type = 'button';
  mkt.setAttribute('aria-label', 'السوق: من ينافسك الآن');
  mkt.addEventListener('click', () => { sfx.click(); vib(8); openMarket(S, { onAction: (cid, aid) => api.marketAct(cid, aid) }); });
  const world = el('button', 'bar-btn', 'العالم'); world.type = 'button';
  world.setAttribute('aria-label', 'العالم: خريطة المنافسين والزمن');
  world.addEventListener('click', () => { sfx.click(); vib(8);
    const ov = openWorld(S, {
      onEndMonth: () => { const b = document.querySelector('#card-screen button.big-btn'); if (b) b.click(); },
      onCompany: () => toggleDrawer(true),
      onTeam: () => { toggleDrawer(true); const t = [...document.querySelectorAll('#drawer nav.tabs button')].find((x) => /فريق/.test(x.textContent || '')); if (t) t.click(); },
      onMarket: () => openMarket(S, { onAction: (cid, aid) => api.marketAct(cid, aid) }),
    });
    document.body.append(ov); });
  bar.append(gear, world, mkt, open);
  const head = el('div', 'drawer-head');
  const close = el('button', 'bar-btn', '✕ إغلاق'); close.type = 'button';
  close.addEventListener('click', () => { sfx.click(); toggleDrawer(false); });
  head.append(close);
  // زر المسح ليس إجراءً عاديًا: مكانه آخر الدرج تحت عنوان «منطقة الخطر»، ويحتاج تأكيدين.
  const danger = el('div', 'drawer-danger');
  danger.append(el('div', 'danger-title', 'منطقة الخطر'));
  const mem = el('button', 'bar-btn danger-btn', 'امسح ذاكرة الوادي'); mem.type = 'button';
  mem.title = 'يمسح ما تتذكره الشخصيات من تشغيلاتك السابقة (على هذا الجهاز فقط)';
  let armTimer = null;
  const disarm = () => { mem.classList.remove('armed'); mem.textContent = 'امسح ذاكرة الوادي'; clearTimeout(armTimer); armTimer = null; };
  mem.addEventListener('click', () => {
    if (!mem.classList.contains('armed')) {
      mem.classList.add('armed');
      mem.textContent = 'اضغط مرة أخرى للتأكيد';
      armTimer = setTimeout(disarm, 4000);
      return;
    }
    if (!confirm('تمسح ذاكرة الوادي؟ ستنسى سلمى وطارق ورانيا وأمين ما فعلته في تشغيلاتك السابقة. لن يتأثر تشغيلك الحالي ولا لوحة الصدارة.')) { disarm(); return; }
    sfx.click(); resetLegacy(); activateLegacy(); mem.textContent = 'تم المسح ✓'; mem.classList.remove('armed');
  });
  danger.append(mem);
  const tabs = qs('nav.tabs'); const body = el('div', 'drawer-body');
  // صف التبويبات: قسمان («الآن» للمتابعة اليومية، «الشركة» لملف الشركة) في شريط واحد يمرّر،
  // وسهم على الحافة يقول إن هناك تبويبًا مخفيًا بدل قطع رمز بلا إشارة.
  const tabButtons = [...tabs.querySelectorAll('button[data-tab]')];
  const byKey = {};
  for (const b of tabButtons) byKey[b.dataset.tab] = b;
  // قرار المستخدم (10:32): الشريط السفلي صار يحمل القيادة/الفريق/التوزيع/السوق، فبقيت
  // هذه الأقسام مكررة داخل الدرج. أُسقطت من الشريط، وبقي الدرج لملف الشركة وحده،
  // وعنوان المجموعة صار «ملف الشركة» بدل «الشركة» الذي كان يتكرر مع اسم التبويب نفسه.
  // أزرار الأقسام المكررة تبقى في DOM داخل حاوية مخفية: الشريط السفلي ينقرها برمجيًا
  // عبر SHELL_TAB_MAP، وحذفها كان سيقطع التنقل من الشريط السفلي.
  const SECTIONS = [['ملف الشركة', ['product', 'skills', 'company']]];
  const PARKED_TABS = ['terminal', 'team', 'distribution', 'market'];
  tabs.textContent = '';
  const parked = el('div', 'tabs-parked');
  parked.hidden = true;
  parked.setAttribute('aria-hidden', 'true');
  for (const k of PARKED_TABS) if (byKey[k]) parked.append(byKey[k]);
  for (const [label, keys] of SECTIONS) {
    const g = el('div', 'tab-group');
    g.append(el('span', 'tab-sec', label));
    for (const k of keys) if (byKey[k]) g.append(byKey[k]);
    tabs.append(g);
  }
  tabs.append(parked);
  // مجموعة واحدة بقيت بعد إسقاط المكرر: فاصل العنوان بلا معنى، يُخفى.
  tabs.classList.toggle('single-group', SECTIONS.length === 1);
  // ما يُقاس للأسهم هو التبويبات الظاهرة فقط؛ المخفية عرضها صفر وتُفسد حساب «مقطوع».
  const strip = tabButtons.filter(b => !PARKED_TABS.includes(b.dataset.tab));
  const tabsRow = el('div', 'tabs-row');
  // سهمان: واحد على الحافة اليسرى (RTL: نهاية الشريط) وواحد على اليمنى للرجوع.
  const more = el('button', 'tabs-more', '‹'); more.type = 'button';
  more.setAttribute('aria-label', 'مزيد من التبويبات');
  more.setAttribute('dir', 'ltr'); // السهم اتجاه لا نص: لا يُقلب مع RTL
  more.addEventListener('click', () => {
    sfx.click();
    const box = tabs.getBoundingClientRect();
    // RTL: النهاية عند الحافة اليسرى. أول تبويب لم يظهر كاملًا هو التالي.
    const hidden = strip.find(b => b.getBoundingClientRect().left < box.left - 1);
    if (hidden) hidden.scrollIntoView({ inline: 'start', block: 'nearest' });
  });
  const back = el('button', 'tabs-back', '›'); back.type = 'button';
  back.setAttribute('aria-label', 'رجوع في التبويبات');
  back.setAttribute('dir', 'ltr');
  back.addEventListener('click', () => {
    sfx.click();
    const box = tabs.getBoundingClientRect();
    const prev = [...strip].reverse().find(b => b.getBoundingClientRect().right > box.right + 1);
    if (prev) prev.scrollIntoView({ inline: 'end', block: 'nearest' });
  });
  tabsRow.append(tabs, more, back);
  // القياس من الشاشة لا من scrollWidth: هل آخر تبويب خارج الحافة فعلًا؟
  const syncMore = () => {
    const box = tabs.getBoundingClientRect();
    const last = strip[strip.length - 1];
    const first = strip[0];
    const cut = !!last && last.getBoundingClientRect().left < box.left - 1;
    const gone = !!first && first.getBoundingClientRect().right > box.right + 1;
    tabsRow.classList.toggle('has-more', cut);
    tabsRow.classList.toggle('has-back', gone);
  };
  tabs.addEventListener('scroll', syncMore, { passive: true });
  window.addEventListener('resize', syncMore);
  // التبويب الفعّال يظهر كاملًا عند فتح الدرج: «سوق العمل» كان يُفتح مقصوصًا على 360
  const activeTab = tabs.querySelector('.tab-btn.active') || strip[0];
  if (activeTab) { try { activeTab.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch { /* تجاهل */ } }
  syncMore();
  drawer.append(head, tabsRow);
  for (const p of document.querySelectorAll('.tab-page')) body.append(p);
  // الشريط الجانبي للشركة (المؤسس + المكتبة) يعيش داخل تبويب الشركة، لا أسفل كل تبويب.
  // يوضع في حاوية ثابتة لأن renderCompany يفرّغ التبويب في كل رسم.
  // التبويبات صارت الآن داخل body غير الموصول بالصفحة، فالبحث يجب أن يكون داخله.
  const companyPage = body.querySelector('#tab-company');
  const companySide = document.querySelector('aside.side-left');
  let sideSlot = null;
  if (companyPage) {
    sideSlot = el('div', 'company-side-slot');
    if (companySide) sideSlot.append(companySide);
    companyPage.append(sideSlot);
  }
  drawer.append(body);
  // منطقة الخطر إجراء على الشركة لا على كل تبويب: مكانها آخر تبويب الشركة.
  (sideSlot || body).append(danger);
  // RTL: البداية عند الحافة اليمنى. أي تمرير لاحق يذهب يسارًا فقط.
  const resetTabScroll = () => { tabs.scrollLeft = tabs.scrollWidth; };
  resetTabScroll();
  setTimeout(syncMore, 60);
  // النقر على تبويب يُظهره كاملًا: «الشركة» آخر الشريط وكان يُفتح مقصوصًا على 360
  tabs.addEventListener('click', (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest('.tab-btn') : null;
    if (btn) { try { btn.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch { resetTabScroll(); } }
    else resetTabScroll();
    setTimeout(syncMore, 60);
  });
  const main = qs('main.layout'); main.textContent = ''; main.append(root);
  document.body.append(bar, drawer);
  render();
}

let drawerReturnFocus = null;
function drawerFocusables() {
  return [...drawer.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter(el => el.getBoundingClientRect().width > 1 && !el.disabled);
}
function onDrawerKey(e) {
  if (!drawer.classList.contains('open')) return;
  if (e.key === 'Escape') { e.preventDefault(); toggleDrawer(false); return; }
  if (e.key !== 'Tab') return;
  const f = drawerFocusables(); if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
// الدرج يغطي الشاشة: لوحة المفاتيح يجب أن تدخله عند الفتح، وتخرج منه بمفتاح Escape، ويعود التركيز لزر الفتح.
function toggleDrawer(on) {
  drawer.classList.toggle('open', on);
  drawer.setAttribute('aria-hidden', String(!on));
  if (on) {
    drawerReturnFocus = document.activeElement;
    const first = drawer.querySelector('button');
    if (first) first.focus({ preventScroll: true });
    document.addEventListener('keydown', onDrawerKey, true);
  } else {
    document.removeEventListener('keydown', onDrawerKey, true);
    if (drawerReturnFocus && drawerReturnFocus.focus) drawerReturnFocus.focus({ preventScroll: true });
    drawerReturnFocus = null;
  }
}

let faceHint = null, faceWho = null; // faceWho: حملة، وجه الشخصية الثابتة // category of the current crisis card
let faceActors = null; // faceActors: معرّفات موظفين هم أطراف الأزمة الحالية، تُعرض وجوههم بدل وجه المؤسس
let faceRival = null; // faceRival: معرّف المنافس طرف الأزمة الحالية، يُعرض وجه مؤسسه بشارة شركته
let faceDefector = null; // faceDefector: موظف سابق يظهر بوجهه وشارة شركته الجديدة
let faceWithFounder = false; // faceWithFounder: طرف واحد يقف مع المؤسس في بطاقة الأزمة (ثنائي)
// V2 م9: هوية الشركة بدل وجه المؤسس. شعار اللاعب + شارة المرحلة، لا وجه ثابت.
function esc(t) {
  return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function companyMark(tone) {
  const s = S(), f = s.founder || {};
  const pos = journeyPosition(s);
  const stage = pos.current ? ('مرحلة ' + (pos.index + 1)) : 'ما بعد الرحلة';
  const cls = tone === 'good' ? 'good' : tone === 'bad' ? 'bad' : 'sys';
  return '<div class="co-mark co-mark-' + cls + '">' +
    '<div class="co-mark-ring"></div>' +
    '<div class="co-mark-logo">' + logoSvg(f.logo, 128) + '</div>' +
    '<div class="co-mark-name">' + esc(f.company || 'شركتك') + '</div>' +
    '<div class="co-mark-stage">' + esc(stage) + '</div>' +
    '</div>';
}
function founderFace(tone) {
  const s = S();
  if (faceWho === 'all') return '<div class="face-quad">' + ['salma', 'tariq', 'rania', 'amin'].map(w => `<img src="assets/portraits/${w}.jpg" alt="">`).join('') + '</div>';
  if (faceWho) return `<img src="assets/portraits/${faceWho}.jpg" alt="" style="object-position:${PORTRAIT_POS[faceWho] || '50% 25%'}" onerror="this.onerror=null;this.src='assets/portraits/founder-flux.jpg'">`;
  return companyMark(tone);
}

function portrait(kind, tone) {
  const s = S(), box = el('div', 'card-portrait');
  let html;
  if (faceRival) {
    const rv = (s.rivals || []).find(r => r.id === faceRival);
    if (rv) {
      const idf = rivalIdentity(rv);
      if (faceDefector && faceDefector.face) {
        html = portraitHTML(faceDefector.face, 30) + `<div class="rival-tag">${faceDefector.name} · «${rv.name}»</div>`;
        box.classList.add('portrait-rival');
        box.dataset.who = `${faceDefector.name} — الآن في «${rv.name}»`;
      } else {
        html = portraitHTML(idf.face, 15) + `<div class="rival-tag">${idf.founder ? idf.founder + ' · ' : ''}«${rv.name}»</div>`;
        box.classList.add('portrait-rival');
        box.dataset.who = idf.founder ? `${idf.founder}، مؤسس «${rv.name}»` : `مؤسس «${rv.name}»`;
      }
      box.innerHTML = html; return box;
    }
  }
  if (faceActors && faceActors.length) {
    const emps = faceActors.map(id => (s.employees || []).find(e => e.id === id)).filter(Boolean);
    if (emps.length === 1) {
      if (faceWithFounder) {
        html = '<div class="face-pair">' + `<div class="face-cell founder-cell" title="شركتك">${companyMark('bad')}</div>` + `<div class="face-cell" title="${emps[0].name}">${portraitHTML(emps[0].face || { seed: 1 }, emps[0].stress || 20)}</div>` + '</div>' + `<div class="rival-tag actor-tag">أنت و${emps[0].name}</div>`;
        box.dataset.who = `أنت و${emps[0].name}`;
        box.innerHTML = html; return box;
      }
      html = portraitHTML(emps[0].face || { seed: 1 }, emps[0].stress || 20) + `<div class="rival-tag actor-tag">${emps[0].name}</div>`;
      box.dataset.who = emps[0].name;
      box.innerHTML = html; return box;
    }
    if (emps.length > 1) {
      html = '<div class="face-pair">' + emps.slice(0, 2).map(e => `<div class="face-cell" title="${e.name}">${portraitHTML(e.face || { seed: 1 }, e.stress || 20)}</div>`).join('') + '</div>' + `<div class="rival-tag actor-tag">${emps.slice(0, 2).map(e => e.name).join(' · ')}</div>`;
      box.dataset.who = emps.slice(0, 2).map(e => e.name).join(' و');
      box.innerHTML = html; return box;
    }
  }
  if (kind === 'team' && s.employees && s.employees.length) {
    const e = [...s.employees].sort((a, b) => (b.stress || 0) - (a.stress || 0))[0];
    html = portraitHTML(e.face || { seed: 1 }, e.stress || 20);
    box.dataset.who = e.name;
  } else html = founderFace(tone);
  box.innerHTML = html; return box;
}

function frame(kind, tone) {
  root.textContent = '';
  const card = el('div', `card tone-${tone || 'sys'}`);
  card.append(portrait(kind, tone));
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
  if (b.why) body.append(el('div', 'card-why', b.why));
  for (const [title, chips] of (b.impactGroups || [])) {
    if (!chips.length) continue;
    const row = el('div', 'impact-row'); row.setAttribute('aria-label', title);
    row.append(el('span', 'impact-title', title + ':'));
    for (const c of chips) { const chip = el('span', 'impact-chip ' + (c.worse ? 'worse' : 'better')); chip.textContent = `${c.lbl} ${c.up ? '▲' : '▼'} \u2066${c.txt}\u2069`; row.append(chip); }
    body.append(row);
  }
  if (b.impactGroups && b.impactGroups.some(([, c]) => c.length)) {
    let seen = false; try { seen = localStorage.getItem('dvos_tip_luck') === '1'; } catch {}
    if (!seen) {
      const tip = el('div', 'ftue-tip'); const done = () => { try { localStorage.setItem('dvos_tip_luck', '1'); } catch {} tip.remove(); };
      tip.append(el('span', 'ftue-txt', 'الرقاقات تفصل ما فعله قرارك عمّا فعله الحظ. الحظ جزء من اللعبة ولن يغيب. المهارة أن تصمد أمامه: سيولة تكفي، لا تضع كل شيء على رهان، واقرأ الخطر قبل أن يصل.'));
      const ok = el('button', 'ftue-skip', 'فهمت'); ok.type = 'button'; ok.addEventListener('click', done); tip.append(ok); body.append(tip);
    }
  }
  const next = el('button', 'big-btn', queue.length ? 'التالي ◂' : 'تابع ◂'); next.type = 'button';
  next.addEventListener('click', () => { sfx.click(); vib(10); showBeat(); });
  body.append(next);
  if (tone === 'bad') { vib([60, 40, 90]); card.classList.add('shake'); }
  sfx.typeTick && sfx.typeTick(); next.focus({ preventScroll: true });
}

// أثر القرار: فرق الأرقام قبل/بعد، بسهم ونص (لا لون وحده). يظهر على أول بطاقة من النتيجة (أثر القرار والشهر معًا).
const IMPACT = [['cash', 'سيولة', 'm'], ['mrr', 'إيراد شهري', 'm'], ['pmf', 'ملاءمة', 'p'], ['health', 'صحة', 'p'], ['mental', 'ذهن', 'p'], ['loyalty', 'ولاء', 'p'], ['techDebt', 'دين تقني', 'd'], ['reputation', 'سمعة', 'p']];
export const snap = (st) => ({ cash: st.cash, mrr: st.mrr, pmf: st.pmf, health: st.health, mental: st.mental, loyalty: st.employees && st.employees.length ? avgLoyalty(st) : 0, techDebt: st.techDebt, reputation: st.reputation });
export function impactOf(a, b) {
  const out = [];
  for (const [k, lbl, kind] of IMPACT) {
    const d = (b[k] || 0) - (a[k] || 0); const min = kind === 'm' ? 200 : 1;
    if (!Number.isFinite(d) || Math.abs(d) < min) continue;
    const worse = kind === 'd' ? d > 0 : d < 0;
    out.push({ lbl, up: d > 0, worse, txt: kind === 'm' ? fmtMoney(Math.abs(d)) : String(Math.round(Math.abs(d))) });
  }
  return out;
}
async function act(fn, why) {
  if (busy) return; busy = true; queue = [];
  let before = null; try { before = snap(S()); } catch {}
  try { await fn(); } finally { busy = false; }
  try { if (before && queue.length) {
    const after = snap(S()); const mid = api.midSnap && api.midSnap();
    queue[0].impactGroups = mid
      ? [['قرارك', impactOf(before, mid)], ['الحظ والأحداث (جزء من اللعبة)', impactOf(mid, after)]]
      : [['الأثر', impactOf(before, after)]];
  } } catch {}
  if (why && queue.length) queue[0].why = why;
  if (queue.length) showBeat(); else render();
}

const CRISIS_CATS = [
  ['legal', '⚖', 'قانون وأمن', /audit|class-action|breach|lawsuit|regulat|threat|blackmail|corrupt|extort|legal|data-|leak|stolen|domain|api-abuse|chargeback|contract|outage|shutdown|storm|bug|dark-road|confession/],
  ['people', '☗', 'ناس', /talent|culture|key-person|burnout|board|friend|family|cofounder|succession|hollow|overwork|partner|death|therapy|poach|hire|salary|noise|conflict|offsite|mood|intern|mentor|sleepless|angel|genius|home|karma|team|rival-hire/],
  ['money', '$', 'مال', /cash|fx|tax|ipo|fund|invest|acquir|acqui|buyout|activist|shady|liquid|crash|expansion|anchor|bleed|loan|grant|bank|payroll|payment|price|pricing|bill|lease|referral|tender|buyer|salvage|license|churn|seasonal|gateway|freeze/],
  ['product', '◆', 'منتج', /client|viral|product|competitor|clone|delivery|legacy|final-quarter|market|pivot|feature|beta|support|review|influencer|media|press|pr-|innovation|open-source|rival|customer|cloud|hosting|server|cereal|why|agents|simple|nos|rebuild|region|mention|bad-press|founder-media/],
];
// explicit overrides where the first-match regex order misfiles an event
const CAT_OVERRIDE = {
  'st-name-clash': 'legal', 'st-free-advice': 'people', 'st-launch-day-bug': 'product', 'st-copycat-launch': 'product',
  'st-late-payer': 'money', 'st-discount-trap': 'money', 'st-first-resign': 'people', 'st-contract-clash': 'people',
  'st-niche-whisper': 'product', 'st-big-churn': 'product', 'st-bank-call': 'money', 'st-profit-vs-growth': 'money',
  'st-market-agent-trap': 'money', 'st-scale-break': 'people', 'st-board-rift': 'people', 'st-legacy-letter': 'people',
  'open-dropout': 'people', 'open-corporate': 'money', 'open-rich-kid': 'money',
  'payment-gateway-down': 'money', 'key-client-delay': 'money',
  'community-answer': 'product', 'karma-door': 'money',
  'camp-collide-1': 'money', 'camp-collide-2': 'people', 'camp-epilogue': 'people',
  'camp-salma-1': 'people', 'camp-salma-2': 'people', 'camp-amin-1': 'people', 'camp-amin-2': 'people',
  'camp-tariq-1': 'money', 'camp-tariq-2': 'money', 'camp-rania-1': 'product', 'camp-rania-2': 'product',
  'rival-leak': 'product', 'viral-bug': 'product', 'time-zone-bug': 'product', 'key-client-threat': 'product',
  'partner-integration': 'product', 'partner-exclusive': 'product', 'partner-trust': 'product',
  'dark-road': 'people', 'dark-partner-leak': 'product', 'final-storm': 'product', 'late-old-friend-lawsuit': 'people',
};
function crisisCat(id) {
  const o = CAT_OVERRIDE[id];
  return (o && CRISIS_CATS.find(c => c[0] === o)) || CRISIS_CATS.find(c => c[3].test(id || ''));
}

function crisisCard() {
  const s = S(), pc = s.pendingCrisis;
  const cat0 = crisisCat(pc.id);
  faceHint = pc.dark ? null : (cat0 && cat0[0]);
  { const m = /^camp-(salma|tariq|rania|amin)-/.exec(pc.id || ''); faceWho = m ? m[1] : (pc.id === 'camp-epilogue' ? 'all' : null); }
  faceActors = !faceWho && !pc.dark && Array.isArray(pc.actors) ? pc.actors : null;
  faceWithFounder = !!(pc.withFounder && faceActors && faceActors.length === 1);
  faceRival = !faceWho && !faceActors && !pc.dark && pc.rivalId ? pc.rivalId : null;
  faceDefector = faceRival && pc.defector ? pc.defector : null;
  const { card, body } = frame(!faceWho && cat0 && cat0[0] === 'people' && !pc.dark && s.employees && s.employees.length ? 'team' : 'founder', 'bad');
  faceHint = null; faceWho = null; faceActors = null; faceRival = null; faceDefector = null; faceWithFounder = false;
  if (pc.dark) card.classList.add('card-dark');
  card.setAttribute('role', 'group'); card.setAttribute('aria-label', 'أزمة: ' + pc.headline);
  const cat = crisisCat(pc.id);
  const kick = el('div', 'card-kicker', cat ? `${cat[1]} ${cat[2]} · أزمة: قرر الآن` : 'أزمة: قرر الآن');
  if (cat) card.dataset.cat = cat[0];
  body.append(kick);
  body.append(el('p', 'card-headline', pc.headline));
  if (pc.narrative) body.append(el('p', 'card-text', pc.narrative));
  last = pc.id;
  const row = el('div', 'choice-row');
  pc.choices.forEach((c, i) => {
    const b = el('button', `big-btn ${i === 0 ? 'opt-a' : 'opt-b'}`, c.label); b.type = 'button';
    b.addEventListener('click', () => { sfx.click(); vib(25); act(() => api.pickCrisis(i)); });
    if (c.tags) { const w = el('div', 'crisis-opt'); w.append(b, tagRow(null, c.tags)); row.append(w); } else row.append(b);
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
  const pos = journeyPosition(s);
  body.append(el('div', 'card-kicker', pos.current ? `الشهر ${s.month} · المرحلة: ${pos.current.name}` : `الشهر ${s.month}`));
  const rwt = rw === Infinity ? 'بلا حرق' : `${Math.max(0, Math.floor(rw))} شهر من السيولة`;
  body.append(el('p', 'card-headline', 'ما قرارك لهذا الشهر؟'));
  body.append(el('p', 'card-sub', `${fmtMoney(s.cash)} في الخزينة. ${rwt}.`));
  if (pos.current) body.append(el('p', 'card-sub stage-goal', pos.current.goal));
  taskBlock(body, s);
  ftueTip(body, s);
  const list = el('div', 'opt-list');
  const sd = pos.current ? stageMenu(s, pos.current.id, 2) : [];
  const gen = scoreOpts(s).slice(0, 3 - sd.length);
  let n = 0;
  sd.forEach(d => list.append(stageBtn(d, n++)));
  gen.forEach(k => list.append(optBtn(k, n++)));
  body.append(list);
  const more = el('button', 'ghost-btn', 'قرارات أخرى أو اكتب قرارك ▾'); more.type = 'button';
  more.addEventListener('click', (ev) => { sfx.click(); showMore(body, more, ev.detail === 0, gen, sd); });
  body.append(more);
}

// FTUE (ميزة 5): تلميح واحد عند أول قرار، يُفعَّل بالفعل لا بالنص، مع زر تخطٍّ. يُحفظ تخطيه على الجهاز.
function ftueTip(body, s) {
  let done = false;
  try { done = localStorage.getItem('dvos_ftue_done') === '1'; } catch {}
  if (done || s.month !== 1 || (s.decisionsLog && s.decisionsLog.length)) return;
  const tip = el('div', 'ftue-tip');
  tip.append(el('span', 'ftue-txt', 'الأسهم تحت كل خيار تقول ما سيتأثر: ↑ يتحسن، ↓ يسوء، ؟ مجهول. المس خيارًا. لا إجابة خاطئة، عواقب فقط.'));
  const skip = el('button', 'ftue-skip', 'تخطّ'); skip.type = 'button';
  skip.addEventListener('click', () => { try { localStorage.setItem('dvos_ftue_done', '1'); } catch {} tip.remove(); });
  tip.append(skip); body.append(tip);
}

function optBtn(k, i) {
  const [label, idx] = OPTS[k];
  const b = el('button', `big-btn opt-${'abc'[i % 3]}`); b.type = 'button';
  const col = el('span', 'opt-col'); col.append(el('span', 'opt-lbl', label), tagRow(k));
  b.append(el('span', 'opt-ico', String(i + 1)), col);
  b.addEventListener('click', () => { try { localStorage.setItem('dvos_ftue_done', '1'); } catch {} sfx.deal(); vib(20); const why = whyFor(k, S()); submitWithGuard(SUGGESTIONS[idx], why); });
  return b;
}

function stageBtn(d, i) {
  const v = stageView(d, S());
  const b = el('button', `big-btn opt-${'abc'[i % 3]}`); b.type = 'button';
  const col = el('span', 'opt-col'); col.append(el('span', 'opt-lbl', v.label), tagRow(null, v.tags));
  // الأيقونة SVG مضمّن لا رمز تعبيري: الرموز تعتمد على خط النظام وتظهر مربعًا فارغًا على بعض الأجهزة.
  const ico = el('span', 'opt-ico');
  const icoSvg = v.ico ? cardIconSvg(v.ico) : null;
  if (icoSvg) ico.innerHTML = icoSvg; else ico.textContent = String(i + 1);
  b.append(ico, col);
  b.addEventListener('click', () => { try { localStorage.setItem('dvos_ftue_done', '1'); } catch {} sfx.deal(); vib(20); submitWithGuard(v.label); });
  return b;
}

// V2 طور 7: مهام الشهر داخل تدفق البطاقة نفسها، لا خلف درج جانبي.
// كل مهمة بضغطة واحدة تغيّر مسؤولها، وزر واحد يسند كل شيء.
function taskBlock(body, s) {
  const tasks = s.tasks || [];
  if (!tasks.length) return;
  const box = el('div', 'task-mini');
  const done = tasks.filter((t) => t.assignee).length;
  const head = el('div', 'task-mini-head');
  head.append(el('span', 'task-mini-title', `مهام الشهر · ${done}/${tasks.length} مسندة`));
  if (done < tasks.length) {
    const auto = el('button', 'mini-btn', 'وزّع تلقائيًا');
    auto.type = 'button';
    auto.addEventListener('click', () => { sfx.click(); vib(12); api.autoAssign(); });
    head.append(auto);
  }
  box.append(head);
  const people = [{ id: 'founder', name: s.founder ? s.founder.name : 'المؤسس' }].concat((s.employees || []).map((e) => ({ id: e.id, name: e.name })));
  for (const t of tasks) {
    const row = el('div', 'task-mini-row');
    row.append(el('span', 'task-mini-name', t.name));
    const who = people.find((p) => p.id === t.assignee);
    const btn = el('button', 'task-mini-who' + (who ? ' on' : ''), who ? who.name : 'بلا مسؤول');
    btn.type = 'button';
    btn.title = t.assignee ? 'المس لتغيير المسؤول' : 'المس لإسناد المهمة';
    btn.addEventListener('click', () => {
      sfx.click(); vib(10);
      const ids = [null].concat(people.map((p) => p.id));
      const next = ids[(ids.indexOf(t.assignee) + 1) % ids.length];
      api.assign(t.id, next);
    });
    row.append(btn);
    box.append(row);
  }
  body.append(box);
}

// V2 طور 7: لا ينهي الشهر ومهامك بلا مسؤول من غير سؤال. الحارس بطاقة، لا تحذير نصي.
function submitWithGuard(text, why) {
  const s = S();
  const left = unassignedTasks(s);
  if (!left.length) { act(() => api.submit(text), why); return; }
  guardCard(text, left, why);
}

function guardCard(text, left, why) {
  const s = S();
  const { body } = frame('founder', 'bad');
  body.append(el('div', 'card-kicker', `الشهر ${s.month} · تحقّق`));
  body.append(el('p', 'card-headline', 'مهام بلا مسؤول'));
  body.append(el('p', 'card-sub', `${left.length} مهام لن تتقدّم هذا الشهر إن مررته الآن. من يعملها؟`));
  const list = el('div', 'task-mini');
  for (const t of left) list.append(el('div', 'task-mini-row', t.name));
  body.append(list);
  const opts = el('div', 'opt-list');
  const a = el('button', 'big-btn opt-a'); a.type = 'button';
  { const col = el('span', 'opt-col'); col.append(el('span', 'opt-lbl', 'وزّع تلقائيًا وواصل'), tagRow(null, 'morale↑ health↓')); a.append(el('span', 'opt-ico', '1'), col); }
  a.addEventListener('click', () => { sfx.deal(); vib(20); act(() => { api.autoAssign(true); api.submit(text); }, why); });
  const b = el('button', 'big-btn opt-b'); b.type = 'button';
  { const col = el('span', 'opt-col'); col.append(el('span', 'opt-lbl', 'أنهِ الشهر كما هو'), tagRow(null, 'pmf↓')); b.append(el('span', 'opt-ico', '2'), col); }
  b.addEventListener('click', () => { sfx.deal(); vib(20); act(() => api.submit(text), why); });
  opts.append(a, b); body.append(opts);
}
function settleCard(stl, s) {
  const { body } = frame('founder', 'sys');
  body.append(el('div', 'card-kicker', `الشهر ${s.month} · حسم الشهر`));
  body.append(el('p', 'card-headline', stl.title));
  body.append(el('p', 'card-sub', stl.sub));
  const list = el('div', 'opt-list');
  stl.branches.forEach((b, i) => {
    const btn = el('button', `big-btn opt-${'abc'[i % 3]}`); btn.type = 'button';
    const col = el('span', 'opt-col'); col.append(el('span', 'opt-lbl', b.label), tagRow(null, b.tags));
    btn.append(el('span', 'opt-ico', String(i + 1)), col);
    btn.addEventListener('click', () => { try { localStorage.setItem('dvos_ftue_done', '1'); } catch {} sfx.deal(); vib(20); act(() => api.settle(b.label)); });
    list.append(btn);
  });
  body.append(list);
}

function showMore(body, btn, fromKeyboard, shown = [], shownStage = []) {
  btn.remove();
  const sheet = el('div', 'more-sheet');
  { const pos = journeyPosition(S()); const rest = pos.current ? (STAGE_DECISIONS[pos.current.id] || []).filter(d => !shownStage.includes(d)) : []; rest.forEach((d, i) => sheet.append(stageBtn(d, i))); }
  Object.keys(OPTS).filter(k => !shown.includes(k)).forEach((k, i) => sheet.append(optBtn(k, i)));
  const row = el('div', 'free-row'); const inp = el('input', 'free-input'); inp.id = 'free-input'; inp.placeholder = 'أو اكتب قرارك بجملة'; inp.maxLength = 200;
  const go = el('button', 'big-btn', 'نفّذ'); go.type = 'button';
  const run = () => { const t = inp.value.trim(); if (t) act(() => api.submit(t)); };
  go.addEventListener('click', run); inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  row.append(inp, go); sheet.append(row); body.append(sheet);
  // لو فُتح الزر بلوحة المفاتيح، انقل التركيز إلى أول خيار جديد بدل ضياعه على body.
  if (fromKeyboard) { const first = sheet.querySelector('button.big-btn'); if (first) first.focus({ preventScroll: false }); }
}

// V2 طور 7ب: مرشح للتوظيف يظهر في تدفق الشهر نفسه، لا خلف درج الفريق. مرة واحدة في الشهر.
function hireOffer(s) {
  const cands = s.candidates || [];
  if (!cands.length) return null;
  if ((s.employees || []).length >= 4) return null;
  const f = s.flags || {};
  if (f.hireOfferMonth === s.month) return null;
  const c = cands[0];
  if ((s.cash || 0) < c.salary * 4) return null;
  return c;
}

function hireCard(cand, s) {
  const { body } = frame('founder', 'good');
  body.append(el('div', 'card-kicker', `الشهر ${s.month} · فريق`));
  body.append(el('p', 'card-headline', 'مرشح على الطاولة'));
  body.append(el('p', 'card-sub', `${cand.name} · ${roleName(cand.role)} · مهارة ${cand.skill}/10 · راتب ${fmtMoney(cand.salary)}/شهر`));
  body.append(el('p', 'card-sub', `لديك ${fmtMoney(s.cash)}. الراتب يُخصم كل شهر، والتوظيف بلا عمل يُسند يحرق سيولة.`));
  const opts = el('div', 'opt-list');
  const a = el('button', 'big-btn opt-a'); a.type = 'button';
  { const col = el('span', 'opt-col'); col.append(el('span', 'opt-lbl', 'وظّفه الآن'), tagRow(null, 'cash↓ morale↑')); a.append(el('span', 'opt-ico', '1'), col); }
  a.addEventListener('click', () => { s.flags = s.flags || {}; s.flags.hireOfferMonth = s.month; sfx.deal(); vib(20); api.hire(cand.id); });
  const b = el('button', 'big-btn opt-b'); b.type = 'button';
  { const col = el('span', 'opt-col'); col.append(el('span', 'opt-lbl', 'ليس الآن'), tagRow(null, 'cash↑')); b.append(el('span', 'opt-ico', '2'), col); }
  b.addEventListener('click', () => { s.flags = s.flags || {}; s.flags.hireOfferMonth = s.month; sfx.click(); render(); });
  opts.append(a, b); body.append(opts);
}

export function render() {
  if (!root || busy || queue.length) return;
  const s = S();
  if (!s || s.gameOver) { root.textContent = ''; return; }
  if (s.pendingCrisis) { crisisCard(); return; }
  // V2 طور 8: بطاقة حسم الشهر تُعرض مرة واحدة في الشهر المستحق، قبل قرار الشهر.
  const stl = monthSettlement(s);
  if (stl && (!s.flags || s.flags.settleDone !== s.month)) { settleCard(stl, s); return; }
  const cand = hireOffer(s);
  if (cand) { hireCard(cand, s); return; }
  decisionCard();
}
