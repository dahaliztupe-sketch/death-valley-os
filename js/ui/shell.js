// هيكل الشاشة: رأس (مؤسس يساراً، شعار يميناً، شريحة الشهر) + شريط موارد + شريط سفلي بستة أماكن.
// لا يمس المحرّك: يقرأ الحالة ويعرضها، ويبلّغ عن لمس التبويب عبر onTab.
import { el, fmtMoney, clamp } from '../lib/dom.js';
import { computeRunway } from '../engine/state.js';
import { avatarSvg } from '../data/avatars.js';
import { logoSvg } from '../data/logo.js';

export const SHELL_TABS = [
  { id: 'command', label: 'القيادة', icon: 'command' },
  { id: 'company', label: 'الشركة', icon: 'company' },
  { id: 'team', label: 'الفريق', icon: 'team' },
  { id: 'distribution', label: 'التوزيع', icon: 'distribution' },
  { id: 'market', label: 'السوق', icon: 'market' },
  { id: 'growth', label: 'المنتج', icon: 'growth' },
];

const iconCache = new Map();

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] || '') + (parts[1][0] || '');
}

export function runwayText(state) {
  // computeRunway هو المصدر الوحيد: الحقل المحفوظ state.runway يمكن أن يكون قديمًا
  // (يُكتب مرة عند الإقلاع ثم لا يُحدَّث بعد توظيف)، فكان الشريط يقرأ ∞ واللوحة تقرأ 47.
  let rw;
  try { rw = computeRunway(state); } catch (e) { rw = state.runway; }
  if (rw === undefined) rw = state.runway;
  if (rw === Infinity) return '∞';
  if (typeof rw !== 'number' || !Number.isFinite(rw)) return '—';
  return `${Math.max(0, Math.round(rw))}ش`;
}

async function icon(name, base) {
  if (iconCache.has(name)) return iconCache.get(name);
  try {
    const res = await fetch(`${base}${name}.svg`);
    const svg = await res.text();
    iconCache.set(name, svg);
    return svg;
  } catch (e) {
    return '';
  }
}

// الشريط العلوي يُرسم مرة واحدة عند الإقلاع، فأي تغيير حالة (توظيف، تسريح، شهر)
// يترك أرقامه قديمة. تُنادى من updateHUD بعد كل رسم.
export function refreshShellStrip(state) {
  const strip = typeof document !== 'undefined' && document.querySelector('.shell-strip');
  if (!strip) return;
  const set = (i, text) => {
    const c = strip.children[i];
    const v = c && c.querySelector('.shell-chip-value');
    if (v && v.textContent !== text) v.textContent = text;
  };
  if (!state) return;
  set(0, String(Math.round(state.reputation || 0)));
  set(1, runwayText(state));
  set(2, fmtMoney(state.mrr || 0));
  set(3, fmtMoney(state.cash || 0));
}

function chip(label, value, known) {
  const c = el('div', 'shell-chip' + (known ? ' is-known' : ''));
  c.appendChild(el('span', 'shell-chip-label', label));
  c.appendChild(el('b', 'shell-chip-value', value));
  return c;
}

export async function mountShell(opts = {}) {
  const { getState, onTab, iconBase = 'assets/icons/', mount = document.body } = opts;
  const state = (getState && getState()) || {};

  const header = el('header', 'shell-header');
  header.setAttribute('dir', 'rtl');

  const founder = el('div', 'shell-founder');
  // صورة المؤسس: SVG مختارة من منتقي الشخصيات، لا حرفان من الاسم.
  const avatar = el('div', 'shell-avatar');
  avatar.innerHTML = avatarSvg(state.founder && state.founder.avatar, 38);
  avatar.setAttribute('role', 'img');
  avatar.setAttribute('aria-label', 'صورة المؤسس');
  founder.appendChild(avatar);
  const ring = el('span', 'shell-ring');
  ring.style.setProperty('--p', `${clamp(state.mental || 0, 0, 100)}%`);
  founder.appendChild(ring);

  const company = el('div', 'shell-company');
  // شعار الشركة: نفس الشعار الذي صمّمه اللاعب في التأسيس، لا أول حرف من الاسم.
  const logo = el('div', 'shell-logo');
  logo.innerHTML = logoSvg(state.founder && state.founder.logo, 26);
  company.appendChild(logo);
  company.appendChild(el('span', 'shell-company-name', (state.founder && state.founder.company) || 'شركتك'));

  const month = el('button', 'shell-month');
  month.setAttribute('type', 'button');
  month.appendChild(el('span', 'shell-month-label', 'الشهر'));
  month.appendChild(el('b', 'shell-month-value', String(Math.max(1, Math.round(state.month || 1)))));
  month.addEventListener('click', () => { if (opts.onMonth) opts.onMonth(); });

  // في RTL أول عنصر يقع يميناً: الشعار يميناً، الشهر وسطاً، المؤسس يساراً.
  header.appendChild(company);
  header.appendChild(month);
  header.appendChild(founder);

  const strip = el('div', 'shell-strip');
  strip.setAttribute('dir', 'rtl');
  // ترتيب الإلحاق مقصود: الشريط يتدفق من اليسار، فالسيولة تُلحق أخيراً لتقع في أقصى اليمين.
  strip.appendChild(chip('السمعة', String(Math.round(state.reputation || 0)), true));
  strip.appendChild(chip('المدرج', runwayText(state), true));
  strip.appendChild(chip('الإيراد', fmtMoney(state.mrr || 0), (state.mrr || 0) > 0));
  strip.appendChild(chip('السيولة', fmtMoney(state.cash || 0), true));

  const bar = el('nav', 'shell-bar');
  bar.setAttribute('dir', 'rtl');
  bar.setAttribute('aria-label', 'أقسام اللعبة');
  for (const tab of SHELL_TABS) {
    const btn = el('button', 'shell-tab' + (tab.id === (opts.active || 'command') ? ' is-active' : ''));
    btn.setAttribute('type', 'button');
    btn.dataset.tab = tab.id;
    const svg = await icon(tab.icon, iconBase);
    if (svg) {
      const wrap = el('span', 'shell-tab-icon');
      wrap.innerHTML = svg;
      btn.appendChild(wrap);
    }
    btn.appendChild(el('span', 'shell-tab-label', tab.label));
    btn.addEventListener('click', () => {
      bar.querySelectorAll('.shell-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      if (onTab) onTab(tab.id);
    });
    bar.appendChild(btn);
  }

  const root = el('div', 'shell');
  root.setAttribute('dir', 'rtl');
  root.appendChild(header);
  root.appendChild(strip);
  root.appendChild(bar);
  mount.appendChild(root);

  const applyVars = () => {
    const top = header.getBoundingClientRect().height + strip.getBoundingClientRect().height;
    document.documentElement.style.setProperty('--shell-top', `${Math.round(top)}px`);
    document.documentElement.style.setProperty('--shell-bottom', `${Math.round(bar.getBoundingClientRect().height)}px`);
  };
  applyVars();

  return { root, applyVars, tabs: SHELL_TABS };
}
