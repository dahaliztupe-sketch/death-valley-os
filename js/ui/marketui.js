// V2 طور 11 (النصف الثاني): شاشة السوق — عالم كبير يُبنى بنفسه، بلا خادم وبلا بيانات لاعبين.
// قراءة فقط في هذه الخطوة: الأرقام تُحسب من محاكاة محلية حتمية في js/data/market.js.

import { el } from '../lib/dom.js';
import { sfx } from '../lib/sfx.js';
import { marketSnapshot } from '../data/market.js';

export function openMarket(getState, onClose) {
  const s = getState();
  if (!s) return null;
  const snap = marketSnapshot(s);
  const ov = el('div', 'mkt-overlay');
  ov.id = 'market-screen';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', 'السوق');

  const head = el('div', 'mkt-head');
  head.append(el('h2', 'mkt-title', 'السوق'));
  const close = el('button', 'mkt-close', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', 'إغلاق السوق');
  close.addEventListener('click', () => { sfx.click(); ov.remove(); if (onClose) onClose(); });
  head.append(close);
  ov.append(head);

  const mine = el('div', 'mkt-me');
  mine.append(el('span', 'mkt-me-label', 'حصتك من السوق'));
  mine.append(el('span', 'mkt-me-num', snap.playerShare + '%'));
  const bar = el('div', 'mkt-bar');
  const fill = el('i');
  fill.style.width = Math.min(100, snap.playerShare * 2.2) + '%';
  bar.append(fill);
  mine.append(bar);
  ov.append(mine);

  ov.append(el('p', 'mkt-sub', `${snap.alive} منافسًا نشطًا · ${snap.deaths} خرجوا · ${snap.births} دخلوا · الشهر ${s.month}`));

  const list = el('div', 'mkt-list');
  for (const r of snap.rows) {
    const row = el('div', 'mkt-row');
    const top = el('div', 'mkt-row-top');
    top.append(el('span', 'mkt-name', r.name));
    top.append(el('span', 'mkt-num', r.share + '%'));
    row.append(top);
    row.append(el('div', 'mkt-meta', `${r.founder} · ${r.segment} · سعر ${r.price} · جودة ${r.quality}`));
    const rb = el('div', 'mkt-bar');
    const rf = el('i');
    rf.style.width = Math.min(100, r.share * 2.2) + '%';
    rb.append(rf);
    row.append(rb);
    const mv = r.move > 0.4 ? `▲ ${r.move}` : r.move < -0.4 ? `▼ ${Math.abs(r.move)}` : '—';
    const tag = el('span', 'mkt-move' + (r.move > 0.4 ? ' up' : r.move < -0.4 ? ' down' : ''), mv);
    top.append(tag);
    list.append(row);
  }
  ov.append(list);
  ov.append(el('p', 'mkt-note', 'هذا العالم يُحسب على جهازك من بذرة تشغيلك: لا سيرفر، ولا حساب، ولا يُرسل أي رقم.'));
  document.body.append(ov);
  return ov;
}
