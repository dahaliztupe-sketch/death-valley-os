// صفحة الهبوط وإعداد الشركة.

import './lib/polyfill.js';
import './lib/vvh.js';
import { qs, el } from './lib/dom.js';
import { initAudio, sfx } from './lib/sfx.js';
import { makeClip } from './lib/clip.js';
import { BACKGROUNDS } from './data/backgrounds.js';
import { hasSave } from './engine/state.js';
import { restoreIfMissing } from './engine/storage.js';
import { showStorageNotice } from './ui/storage-notice.js';

let selectedBg = 'dropout';

showStorageNotice();
document.addEventListener('pointerdown', initAudio, { once: true });

function openModal() {
  qs('#setup-modal').classList.remove('hidden');
  qs('#founder-name').focus();
}

function closeModal() {
  qs('#setup-modal').classList.add('hidden');
  qs('#btn-new').focus();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !qs('#setup-modal').classList.contains('hidden')) closeModal();
});

function renderBgPicker() {
  const host = qs('#bg-picker');
  host.innerHTML = '';
  for (const bg of BACKGROUNDS) {
    const opt = el('button', `bg-option${bg.id === selectedBg ? ' selected' : ''}`);
    opt.type = 'button';
    opt.setAttribute('aria-pressed', bg.id === selectedBg ? 'true' : 'false');
    opt.innerHTML = `<h3>${bg.name}</h3><p>${bg.desc}</p>
      <p>سيولة $${bg.cash.toLocaleString('en-US')} · PMF ${bg.pmf}% · برمجة ${bg.skills.dev}/10</p>`;
    opt.addEventListener('click', () => {
      sfx.click();
      selectedBg = bg.id;
      renderBgPicker();
    });
    host.appendChild(opt);
  }
}

function start() {
  const founder = qs('#founder-name').value.trim();
  const company = qs('#company-name').value.trim();
  const seed = qs('#seed-code').value.trim();
  const err = qs('#setup-error');
  if (founder.length < 2) { err.textContent = 'اكتب اسم المؤسس.'; return; }
  if (company.length < 2) { err.textContent = 'اكتب اسم الشركة.'; return; }
  sfx.deal();
  localStorage.setItem('dvos_setup', JSON.stringify({
    founderName: founder,
    companyName: company,
    backgroundId: selectedBg,
    seedCode: seed || null,
    why: (document.querySelector('input[name=why]:checked') || {}).value || 'problem',
  }));
  window.location.href = 'game.html';
}

document.addEventListener('DOMContentLoaded', async () => {
  await restoreIfMissing();
  if (hasSave()) qs('#btn-continue').classList.remove('hidden');
  renderBgPicker();
  // الرابط الرئيسي يدخل اللعبة مباشرة: العائد يكمل من غرفة القيادة، والزائر الجديد يرى نافذة التأسيس فورًا.
  if (hasSave()) { window.location.replace('game.html'); return; }
  openModal();
  qs('#btn-new').addEventListener('click', () => { sfx.click(); openModal(); });
  qs('#btn-continue').addEventListener('click', () => { sfx.click(); window.location.href = 'game.html'; });
  qs('#btn-cancel').addEventListener('click', () => { sfx.click(); closeModal(); });
  qs('#btn-start').addEventListener('click', start);
  qs('#setup-modal').addEventListener('click', e => { if (e.target.id === 'setup-modal') closeModal(); });
});

{ const h = document.querySelector('.hero'); const c = makeClip(Math.random() < 0.5 ? 'war' : 'tent', 'hero-clip'); if (h && c) h.insertBefore(c, h.firstChild); }

{ const b = document.querySelector('#btn-daily'); if (b) b.addEventListener('click', () => {
  const d = new Date(), p2 = (n) => String(n).padStart(2, '0');
  const i = document.querySelector('#seed-code'); i.value = `D${String(d.getFullYear()).slice(2)}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
}); }
