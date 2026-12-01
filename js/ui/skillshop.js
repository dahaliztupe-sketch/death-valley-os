// تبويب المهارات والمتجر: مهاراتك وندرتها، شجرة الشراء بحسب المستوى، وأدوات.
import { qs, el, fmtMoney } from '../lib/dom.js';
import { renderFounders } from './codex.js';
import { ACHIEVEMENTS } from '../data/progress.js';
import { HQS, hqIndex, canBuyHq, buyHq } from '../data/hq.js';
import { SKILLS, TOOLS, TIERS, MAX_SKILLS, skillById, ensureProg, levelOf, xpForLevel, canBuy, buy, activeFx } from '../data/skills.js';

const FX_LABELS = { burnCut: 'تخفيض الحرق', mentalRegen: 'نفسية/شهر', healthRegen: 'صحة/شهر', pmfDrift: 'ملاءمة/شهر', debtDrift: 'دين تقني/شهر', loyaltyDrift: 'ولاء/شهر', soften: 'تخفيف خسائر الأزمات' };
const INTENT_NAMES = { sales_push: 'المبيعات', launch_feature: 'إطلاق الميزات', refactor: 'إعادة الهيكلة', fundraise: 'التمويل', partnership: 'الشراكات', marketing: 'التسويق', pivot: 'التحول', focus_retention: 'الاحتفاظ بالعملاء', raise_prices: 'رفع الأسعار', expand: 'التوسع' };

// أيقونة مرسومة (سداسي بحرف أول الاسم): لا تعتمد على خطوط الإيموجي التي تختلف بين الأجهزة
export function iconSvg(name, color, size = 34) {
  const ch = [...name.replace(/^ال/, '')][0] || '؟';
  return `<svg class="sk-svg" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="#0b1512" stroke="${color}" stroke-width="2.4"/><text x="20" y="26" text-anchor="middle" font-size="17" font-weight="700" fill="${color}" font-family="inherit">${ch}</text></svg>`;
}

function fxText(fx, m) {
  const parts = [];
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'intent') for (const [i, x] of Object.entries(v)) parts.push(`${INTENT_NAMES[i] || i} +${Math.round(x * m * 100)}%`);
    else if (['burnCut', 'soften'].includes(k)) parts.push(`${FX_LABELS[k]} ${Math.round(v * m * 1000) / 10}%`);
    else parts.push(`${FX_LABELS[k]} ${v * m > 0 ? '+' : ''}${Math.round(v * m * 10) / 10}`);
  }
  return parts.join(' • ');
}

export function renderSkills(state, onChange) {
  const host = qs('#tab-skills');
  if (!host) return;
  host.innerHTML = '';
  const p = ensureProg(state);
  const lv = levelOf(p.xp);
  const head = el('div', 'panel sk-head');
  const next = xpForLevel(lv + 1);
  head.innerHTML = `<div><b>المستوى ${lv}</b> <span class="sk-sub">خبرة ${p.xp}/${next}</span></div>
    <div class="sk-sub">السيولة ${fmtMoney(state.cash)} • مهارات ${p.skills.length}/${MAX_SKILLS}</div>
    <div class="sk-bar"><i style="width:${Math.min(100, (p.xp - xpForLevel(lv)) / (next - xpForLevel(lv)) * 100)}%"></i></div>`;
  host.appendChild(head);


  const hqp = el('div', 'panel');
  hqp.appendChild(el('h3', '', 'مقر القيادة'));
  const cur = hqIndex(state);
  HQS.forEach((h, i) => {
    const c = canBuyHq(state, h.id);
    const row = el('div', 'sk-row');
    row.innerHTML = `<b>${iconSvg(h.name, i <= cur ? '#5fd38d' : '#9aa7a0', 22)} ${h.name}</b>${i === cur ? ' <span class="sk-sub">(مقرك الآن)</span>' : ''}<div class="sk-sub">${h.desc}</div>`;
    if (i > cur) {
      const b = el('button', 'btn-3d sk-buy', c.ok ? `اشترِ ${fmtMoney(c.price)}` : `${c.why} (${fmtMoney(h.price)})`);
      b.disabled = !c.ok;
      b.addEventListener('click', () => { const r = buyHq(state, h.id); if (r.ok) onChange(`انتقلت إلى «${h.name}» مقابل ${fmtMoney(r.price)}.`); });
      row.appendChild(b);
    }
    hqp.appendChild(row);
  });
  host.appendChild(hqp);

  const mine = el('div', 'panel');
  mine.appendChild(el('h3', '', 'مهاراتك'));
  for (const id of p.skills) {
    const s = skillById(id); const t = TIERS[s.tier];
    const row = el('div', 'sk-row');
    row.innerHTML = `<span class="sk-tier" style="background:${t.color}">${t.name}</span> <b>${iconSvg(s.name, t.color, 22)} ${s.name}</b>${id === p.startSkill ? ' <span class="sk-sub">(ابتدائية)</span>' : ''}<div class="sk-sub">${s.real}</div><div class="sk-fx">${fxText(s.fx, t.mult)}</div>`;
    mine.appendChild(row);
  }
  host.appendChild(mine);

  // شجرة المهارات: صف لكل ندرة (الأسطورية في القمة)، عقدة لكل مهارة، والتفاصيل والشراء في اللوحة السفلية
  const tree = el('div', 'panel sk-tree');
  tree.appendChild(el('h3', '', 'شجرة المهارات'));
  const detail = el('div', 'sk-detail');
  const sel = host._sel && skillById(host._sel) ? host._sel : null;
  const showDetail = (id) => {
    host._sel = id;
    const s = skillById(id); const t = TIERS[s.tier]; const c = canBuy(state, 'skill', id);
    detail.innerHTML = `<div><span class="sk-tier" style="background:${t.color}">${t.name}</span> <b>${iconSvg(s.name, t.color, 22)} ${s.name}</b></div><div class="sk-sub">${s.real}</div><div class="sk-fx">${fxText(s.fx, t.mult)}</div>`;
    const b = el('button', 'btn-3d sk-buy', p.skills.includes(id) ? 'مملوكة' : c.ok ? `اشترِ ${fmtMoney(c.price)}` : `${c.why} (${fmtMoney(t.price)})`);
    b.disabled = !c.ok;
    b.addEventListener('click', () => { const r = buy(state, 'skill', id); if (r.ok) onChange(`تعلمت «${s.name}» مقابل ${fmtMoney(r.price)}.`); });
    detail.appendChild(b);
    tree.querySelectorAll('.sk-node').forEach(n => n.classList.toggle('sel', n.dataset.id === id));
  };
  for (const tier of ['legendary', 'unique', 'rare', 'common']) {
    const t = TIERS[tier];
    const row = el('div', 'sk-trow');
    row.appendChild(el('div', 'sk-tlabel', `${t.name} • مستوى ${t.minLevel}+`));
    const nodes = el('div', 'sk-nodes');
    for (const s of SKILLS.filter(x => x.tier === tier)) {
      const owned = p.skills.includes(s.id); const c = canBuy(state, 'skill', s.id);
      const n = el('button', `sk-node ${owned ? 'owned' : c.ok ? 'avail' : 'locked'}`);
      n.dataset.id = s.id; n.style.setProperty('--tc', t.color);
      n.innerHTML = `<span class="sk-ico">${lv >= t.minLevel || owned ? iconSvg(s.name, t.color) : '<svg width="34" height="34" viewBox="0 0 40 40"><rect x="10" y="18" width="20" height="15" rx="3" fill="none" stroke="#6b7f76" stroke-width="2.4"/><path d="M14 18v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#6b7f76" stroke-width="2.4"/></svg>'}</span><span class="sk-nm">${s.name}</span>`;
      n.addEventListener('click', () => showDetail(s.id));
      nodes.appendChild(n);
    }
    row.appendChild(nodes);
    tree.appendChild(row);
    if (tier !== 'common') tree.appendChild(el('div', 'sk-link'));
  }
  tree.appendChild(detail);
  host.appendChild(tree);
  showDetail(sel || p.skills[0]);

  const tools = el('div', 'panel');
  tools.appendChild(el('h3', '', 'متجر الأدوات'));
  for (const t of TOOLS) {
    const c = canBuy(state, 'tool', t.id);
    const row = el('div', 'sk-row');
    row.innerHTML = `<b>${iconSvg(t.name, '#9aa7a0', 22)} ${t.name}</b><div class="sk-sub">${t.real}</div><div class="sk-fx">${fxText(t.fx, 1)}</div>`;
    const b = el('button', 'btn-3d sk-buy', p.tools.includes(t.id) ? 'مملوكة' : c.ok ? `اشترِ ${fmtMoney(c.price)}` : c.why);
    b.disabled = !c.ok;
    b.addEventListener('click', () => { const r = buy(state, 'tool', t.id); if (r.ok) onChange(`اشتريت «${t.name}» مقابل ${fmtMoney(r.price)}.`); });
    row.appendChild(b); tools.appendChild(row);
  }
  host.appendChild(tools);
  const ach = el('div', 'panel');
  ach.appendChild(el('h3', '', 'الإنجازات'));
  for (const a of ACHIEVEMENTS) {
    const d = (p.ach || []).includes(a.id);
    const row = el('div', 'sk-row');
    row.innerHTML = `<b>${d ? '✔' : '○'} ${a.name}</b> <span class="sk-sub">${a.desc} • +${a.xp} خبرة</span>`;
    ach.appendChild(row);
  }
  host.appendChild(ach);
  renderFounders(host, state, onChange);
}
