// خارطة المنتج: مهام السوق، الإسناد، والميزات المكتملة.

import { el, qs } from '../lib/dom.js';
import { roleName } from '../data/employees.js';
import { sfx } from '../lib/sfx.js';

export function renderTasks(state, handlers) {
  const host = qs('#tab-product');
  host.innerHTML = '';
  host.appendChild(el('h2', 'section-title', 'مهام هذا الشهر'));
  // حفظ بلا مهام (قديم أو تالف): لوحة فارغة لا انهيار في الرسم
  const tasks = Array.isArray(state && state.tasks) ? state.tasks : [];
  if (!tasks.length) {
    host.appendChild(el('p', 'empty-note', 'لا مهام مفتوحة. السوق سيرسل طلبات جديدة الشهر القادم.'));
  }
  for (const task of tasks) {
    const card = el('div', 'panel task-card');
    const pct = Math.min(100, Math.round((task.progress / task.need) * 100));
    card.innerHTML = `
      <div class="task-head">
        <span class="task-name">${task.name}</span>
        <span class="task-type">${task.typeName} — صعوبة ${task.difficulty}/5</span>
      </div>
      <p class="task-desc">${task.desc} (يحتاج: ${roleName(task.role)})</p>
      <div class="task-progress"><div class="stat-fill" style="width:${pct}%"></div></div>
      <div class="task-foot">
        <span class="task-reward"><b class="chip pmf">PMF +${task.rewards.pmf}</b><b class="chip mrr">MRR +$${task.rewards.mrr}</b><b class="chip debt">دين ${task.rewards.debt >= 0 ? '+' : ''}${task.rewards.debt}</b></span>
      </div>`;
    const foot = card.querySelector('.task-foot');
    const sel = el('select');
    const opts = [['', 'أسنِد إلى...'], ['founder', `المؤسس (${state.founder.name})`]];
    for (const e of state.employees) opts.push([e.id, `${e.name} (${roleName(e.role)})`]);
    for (const [val, label] of opts) {
      const o = el('option', '', label);
      o.value = val;
      sel.appendChild(o);
    }
    sel.value = task.assignee || '';
    sel.addEventListener('change', () => { sfx.click(); handlers.onAssign(task.id, sel.value || null); });
    foot.appendChild(sel);
    host.appendChild(card);
  }

  host.appendChild(el('h2', 'section-title', 'الميزات المنجزة'));
  const features = Array.isArray(state && state.features) ? state.features : [];
  if (!features.length) {
    host.appendChild(el('p', 'empty-note', 'لا ميزات مكتملة بعد. منتجك ما زال وعدًا لم يُوفَ.'));
  } else {
    const list = el('div', 'chat-lines');
    for (const f of features) list.appendChild(el('div', 'chat-line', `✓ ${f}`));
    host.appendChild(list);
  }
}
