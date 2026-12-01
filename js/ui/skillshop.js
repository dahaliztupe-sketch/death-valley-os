// تبويب المهارات والمتجر: مهاراتك وندرتها، شجرة الشراء بحسب المستوى، وأدوات.
import { qs, el, fmtMoney } from '../lib/dom.js';
import { SKILLS, TOOLS, TIERS, MAX_SKILLS, skillById, ensureProg, levelOf, xpForLevel, canBuy, buy, activeFx } from '../data/skills.js';

const FX_LABELS = { burnCut: 'تخفيض الحرق', mentalRegen: 'نفسية/شهر', healthRegen: 'صحة/شهر', pmfDrift: 'ملاءمة/شهر', debtDrift: 'دين تقني/شهر', loyaltyDrift: 'ولاء/شهر', soften: 'تخفيف خسائر الأزمات' };
const INTENT_NAMES = { sales_push: 'المبيعات', launch_feature: 'إطلاق الميزات', refactor: 'إعادة الهيكلة', fundraise: 'التمويل', partnership: 'الشراكات', marketing: 'التسويق', pivot: 'التحول', focus_retention: 'الاحتفاظ بالعملاء', raise_prices: 'رفع الأسعار', expand: 'التوسع' };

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

  const mine = el('div', 'panel');
  mine.appendChild(el('h3', '', 'مهاراتك'));
  for (const id of p.skills) {
    const s = skillById(id); const t = TIERS[s.tier];
    const row = el('div', 'sk-row');
    row.innerHTML = `<span class="sk-tier" style="background:${t.color}">${t.name}</span> <b>${s.name}</b>${id === p.startSkill ? ' <span class="sk-sub">(ابتدائية)</span>' : ''}<div class="sk-sub">${s.real}</div><div class="sk-fx">${fxText(s.fx, t.mult)}</div>`;
    mine.appendChild(row);
  }
  host.appendChild(mine);

  const shop = el('div', 'panel');
  shop.appendChild(el('h3', '', 'متجر المهارات (دورات وتدريب)'));
  for (const tier of ['common', 'rare', 'unique', 'legendary']) {
    const t = TIERS[tier];
    shop.appendChild(el('div', 'sk-tierhead', `${t.name} — ${fmtMoney(t.price)} • مستوى ${t.minLevel}+`));
    for (const s of SKILLS.filter(x => x.tier === tier)) {
      const c = canBuy(state, 'skill', s.id);
      const row = el('div', 'sk-row');
      row.innerHTML = `<b>${s.name}</b><div class="sk-sub">${s.real}</div><div class="sk-fx">${fxText(s.fx, t.mult)}</div>`;
      const b = el('button', 'btn-3d sk-buy', p.skills.includes(s.id) ? 'مملوكة' : c.ok ? `اشترِ ${fmtMoney(c.price)}` : c.why);
      b.disabled = !c.ok;
      b.addEventListener('click', () => { const r = buy(state, 'skill', s.id); if (r.ok) onChange(`تعلمت «${s.name}» مقابل ${fmtMoney(r.price)}.`); });
      row.appendChild(b); shop.appendChild(row);
    }
  }
  host.appendChild(shop);

  const tools = el('div', 'panel');
  tools.appendChild(el('h3', '', 'متجر الأدوات'));
  for (const t of TOOLS) {
    const c = canBuy(state, 'tool', t.id);
    const row = el('div', 'sk-row');
    row.innerHTML = `<b>${t.name}</b><div class="sk-sub">${t.real}</div><div class="sk-fx">${fxText(t.fx, 1)}</div>`;
    const b = el('button', 'btn-3d sk-buy', p.tools.includes(t.id) ? 'مملوكة' : c.ok ? `اشترِ ${fmtMoney(c.price)}` : c.why);
    b.disabled = !c.ok;
    b.addEventListener('click', () => { const r = buy(state, 'tool', t.id); if (r.ok) onChange(`اشتريت «${t.name}» مقابل ${fmtMoney(r.price)}.`); });
    row.appendChild(b); tools.appendChild(row);
  }
  host.appendChild(tools);
}
