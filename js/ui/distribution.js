// لوحة التوزيع: خمس وظائف، رؤوسها، وقوتها، وميزان مقابل أقوى منافس.
// قراءة فقط هذه الخطوة: كل رقم يأتي من المحرك (js/engine/power.js)، والواجهة لا تحسب شيئًا.
import { el } from '../lib/dom.js';
import { FUNCTIONS, distributionOf, balance } from '../engine/power.js';
import { marketSnapshot } from '../data/market.js';

function strongestRival(state) {
  try {
    const rows = (marketSnapshot(state).rows || []).filter((r) => !r.me);
    if (!rows.length) return null;
    return rows.slice().sort((a, b) => (b.share || 0) - (a.share || 0))[0];
  } catch { return null; }
}

export function renderDistribution(state) {
  const d = distributionOf(state);
  const rival = strongestRival(state);
  const b = balance(state, rival);
  const maxPower = Math.max(1, ...FUNCTIONS.map((f) => d[f.id].power));

  const root = el('div', 'dist-panel');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'توزيع الفريق وميزان القوى');

  root.appendChild(el('h2', 'section-title', 'التوزيع'));
  root.appendChild(el('p', 'dist-summary',
    `${(state.employees || []).length} موظفًا على ${FUNCTIONS.length} وظائف · مجموع القوة ${b.mine}`));

  const list = el('div', 'dist-list');
  for (const f of FUNCTIONS) {
    const row = d[f.id];
    const item = el('div', 'dist-row');
    const head = el('div', 'dist-head');
    head.append(el('span', 'dist-name', f.name));
    head.append(el('span', 'dist-count', `${row.heads} ${row.heads === 1 ? 'رأس' : 'رؤوس'}`));
    item.append(head);
    const track = el('div', 'dist-track');
    const fill = el('div', 'dist-fill');
    fill.style.width = `${Math.round((row.power / maxPower) * 100)}%`;
    track.append(fill);
    item.append(track);
    item.append(el('div', 'dist-power', `القوة ${row.power}`));
    list.append(item);
  }
  root.appendChild(list);

  const bal = el('div', 'balance');
  bal.append(el('div', 'balance-title', rival ? `ميزان القوى مقابل ${rival.name}` : 'ميزان القوى'));
  const bar = el('div', 'balance-bar');
  const mine = el('div', 'balance-mine');
  mine.style.width = `${b.minePct}%`;
  const theirs = el('div', 'balance-theirs');
  theirs.style.width = `${b.theirsPct}%`;
  bar.append(mine, theirs);
  bal.append(bar);
  const legend = el('div', 'balance-legend');
  legend.append(el('span', 'bl-mine', `أنت ${b.mine} (${b.minePct}%)`));
  legend.append(el('span', 'bl-verdict', b.verdict));
  legend.append(el('span', 'bl-theirs', `${rival ? rival.name : 'لا منافس'} ${b.theirs} (${b.theirsPct}%)`));
  bal.append(legend);
  root.append(bal);

  root.append(el('p', 'dist-note',
    rival ? `أرقام المنافس من السوق: حصة ${rival.share}%، جودة ${rival.quality}، فئة ${rival.tier === 'big' ? 'كبيرة' : rival.tier === 'mid' ? 'متوسطة' : 'ناشئة'}.`
      : 'لا منافس في السوق بعد، فالميزان يقيسك وحدك.'));

  return root;
}
