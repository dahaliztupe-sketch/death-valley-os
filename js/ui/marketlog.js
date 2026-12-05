// سجل السوق: آخر 12 شهرًا من التعيين والتسريح والاستحواذ في جدول واحد.
// قراءة فقط: الأرقام تأتي من state.marketLog، والأفعال تُمرَّر إلى معالجات تُعطى لنا.

import { el, fmtNum } from '../lib/dom.js';
import { sfx } from '../lib/sfx.js';

const MAX_ROWS = 12;
// علامة الخلية الفارغة (رقم أو ملاحظة غائبة).
const DASH = '-';

// كل نوع معروف له اسم عربي وصفة CSS. أي نوع خارج هذه القائمة يُتجاهل ولا يُسقط الشاشة.
const KINDS = {
  hire: { label: 'تعيين', cls: 'hire' },
  fire: { label: 'تسريح', cls: 'fire' },
  acquire: { label: 'استحواذ', cls: 'acquire' },
  rival: { label: 'فعل منافس', cls: 'rival' },
};

const COLUMNS = ['الشهر', 'الحركة', 'العدد', 'الكلفة', 'الملاحظة'];

// المرشحات: كل نوع معروف + «الكل». الترتيب ثابت حتى لا تتحرك الأزرار بين الرسمات.
// label كامل للشاشات الواسعة، وshort للهواتف الضيقة حتى تُحمل الشرائح الخمس في صف واحد بلا قصّ
export const FILTERS = [
  { id: 'all', label: 'الكل', short: 'الكل' },
  { id: 'hire', label: 'تعيين', short: 'تعيين' },
  { id: 'fire', label: 'تسريح', short: 'تسريح' },
  { id: 'acquire', label: 'استحواذ', short: 'استحواذ' },
  { id: 'rival', label: 'فعل منافس', short: 'منافس' },
];

// المرشح المختار يبقى بين الرسمات (اللعبة تعيد رسم اللوحة كل شهر)
let activeFilter = 'all';

// قراءة خالصة: تُرجع الحركات المطابقة فقط. مرشح مجهول يُعامل كـ«الكل» بدل أن يفرّغ الجدول.
export function filterLog(entries, filterId) {
  const list = Array.isArray(entries) ? entries.filter(known) : [];
  if (!filterId || filterId === 'all' || !Object.prototype.hasOwnProperty.call(KINDS, filterId)) return list;
  return list.filter((e) => e.kind === filterId);
}

// نص التصدير: نفس ما يراه اللاعب في الجدول (الأحدث أولًا)، بلا أرقام جديدة.
export function logToText(state, filterId) {
  const s = state || {};
  const rows = filterLog(logOf(s), filterId || 'all').slice().reverse();
  const company = (s.founder && s.founder.company) || s.companyName || 'شركتك';
  const title = `سجل السوق — ${company} — ${monthText(s.month)}`;
  const body = rows.map((e) => [
    monthText(e.month),
    KINDS[e.kind].label,
    countText(e.count),
    costText(e.cost),
    (typeof e.note === 'string' && e.note) ? e.note : DASH,
  ].join(' | '));
  return [title, COLUMNS.join(' | '), ...body].join('\n') + '\n';
}

// التنزيل: ملف نصي على الجهاز. لا شبكة ولا حساب — بيانات اللاعب لا تخرج من المتصفح.
function downloadText(name, text) {
  try {
    if (typeof Blob !== 'function' || typeof URL === 'undefined' || !document || !document.body) return false;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch { /* تجاهل */ } }, 1000);
    return true;
  } catch { return false; }
}

function known(entry) { return !!entry && typeof entry === 'object' && Object.prototype.hasOwnProperty.call(KINDS, entry.kind); }

// السجل قد يكون غير موجود في حفظ قديم: نقرأه كمصفوفة فارغة بدل أن ننشئ الحقل.
function logOf(state) { return state && Array.isArray(state.marketLog) ? state.marketLog : []; }

// fmtMoney تختصر إلى $12.3K، والسجل يعرض الرقم كاملًا: $12,300.
function costText(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return DASH;
  return n < 0 ? `-$${fmtNum(-n)}` : `$${fmtNum(n)}`;
}

function countText(n) { return typeof n === 'number' && Number.isFinite(n) ? fmtNum(n) : DASH; }

function monthText(n) { return typeof n === 'number' && Number.isFinite(n) ? `الشهر ${n}` : DASH; }

function headRow() {
  const row = el('div', 'marketlog-row marketlog-head-row');
  row.setAttribute('role', 'row');
  for (const label of COLUMNS) {
    const cell = el('span', 'marketlog-cell', label);
    cell.setAttribute('role', 'columnheader');
    row.append(cell);
  }
  return row;
}

function dataRow(entry) {
  const kind = KINDS[entry.kind];
  const row = el('div', `marketlog-row marketlog-${kind.cls}`);
  row.setAttribute('role', 'row');
  const cells = [
    monthText(entry.month),
    kind.label,
    countText(entry.count),
    costText(entry.cost),
    typeof entry.note === 'string' && entry.note ? entry.note : DASH,
  ];
  for (const text of cells) {
    const cell = el('span', 'marketlog-cell', text);
    cell.setAttribute('role', 'cell');
    row.append(cell);
  }
  return row;
}

function actionButton(label, cls, fn) {
  const b = el('button', `mini-btn ${cls}`.trim(), label);
  b.type = 'button';
  b.addEventListener('click', () => { sfx.click(); if (typeof fn === 'function') fn(); });
  return b;
}

export function renderMarketLog(state, handlers) {
  const s = state || {};
  const h = handlers || {};
  const box = el('div', 'panel marketlog');
  box.setAttribute('dir', 'rtl');
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', 'سجل السوق');

  const head = el('div', 'marketlog-title');
  head.append(el('h2', 'section-title', 'سجل آخر 12 شهرًا'));
  head.append(el('span', 'marketlog-month', monthText(s.month)));
  box.append(head);

  const entries = logOf(s).filter(known);
  if (!entries.length) {
    box.append(el('p', 'empty-note', 'لا حركة بعد'));
    return box;
  }

  // شريط المرشحات: الحالة تُقرأ من data-filter، والصفوف تُخفى بـCSS.
  // لا نعيد بناء الجدول عند النقر، فلا يضيع موضع التمرير ولا تُفقد الصفوف.
  box.setAttribute('data-filter', activeFilter);
  const chips = el('div', 'marketlog-filters');
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', 'تصفية سجل السوق');
  for (const f of FILTERS) {
    const n = filterLog(entries, f.id).length;
    const chip = el('button', 'marketlog-chip' + (f.id === activeFilter ? ' on' : ''));
    chip.append(el('span', 'chip-label', f.label), el('span', 'chip-label-short', f.short || f.label));
    chip.type = 'button';
    chip.setAttribute('data-f', f.id);
    chip.setAttribute('aria-pressed', f.id === activeFilter ? 'true' : 'false');
    chip.title = `${n} حركة`;
    chip.addEventListener('click', () => {
      sfx.click();
      activeFilter = f.id;
      box.setAttribute('data-filter', f.id);
      for (const c of box.querySelectorAll('.marketlog-chip')) {
        const on = c.getAttribute('data-f') === f.id;
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
        c.className = 'marketlog-chip' + (on ? ' on' : '');
      }
    });
    const count = el('span', 'marketlog-count', `${n} من ${entries.length}`);
    chip.append(count);
    chips.append(chip);
  }
  box.append(chips);

  // الأحدث أولًا: الشهر الجديد أهم من القديم، والسجل يقصّ الأقدم عند 12.
  const table = el('div', 'marketlog-table');
  table.setAttribute('role', 'table');
  table.append(headRow());
  for (let i = entries.length - 1; i >= 0; i--) table.append(dataRow(entries[i]));
  box.append(table);

  if (s.gameOver === true) {
    // نهاية اللعبة: الجدول للقراءة فقط، بلا أزرار.
    box.append(el('p', 'empty-note', 'انتهت الرحلة. السجل محفوظ للقراءة فقط.'));
    return box;
  }

  // لوحة السجل للقراءة: لا تعيين ولا تسريح من هنا (مكانهم سوق العمل والفريق).
  // صف الأدوات يحمل التصدير وحده، ومساحة النقر 40px على الأقل.
  const acts = el('div', 'marketlog-tools');
  acts.append(
    actionButton('صدّر السجل', 'marketlog-export', () => {
      // يصدّر ما تراه العين الآن: المرشح الحالي نفسه
      downloadText(`سجل-السوق-الشهر-${Number(s.month) || 1}.txt`, logToText(s, activeFilter));
    }),
  );
  box.append(acts);
  return box;
}

// يضيف حركة ويقصّ السجل على أحدث 12. حركة بنوع غير معروف تُتجاهل بلا استثناء.
export function pushMarketLog(state, entry) {
  if (!state || typeof state !== 'object') return null;
  if (!Array.isArray(state.marketLog)) state.marketLog = [];
  if (!known(entry)) return state.marketLog;
  state.marketLog.push(entry);
  if (state.marketLog.length > MAX_ROWS) state.marketLog.splice(0, state.marketLog.length - MAX_ROWS);
  return state.marketLog;
}
