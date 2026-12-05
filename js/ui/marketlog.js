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

  const acts = el('div', 'marketlog-acts');
  acts.append(
    actionButton('عيّن', 'marketlog-hire', h.onHire),
    actionButton('سرّح', 'marketlog-fire danger', h.onFire),
    actionButton('صفِّ الكل', 'marketlog-clear', h.onClearLog),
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
