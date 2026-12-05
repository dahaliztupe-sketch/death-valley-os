// الشريط العلوي وشريط الأخبار العاجلة.

import { qs, fmtMoney, clamp } from '../lib/dom.js';
import { computeRunway, avgLoyalty } from '../engine/state.js';
import { refreshShellStrip } from './shell.js';
import { monthGoal } from '../data/progress.js';

const prev = {};

function setStat(id, text, level = '') {
  const box = qs(id);
  if (!box) return;
  const v = box.querySelector('.hud-value');
  if (v.textContent !== text) {
    const a = parseFloat((v.textContent || '').replace(/[^0-9.\-]/g, '')), b = parseFloat(text.replace(/[^0-9.\-]/g, ''));
    const pre = text.match(/^[^0-9\-]*/)[0], suf = text.match(/[^0-9.]*$/)[0];
    if (isFinite(a) && isFinite(b) && a !== b && !matchMedia('(prefers-reduced-motion: reduce)').matches && /^[$\d\-]/.test(text) && (v.textContent || '').endsWith(suf)) {
      const t0 = performance.now(), dec = (text.match(/\.(\d+)/) || [,''])[1].length;
      const step = (t) => { const k = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - k, 3); v.textContent = pre + (a + (b - a) * e).toFixed(dec) + suf; if (k < 1) requestAnimationFrame(step); else v.textContent = text; };
      requestAnimationFrame(step);
    } else v.textContent = text;
    v.classList.remove('flicker');
    void v.offsetWidth;
    v.classList.add('flicker');
  }
  v.classList.toggle('danger', level === 'danger');
  v.classList.toggle('warn', level === 'warn');
}

export function updateHUD(state) {
  setStat('#hud-cash', fmtMoney(state.cash), state.cash < 0 ? 'danger' : state.cash < 3000 ? 'warn' : '');
  setStat('#hud-mrr', fmtMoney(state.mrr));
  setStat('#hud-pmf', `${Math.round(state.pmf)}%`, state.pmf < 30 ? 'danger' : state.pmf < 45 ? 'warn' : '');
  const runway = computeRunway(state);
  const runwayText = runway === Infinity ? '∞' : runway < 1 ? '<1' : `${Math.floor(runway)}`;
  setStat('#hud-runway', runwayText, runway !== Infinity && runway < 2 ? 'danger' : runway < 4 ? 'warn' : '');
  setStat('#hud-month', String(state.month));
  const vit = { health: state.health, mental: state.mental, loyalty: state.employees.length ? avgLoyalty(state) : 100 };
  for (const [k, val] of Object.entries(vit)) {
    const box = qs('#vital-' + k); if (!box) continue; const v = Math.round(clamp(val, 0, 100));
    const bar = box.querySelector('.v-bar'); bar.setAttribute('aria-valuenow', v); bar.querySelector('i').style.width = v + '%';
    box.classList.toggle('low', v < 30); box.classList.toggle('mid', v >= 30 && v < 55);
  }
  const g = qs('#month-goal'); if (g) g.textContent = monthGoal(state);
  refreshShellStrip(state);
}

export function pushTicker(items) {
  const t = qs('#ticker');
  if (!t || !items.length) return;
  tickerMemory.push(...items);
  while (tickerMemory.length > 12) tickerMemory.shift();
  t.textContent = tickerMemory.join('   •••   ');
  t.style.animation = 'none';
  void t.offsetWidth;
  t.style.animation = '';
}

const tickerMemory = [];

// سجل الأخبار: لمس الشريط يفتح لوحة بآخر 40 خبرًا بشهورها، فلا يضيع سطر سريع
export function wireTickerHistory(getState) {
  const wrap = qs('#ticker-wrap'), sheet = qs('#news-sheet'), list = qs('#news-list'), closeBtn = qs('#news-close');
  if (!wrap || !sheet || !list || !closeBtn || wrap.dataset.wired) return;
  wrap.dataset.wired = '1';
  const open = () => {
    const st = typeof getState === 'function' ? getState() : null;
    const log = st && Array.isArray(st.newsLog) ? st.newsLog : [];
    list.textContent = '';
    if (!log.length) {
      const empty = document.createElement('div'); empty.className = 'news-empty'; empty.textContent = 'لا أخبار بعد؛ الشريط يحفظ ما يمر عليك من هنا.';
      list.append(empty);
    } else {
      for (const e of [...log].reverse()) {
        const row = document.createElement('div'); row.className = 'news-row';
        const m = document.createElement('span'); m.className = 'news-m'; m.textContent = `شهر ${e.m}`;
        const t = document.createElement('span'); t.className = 'news-t'; t.textContent = e.t;
        row.append(m, t); list.append(row);
      }
    }
    sheet.classList.remove('hidden');
  };
  const close = () => sheet.classList.add('hidden');
  wrap.addEventListener('click', open);
  wrap.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } });
  closeBtn.addEventListener('click', close);
  sheet.addEventListener('click', (ev) => { if (ev.target === sheet) close(); });
}

// شرح تفاعلي: لمس أي عداد أو شريط يطبع سطرًا يشرحه في الطرفية (تعليم سياقي بدل جولة إجبارية).
const STAT_HELP = {
  '#hud-cash': 'السيولة: ما في جيبك بعد كل شيء. تصل صفرًا يعني إفلاسًا فوريًا.',
  '#hud-mrr': 'الإيراد الشهري: ما يدخل كل شهر من الاشتراكات. ينمو بقراراتك ويخفف الحرق.',
  '#hud-pmf': 'ملاءمة السوق: كم يحتاج السوق منتجك فعلًا. تحت 30% البيع شاق، وفوق 60% النمو يجرّك.',
  '#hud-runway': 'شهور متبقية: كم شهرًا تصمد بهذا الحرق بلا دخل جديد. ∞ تعني أن دخلك يغطي مصروفك حاليًا.',
  '#hud-month': 'الشهر: عمر شركتك. الهدف أن تنجو ستين شهرًا، أو تقتنص عرضًا يغيّر مصيرك قبلها.',
};
const VITAL_HELP = {
  '#vital-health': 'صحة: جسدك رأس مالك الحقيقي. ينزل بالسهر والضغط، وانتهاؤه ينهي كل شيء.',
  '#vital-mental': 'ذهن: صفاؤك النفسي. القرارات الصعبة تكلفه، وانهياره قد يوقف الشركة قبل الإفلاس.',
  '#vital-loyalty': 'ولاء: ثقة فريقك. ينزل كثيرًا فيرحلون معًا، ولا شركة بلا فريق.',
};

let helpEl = null, helpTimer = 0;
function showHudHelp(text) {
  if (!helpEl) {
    helpEl = document.createElement('div');
    helpEl.className = 'ftue-tip hud-help';
    const span = document.createElement('span'); span.className = 'ftue-txt';
    const ok = document.createElement('button'); ok.className = 'ftue-skip'; ok.type = 'button'; ok.textContent = 'فهمت';
    ok.addEventListener('click', () => hideHudHelp());
    helpEl.append(span, ok);
    document.body.append(helpEl);
  }
  helpEl.querySelector('.ftue-txt').textContent = text;
  helpEl.classList.remove('hidden');
  clearTimeout(helpTimer);
  helpTimer = setTimeout(hideHudHelp, 7000);
}
function hideHudHelp() { if (helpEl) helpEl.classList.add('hidden'); clearTimeout(helpTimer); }

export function initHudHelp() {
  for (const [id, text] of Object.entries({ ...STAT_HELP, ...VITAL_HELP })) {
    const box = qs(id);
    if (!box) continue;
    box.style.cursor = 'pointer';
    box.addEventListener('click', () => showHudHelp(text));
  }
}
