// لوحتا الفريق وسوق العمل + المحادثة الفردية.

import { el, qs, fmtMoney } from '../lib/dom.js';
import { portraitHTML, chatLines, roleName, levelName, traitById, ROLES, FOUNDER_PORTRAIT, TRAINING, sendToTraining, promoteEmployee, LEVELS } from '../data/employees.js';
import { sfx } from '../lib/sfx.js';
import { computeBurn } from '../engine/state.js';
import { hirePreview } from '../engine/power.js';
import { leadershipProfile, TONE_LABELS } from '../data/reactions.js';
import { styleProfile } from '../engine/style.js';
import { memoryLine, memoryLines, memoryEntries, relationshipLine, founderLine, founderMemoryLine, founderMemoryEntries } from '../engine/relations.js';
const archLine = (x) => `<div>${x.line}${x.m != null ? ` <span class="arc-month">(شهر ${x.m})</span>` : ''}</div>`;

function statBar(label, value) {
  const cls = value < 30 ? 'low' : value < 55 ? 'mid' : '';
  return `<div class="stat-row"><span>${label}</span><div class="stat-bar"><div class="stat-fill ${cls}" style="width:${Math.round(value)}%"></div></div></div>`;
}

export function renderTeam(state, handlers) {
  const host = qs('#tab-team');
  host.innerHTML = '';
  host.appendChild(el('h2', 'section-title', 'فريقك الحالي'));
  // بطاقة المؤسس: بورتريه رمزي من الخلف (محايد النوع) لأن اللاعب هو المؤسس نفسه.
  const fcard = el('div', 'panel emp-card founder-card');
  fcard.innerHTML = `
    <div class="face"><img src="assets/portraits/${FOUNDER_PORTRAIT.slug}.jpg" alt="بورتريه المؤسس" loading="lazy" style="object-position:${FOUNDER_PORTRAIT.pos}"></div>
    <h3>${state.founder.name} (أنت)</h3>
    <div class="emp-role">المؤسس — ${state.founder.backgroundName}</div>
    ${statBar('صحتك', state.health)}
    ${statBar('استقرارك العقلي', state.mental)}
    ${founderMemoryLine(state) ? `<div class="emp-memory">ذاكرتك: ${founderMemoryLine(state)}</div>` : ''}
    ${founderMemoryEntries(state).length > 1 ? `<details class="emp-archive"><summary>أرشيف ذاكرتك (${founderMemoryEntries(state).length})</summary>${founderMemoryEntries(state).map(archLine).join('')}</details>` : ''}`;
  const lp = leadershipProfile(state);
  const lcard = el('div', 'panel leader-card');
  if (lp) {
    const max = Math.max(...lp.entries.map(e => e.n));
    lcard.innerHTML = `
      <h3>سمعتك القيادية: ${lp.title}</h3>
      <p class="leader-desc">${lp.desc}</p>
      <div class="tone-bars">${lp.entries.map(e => `<div class="stat-row"><span>${e.label} ×${e.n}</span><div class="stat-bar"><div class="stat-fill" style="width:${Math.round(e.n / max * 100)}%"></div></div></div>`).join('')}</div>
      ${lp.open.length ? `<div class="leader-open"><b>خيارات فتحتها بسمعتك:</b><ul>${lp.open.map(g => `<li>${g.text}</li>`).join('')}</ul></div>` : ''}
      ${lp.near.length ? `<div class="leader-near"><b>قريبة من الفتح:</b><ul>${lp.near.map(g => `<li>${g.text}</li>`).join('')}</ul></div>` : ''}
      ${styleProfile(state) ? `<p class="leader-desc valley-reads">الوادي بدأ يقرأ أسلوبك: الأزمات القادمة ستميل لاختبار ما ليس «${TONE_LABELS[styleProfile(state).dom]}» فيك.</p>` : ''}`;
  } else {
    lcard.innerHTML = `<h3>سمعتك القيادية: لم تتشكل بعد</h3><p class="leader-desc">الفريق ما زال يقرأك. كل قرار وأزمة يسجل نبرتك، وبعد عدة قرارات تظهر هنا صورتك، والخيارات الخاصة التي تفتحها.</p>`;
  }
  host.appendChild(lcard);
  const wrap = el('div', 'cards-grid');
  wrap.appendChild(fcard);
  if (!state.employees.length) {
    host.appendChild(wrap);
    host.appendChild(el('p', 'empty-note', 'لا أحد معك بعد. المؤسس وحيد في المرآب — وظّف من سوق العمل عندما تسمح السيولة، وتذكّر: كل راتب يلتهم أشهر بقائك.'));
    return;
  }
  const grid = wrap;
  for (const emp of state.employees) {
    const t = traitById(emp.trait);
    const card = el('div', 'panel emp-card');
    card.innerHTML = `
      <div class="face">${portraitHTML(emp.face, emp.stress)}</div>
      <h3>${emp.name}</h3>
      <div class="emp-role">${roleName(emp.role)} · ${levelName(emp.level)} — منذ ${emp.months} شهر</div>
      <span class="trait-badge" title="${t ? t.desc : ''}">${t ? t.name : ''}</span>
      ${statBar('مهارة', emp.skill * 10)}
      ${statBar('ولاء', emp.loyalty)}
      ${statBar('توتر', emp.stress)}
      ${statBar('غرور', emp.ego)}
      <div class="emp-salary">${fmtMoney(emp.salary)}/شهر</div>
      ${memoryLines(emp).shown.map(l => `<div class="emp-memory">${l}</div>`).join('')}
      ${memoryLines(emp).more > 0 ? `<details class="emp-archive"><summary>+${memoryLines(emp).more} ذكريات أقدم في هذا المكان — افتح الأرشيف</summary>${memoryEntries(emp).map(archLine).join('')}</details>` : ''}
      ${relationshipLine(state, emp) ? `<div class="emp-relation">${relationshipLine(state, emp)}</div>` : ''}
      ${founderLine(state, emp) ? `<div class="emp-memory">${founderLine(state, emp)}</div>` : ''}
      ${emp.trainingUntil ? `<div class="emp-memory">في ${emp.trainingName} حتى الشهر ${emp.trainingUntil} — غائب عن المهام.</div>` : ''}
      ${emp.returnedAt && !emp.trainingUntil ? `<div class="emp-memory emp-warn">عاد من التدريب في الشهر ${emp.returnedAt} وينتظر ترقية أو زيادة — كل شهر بلا مقابل يأخذ من ولائه.</div>` : ''}`;
    const actions = el('div', 'emp-actions');
    const chat = el('button', 'mini-btn', 'محادثة 1:1');
    chat.addEventListener('click', () => { sfx.click(); handlers.onChat(emp); });
    const fire = el('button', 'mini-btn danger', `اطرد (${fmtMoney(emp.salary)})`);
    fire.addEventListener('click', () => { sfx.click(); handlers.onFire(emp); });
    const li = LEVELS.findIndex((l) => l.id === emp.level);
    if (li >= 0 && li < LEVELS.length - 1) {
      const nxt = LEVELS[li + 1];
      const promo = el('button', 'mini-btn', `رقّي`);
      promo.addEventListener('click', () => {
        sfx.click();
        if (card.querySelector('.emp-promo-confirm')) return;
        // تحذير الراتب قبل الترقية: كم يكلف الشهر، وكم شهر بقاء يأخذ منك
        const from = LEVELS[li];
        const newSalary = Math.round((emp.salary * (nxt.salaryMult / from.salaryMult)) / 10) * 10;
        const burnNow = computeBurn(state);
        const burnNext = burnNow + (newSalary - emp.salary);
        const monthsNow = burnNow > 0 ? state.cash / burnNow : Infinity;
        const monthsNext = burnNext > 0 ? state.cash / burnNext : Infinity;
        const danger = monthsNext < 3;
        const box = el('div', 'emp-promo-confirm');
        box.append(el('div', 'emp-memory', `${emp.name} يصبح ${nxt.name} — راتبه الشهري من ${fmtMoney(emp.salary)} إلى ${fmtMoney(newSalary)}.`));
        box.append(el('div', `emp-memory${danger ? ' emp-warn' : ''}`,
          `الحرق الشهري من ${fmtMoney(burnNow)} إلى ${fmtMoney(burnNext)}، `
          + `والأشهر المتبقية تنزل من ${Number.isFinite(monthsNow) ? monthsNow.toFixed(1) : '∞'} إلى ${Number.isFinite(monthsNext) ? monthsNext.toFixed(1) : '∞'}.`
          + (danger ? ' بهذا الرقم لن يبقى لك سوى أشهر قليلة: الترقية قرار سيولة لا مجاملة.' : '')));
        const yes = el('button', 'mini-btn danger', `أكّد الترقية (+${fmtMoney(newSalary - emp.salary)} شهريًا)`);
        yes.addEventListener('click', () => {
          sfx.click();
          const r = promoteEmployee(state, emp.id);
          renderTeam(state, handlers);
          if (!r.ok) return;
          const host2 = qs('#tab-team');
          host2.insertBefore(el('p', 'empty-note', `${emp.name} صار ${nxt.name} براتب ${fmtMoney(r.salary)}. القائد يرفع من حوله، والراتب الشهري ارتفع معه.`), host2.firstChild);
        });
        const no = el('button', 'mini-btn', 'لا، ليس الآن');
        no.addEventListener('click', () => { sfx.click(); box.remove(); });
        box.append(yes, no);
        card.append(box);
      });
      actions.append(promo);
    }
    const train = el('button', 'mini-btn', 'درّب');
    train.addEventListener('click', () => {
      sfx.click();
      if (card.querySelector('.emp-train-menu')) return;
      const menu = el('div', 'emp-train-menu');
      for (const p of TRAINING) {
        const b = el('button', 'mini-btn', `${p.name} — ${fmtMoney(p.cost)}، غياب ${p.months} شهر، مهارة +${p.gain}`);
        b.addEventListener('click', () => {
          const r = sendToTraining(state, emp.id, p.id);
          menu.remove();
          const note = el('div', 'emp-memory', r.ok
            ? `${emp.name} بدأ ${p.name}، يعود بعد ${p.months} شهر بمهارة أعلى.`
            : (r.reason === 'cash' ? 'السيولة لا تكفي لهذا البرنامج.' : (r.reason === 'already' ? 'هو في تدريب بالفعل.' : 'تعذر إرساله.')));
          card.append(note);
        });
        menu.append(b);
      }
      card.append(menu);
    });
    actions.append(chat, train, fire);
    card.appendChild(actions);
    grid.appendChild(card);
  }
  host.appendChild(grid);
}

export function renderMarket(state, handlers) {
  const host = qs('#tab-market');
  host.innerHTML = '';
  const cands = Array.isArray(state.candidates) ? state.candidates : [];
  // شهر بلا مرشحين: لا عنوان معلّق بلا شيء تحته، بل سطر يقول الحقيقة
  if (!cands.length) {
    host.appendChild(el('h2', 'section-title', 'سوق العمل هذا الشهر'));
    host.appendChild(el('p', 'market-empty', 'لا مرشحين هذا الشهر. السوق يرسل طلبات جديدة مع بداية كل شهر.'));
    return;
  }
  host.appendChild(el('h2', 'section-title', 'سوق العمل هذا الشهر'));
  const grid = el('div', 'cards-grid');
  for (const cand of cands) {
    const t = traitById(cand.trait);
    const affordable = state.cash >= cand.salary;
    const preview = hirePreview(cand);
    const card = el('div', 'panel emp-card');
    card.innerHTML = `
      <div class="face">${portraitHTML(cand.face, cand.stress)}</div>
      <h3>${cand.name}</h3>
      <div class="emp-role">${roleName(cand.role)} · ${levelName(cand.level)}</div>
      <span class="trait-badge" title="${t ? t.desc : ''}">${t ? t.name : ''}</span>
      ${statBar('مهارة', cand.skill * 10)}
      ${statBar('ولاء', cand.loyalty)}
      ${statBar('توتر', cand.stress)}
      ${statBar('غرور', cand.ego)}
      <div class="emp-salary">${fmtMoney(cand.salary)}/شهر</div>
      <div class="emp-power" title="القوة التي يضيفها هذا المقعد إلى ميزان القوى"><span class="power-plus" dir="ltr">+${preview.power}</span> قوة · ${preview.fnName}</div>`;
    const actions = el('div', 'emp-actions');
    const hire = el('button', 'mini-btn', 'وظّف');
    hire.disabled = !affordable;
    hire.title = affordable ? '' : 'لا تكفي السيولة لأول راتب';
    hire.addEventListener('click', () => { sfx.click(); handlers.onHire(cand); });
    actions.appendChild(hire);
    card.appendChild(actions);
    grid.appendChild(card);
  }
  host.appendChild(grid);
}

export function openChat(state, emp, onClose) {
  const overlay = qs('#chat-overlay');
  const avg = (ROLES.find(r => r.id === emp.role) || ROLES[0]).baseSalary;
  const lines = chatLines(emp, avg);
  overlay.innerHTML = '';
  const card = el('div', 'panel chat-card');
  card.innerHTML = `
    <div class="face">${portraitHTML(emp.face, emp.stress)}</div>
    <h3>${emp.name}</h3>
    <div class="emp-role">${roleName(emp.role)}</div>`;
  const box = el('div', 'chat-lines');
  for (const l of lines) box.appendChild(el('div', 'chat-line', l));
  const close = el('button', 'btn-3d', 'إغلاق');
  close.addEventListener('click', () => { sfx.click(); overlay.classList.add('hidden'); overlay.innerHTML = ''; onClose && onClose(); });
  card.append(box, close);
  overlay.appendChild(card);
  overlay.classList.remove('hidden');
}
