// قائمة أفعال المنافس: تُفتح من لمس علامة على الكرة، وتعرض أرقامه وأفعاله المتاحة بكلفتها وسبب تعطّلها.
// لا تحسب شيئًا: كل رقم من marketSnapshot و actionState، وكل فعل يمر إلى معالج واحد.
import { el, fmtMoney } from '../lib/dom.js';
import { marketSnapshot, actionState } from '../data/market.js';

const TIER = { big: 'كبيرة', mid: 'متوسطة', startup: 'ناشئة' };
const STANCE = { friendly: 'صديقة', neutral: 'محايدة', hostile: 'عدوّة' };

function money(n) {
  const s = el('span', 'money', fmtMoney(n));
  s.setAttribute('dir', 'ltr');
  return s;
}

export function renderRivalMenu(state, node, handlers) {
  const h = handlers || {};
  const rows = (marketSnapshot(state).rows || []);
  const row = rows.find((r) => r.id === (node && node.id));
  if (!row) return null;

  const root = el('div', 'rival-sheet');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', `منافس: ${row.name}`);

  const head = el('div', 'rival-head');
  head.append(el('b', 'rival-name', row.name));
  const close = el('button', 'rival-close', 'إغلاق');
  close.type = 'button';
  close.addEventListener('click', () => { if (typeof h.onClose === 'function') h.onClose(); });
  head.append(close);
  root.append(head);

  root.append(el('div', 'rival-meta',
    `${TIER[row.tier] || row.tier} · ${STANCE[row.stance] || row.stance} · حصة ${row.share}% · جودة ${row.quality}`));

  const comp = { id: row.id, name: row.name, share: row.share / 100, quality: row.quality, price: row.price, tier: row.tier, stance: row.stance };
  const list = el('div', 'rival-actions');
  for (const a of actionState(state, comp)) {
    const item = el('div', 'rival-action' + (a.disabled ? ' off' : ''));
    const btn = el('button', 'rival-btn');
    btn.type = 'button';
    btn.append(el('span', 'rival-btn-label', a.label));
    btn.append(money(a.cost));
    if (a.disabled) btn.disabled = true;
    btn.addEventListener('click', () => { if (typeof h.onAction === 'function') h.onAction(row.id, a.id); });
    item.append(btn);
    if (a.disabled && a.why) item.append(el('div', 'rival-why', a.why));
    list.append(item);
  }
  root.append(list);
  root.append(el('p', 'rival-note', 'فعل واحد لكل منافس في الشهر. الأثر يُطبَّق فورًا على أرقامك وأرقامه.'));
  return root;
}
