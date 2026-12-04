// V2 طور 11 (النصف الثاني): شاشة السوق — عالم كبير يُبنى بنفسه، بلا خادم وبلا بيانات لاعبين.
// قراءة وأفعال: الأرقام تُحسب من محاكاة محلية حتمية في js/data/market.js.

import { el } from '../lib/dom.js';
import { sfx } from '../lib/sfx.js';
import { marketSnapshot, actionState } from '../data/market.js';

export function openMarket(getState, opts) {
  const s = getState();
  if (!s) return null;
  const o = opts || {};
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
  close.addEventListener('click', () => { sfx.click(); ov.remove(); if (o.onClose) o.onClose(); });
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
    const mv = r.move > 0.4 ? `▲ ${r.move}` : r.move < -0.4 ? `▼ ${Math.abs(r.move)}` : '—';
    top.append(el('span', 'mkt-move' + (r.move > 0.4 ? ' up' : r.move < -0.4 ? ' down' : ''), mv));
    top.append(el('span', 'mkt-num', r.share + '%'));
    row.append(top);
    row.append(el('div', 'mkt-meta', `${r.founder} · ${r.segment} · سعر ${r.price} · جودة ${r.quality}`));
    const rb = el('div', 'mkt-bar');
    const rf = el('i');
    rf.style.width = Math.min(100, r.share * 2.2) + '%';
    rb.append(rf);
    row.append(rb);
    const acts = el('div', 'mkt-acts');
    for (const a of actionState(s, r)) {
      const b = el('button', 'mkt-act' + (a.disabled ? ' off' : ''));
      b.type = 'button';
      b.append(el('span', 'mkt-act-lbl', a.label));
      b.append(el('span', 'mkt-act-cost', `$${a.cost}`));
      if (a.disabled) { b.disabled = true; b.title = a.why; }
      else b.addEventListener('click', () => {
        sfx.deal();
        if (o.onAction) o.onAction(r.id, a.id);
        ov.remove();
        openMarket(getState, o);
      });
      acts.append(b);
    }
    row.append(acts);
    list.append(row);
  }
  ov.append(list);
  ov.append(el('p', 'mkt-note', 'هذا العالم يُحسب على جهازك من بذرة تشغيلك: لا سيرفر، ولا حساب، ولا يُرسل أي رقم.'));
  document.body.append(ov);
  return ov;
}
