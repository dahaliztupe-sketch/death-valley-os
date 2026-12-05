// لوحة التوزيع: خمس وظائف، رؤوسها، وقوتها، وميزان مقابل أقوى منافس.
// قراءة فقط هذه الخطوة: كل رقم يأتي من المحرك (js/engine/power.js)، والواجهة لا تحسب شيئًا.
import { el, fmtMoney } from '../lib/dom.js';
import { countHeads, countNoun } from '../lib/ar.js';
import { FUNCTIONS, distributionOf, balance, comparison, PLANS, planById, CAMPAIGN, campaignOf } from '../engine/power.js';
import { marketSnapshot } from '../data/market.js';

function strongestRival(state) {
  try {
    const rows = (marketSnapshot(state).rows || []).filter((r) => !r.me);
    if (!rows.length) return null;
    return rows.slice().sort((a, b) => (b.share || 0) - (a.share || 0))[0];
  } catch { return null; }
}

// المال في جملة عربية يُقلب: نعزله LTR حتى يظهر $600 لا 600$
function money(n) {
  const span = el('span', 'money', fmtMoney(n));
  span.setAttribute('dir', 'ltr');
  return span;
}

export function renderDistribution(state, handlers) {
  const h = handlers || {};
  const d = distributionOf(state);
  const rival = strongestRival(state);
  const b = balance(state, rival);
  const maxPower = Math.max(1, ...FUNCTIONS.map((f) => d[f.id].power));

  const root = el('div', 'dist-panel');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'توزيع الفريق وميزان القوى');

  root.appendChild(el('h2', 'section-title', 'التوزيع'));
  root.appendChild(el('p', 'dist-summary',
    `${countNoun((state.employees || []).length, 'موظف واحد', 'موظفان', 'موظفين', 'موظفًا', 'لا موظفين')} على ${FUNCTIONS.length} وظائف · مجموع القوة ${b.mine}`));

  const list = el('div', 'dist-list');
  for (const f of FUNCTIONS) {
    const row = d[f.id];
    const item = el('div', 'dist-row');
    const head = el('div', 'dist-head');
    head.append(el('span', 'dist-name', f.name));
    head.append(el('span', 'dist-count', countHeads(row.heads)));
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

  // مقارنة كاملة مع أقوى منافس: أربعة صفوف، كل رقم من المحرك أو من صف السوق
  const cmp = rival ? comparison(state, rival) : [];
  if (cmp.length) {
    const table = el('div', 'compare');
    table.append(el('div', 'compare-title', `مقارنة مع ${rival.name}`));
    const head = el('div', 'compare-row compare-head');
    head.append(el('span', 'compare-label', 'البند'));
    head.append(el('span', 'compare-mine', 'أنت'));
    head.append(el('span', 'compare-theirs', 'هم'));
    table.append(head);
    for (const r of cmp) {
      const row = el('div', 'compare-row');
      row.append(el('span', 'compare-label', r.label));
      // قيمة غائبة (null) تُعرض «—» بلا لون فوز أو خسارة: لا ندّعي رقمًا لا نملكه
      const noTheirs = r.unit !== 'text' && r.theirs === null;
      const mine = el('span', 'compare-mine' + (r.unit === 'text' ? '' : (r.mine >= r.theirs ? ' win' : ' lose')));
      const theirs = el('span', 'compare-theirs' + (r.unit === 'text' || noTheirs ? '' : (r.theirs > r.mine ? ' win' : ' lose')));
      if (r.unit === 'money') {
        mine.append(money(r.mine));
        if (noTheirs) theirs.textContent = '—'; else theirs.append(money(r.theirs));
      } else { mine.textContent = String(r.mine); theirs.textContent = String(r.theirs); }
      row.append(mine, theirs);
      table.append(row);
    }
    root.append(table);
  }

  // خطط التوزيع: الكلفة والأثر ظاهران قبل الدفع، لا في tooltip
  const plans = el('div', 'plans');
  const active = state.plan ? planById(state.plan.id) : null;
  plans.append(el('div', 'plans-title', active ? `خطة هذا الشهر: ${active.name} · ${active.effect}` : 'خطة الشهر: لا شيء، الوزن كما هو'));
  const grid = el('div', 'plans-grid');
  for (const p of PLANS) {
    const isActive = !!(state.plan && state.plan.id === p.id);
    const affordable = (state.cash || 0) >= p.cost;
    const item = el('div', 'plan-item' + (isActive ? ' on' : '') + (affordable || isActive ? '' : ' off'));
    const btn = el('button', 'plan-btn');
    btn.type = 'button';
    btn.append(el('span', 'plan-name', p.name));
    btn.append(money(p.cost));
    if (isActive || !!state.plan || !affordable || (state && state.gameOver)) btn.disabled = true;
    btn.addEventListener('click', () => { if (typeof h.onPlan === 'function') h.onPlan(p.id); });
    item.append(btn);
    item.append(el('div', 'plan-effect', p.effect));
    grid.append(item);
  }
  plans.append(grid);
  plans.append(el('p', 'plans-note', 'الكلفة تُخصم الآن، والأثر يُطبَّق مرة واحدة عند حسم الشهر. خطة واحدة في الشهر.'));
  root.append(plans);

  // حملة النمو: كلفة ومدة وقوة ظاهرة قبل الضغط، والمدة تنتهي وحدها
  const camp = campaignOf(state);
  const campBox = el('div', 'campaign');
  campBox.append(el('div', 'campaign-title', CAMPAIGN.name));
  const meta = el('div', 'campaign-meta');
  meta.append(el('span', '', 'الكلفة '), money(CAMPAIGN.cost));
  meta.append(el('span', '', ` · المدة ${CAMPAIGN.months} أشهر · `));
  meta.append(el('span', 'campaign-power', `القوة +${CAMPAIGN.power} على النمو`));
  campBox.append(meta);
  // الحملة السارية ليست إجراءً: سطر حالة، لا زر معطّل يشبه زرًا متاحًا.
  if (camp) {
    const status = el('div', 'campaign-status');
    status.append(el('span', 'campaign-dot', '●'));
    status.append(el('span', '', `سارية حتى الشهر ${camp.until}`));
    campBox.append(status);
  } else {
    const cbtn = el('button', 'campaign-btn', 'أطلق الحملة');
    cbtn.type = 'button';
    if ((state.cash || 0) < CAMPAIGN.cost || state.gameOver) cbtn.disabled = true;
    cbtn.addEventListener('click', () => { if (typeof h.onCampaign === 'function') h.onCampaign(); });
    campBox.append(cbtn);
  }
  campBox.append(el('p', 'campaign-note', camp
    ? `قوتها محسوبة في الميزان الآن، وتنتهي وحدها في الشهر ${camp.until} بلا إلغاء.`
    : (state.cash || 0) < CAMPAIGN.cost ? 'السيولة لا تكفي كلفتها الآن.' : 'الكلفة تُخصم مرة واحدة، والقوة تظهر في الميزان حتى نهاية المدة.'));
  root.append(campBox);

  root.append(el('p', 'dist-note',
    rival ? `أرقام المنافس من السوق: حصة ${rival.share}%، جودة ${rival.quality}، فئة ${rival.tier === 'big' ? 'كبيرة' : rival.tier === 'mid' ? 'متوسطة' : 'ناشئة'}.`
      : 'لا منافس في السوق بعد، فالميزان يقيسك وحدك.'));

  return root;
}
