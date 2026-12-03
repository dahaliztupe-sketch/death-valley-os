// وحدة الأوامر: شاشة فوسفورية بكتابة متدرجة، اهتزاز عند الردود المصيرية.

import { el, qs } from '../lib/dom.js';
import { sfx } from '../lib/sfx.js';
import { SUGGESTIONS } from '../data/decisions.js';

let outEl = null;
let inputEl = null;
let onSubmit = null;
let typing = Promise.resolve();
let sink = null, instant = false;
export function setSink(fn, inst = false) { sink = fn; instant = inst; }

export function initTerminal(submitHandler) {
  const host = qs('#tab-terminal');
  onSubmit = submitHandler;

  const term = el('div', 'terminal');
  term.id = 'terminal';
  outEl = el('div', 'term-out');

  const chips = el('div', 'term-chips');
  for (const s of SUGGESTIONS) {
    const c = el('button', 'chip', s);
    c.addEventListener('click', () => { sfx.click(); inputEl.value = s; inputEl.focus(); });
    chips.appendChild(c);
  }

  const row = el('div', 'term-input-row');
  const prompt = el('span', 'term-prompt', '>');
  inputEl = el('input', 'term-input');
  inputEl.placeholder = 'اكتب قرار هذا الشهر بجملة واحدة…';
  inputEl.setAttribute('aria-label', 'قرار هذا الشهر');
  inputEl.maxLength = 200;
  const send = el('button', 'btn-3d term-send', 'نفّذ');
  const doSubmit = () => {
    const text = inputEl.value.trim();
    if (!text || !onSubmit) return;
    sfx.click();
    inputEl.value = '';
    onSubmit(text);
  };
  send.addEventListener('click', doSubmit);
  inputEl.addEventListener('keydown', e => { if (e.key === 'Enter') doSubmit(); sfx.keyTick(); });
  row.append(prompt, inputEl, send);

  term.append(outEl, chips, row);
  host.appendChild(term);
}

// كتابة متدرجة سطرًا سطرًا
function typeLine(text, cls) {
  return new Promise(resolve => {
    const line = el('div', `term-line ${cls}`);
    const span = el('span');
    const cursor = el('span', 'cursor', '\u00a0');
    line.append(span, cursor);
    outEl.appendChild(line);
    let i = 0;
    const step = () => {
      const chunk = Math.min(i + 3, text.length);
      span.textContent = text.slice(0, chunk);
      if (chunk % 9 === 0) sfx.typeTick();
      outEl.scrollTop = outEl.scrollHeight;
      i = chunk;
      if (i < text.length) setTimeout(step, 18);
      else { cursor.remove(); resolve(); }
    };
    step();
  });
}

export function print(text, cls = 'term-sys') {
  if (sink) sink(text, cls);
  if (instant) { const l = el('div', `term-line ${cls}`, text); outEl.appendChild(l); return Promise.resolve(); }
  typing = typing.then(() => typeLine(text, cls));
  return typing;
}

export function printInstant(text, cls = 'term-sys') {
  if (sink) sink(text, cls);
  const line = el('div', `term-line ${cls}`, text);
  outEl.appendChild(line);
  outEl.scrollTop = outEl.scrollHeight;
}

// أزرار خيارات الأزمة داخل الطرفية: خياران يختفيان بعد الاختيار.
export function showCrisisChoices(labels, onPick) {
  clearCrisisChoices();
  const row = el('div', 'crisis-choices');
  labels.forEach((label, i) => {
    const b = el('button', `crisis-btn ${i === 0 ? 'c-a' : 'c-b'}`, `${i + 1}. ${label}`);
    b.addEventListener('click', () => { sfx.click(); clearCrisisChoices(); onPick(i); });
    row.appendChild(b);
  });
  outEl.appendChild(row);
  outEl.scrollTop = outEl.scrollHeight;
}

export function clearCrisisChoices() {
  const old = outEl && outEl.querySelector('.crisis-choices');
  if (old) old.remove();
}

export function shakeTerminal() {
  const term = qs('#terminal');
  if (!term) return;
  term.classList.remove('shake');
  void term.offsetWidth;
  term.classList.add('shake');
}

export function staticTransition() {
  const st = qs('#tv-static');
  if (!st) return;
  st.classList.remove('active');
  void st.offsetWidth;
  st.classList.add('active');
  sfx.staticBurst();
}

export function crisisFlash() {
  const f = qs('#crisis-flash');
  if (!f) return;
  f.classList.remove('active');
  void f.offsetWidth;
  f.classList.add('active');
  sfx.alarm();
}
