// شاشة العرض التقديمي: شرائح تُقلَّب بلا كتابة، ثم بطاقة مراجعة المستثمر
// بأضعف بندين. لا رقم هنا إلا ما جاء من js/engine/pitch.js.
import { el, fmtMoney } from '../lib/dom.js';
import { deckFor, pitchReview } from '../engine/pitch.js';

function money(n) {
  const span = el('span', 'money', fmtMoney(n));
  span.setAttribute('dir', 'ltr');
  span.style.unicodeBidi = 'isolate';
  return span;
}

export function showPitch(state, handlers = {}) {
  const existing = document.querySelector('.pitch-overlay');
  if (existing) existing.remove();

  const slides = deckFor(state);
  const review = pitchReview(state);
  let i = 0;

  const overlay = el('div', 'pitch-overlay');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'العرض التقديمي');

  const card = el('div', 'pitch-card');
  const head = el('div', 'pitch-head');
  head.append(el('span', 'pitch-tag', 'PITCH // INVESTOR REVIEW'));
  const close = el('button', 'pitch-close', 'إغلاق');
  close.type = 'button';
  close.addEventListener('click', () => overlay.remove());
  head.append(close);
  card.append(head);

  const body = el('div', 'pitch-body');
  card.append(body);

  const foot = el('div', 'pitch-foot');
  const prev = el('button', 'pitch-nav', '‹ السابق'); prev.type = 'button';
  const next = el('button', 'pitch-nav is-primary', 'التالي ›'); next.type = 'button';
  const counter = el('span', 'pitch-counter', '');
  foot.append(prev, counter, next);
  card.append(foot);

  const renderSlide = () => {
    body.textContent = '';
    const s = slides[i];
    body.append(el('div', 'pitch-slide-title', `${i + 1}/${slides.length} · ${s.title}`));
    for (const row of s.rows) {
      const r = el('div', 'pitch-row');
      r.append(el('span', 'pitch-row-label', row.label));
      if (row.kind === 'money') r.append(money(row.value)); else r.append(el('b', 'pitch-row-value', String(row.value)));
      body.append(r);
    }
    counter.textContent = `${i + 1} من ${slides.length}`;
    prev.disabled = i === 0;
    next.style.display = '';
    next.textContent = i === slides.length - 1 ? 'المراجعة' : 'التالي ›';
  };

  const renderReview = () => {
    body.textContent = '';
    body.append(el('div', 'pitch-slide-title', 'مراجعة المستثمر'));
    const score = el('div', 'pitch-score');
    score.append(el('b', 'pitch-score-num', String(review.score)), el('span', 'pitch-score-of', 'من 100'));
    score.append(el('span', 'pitch-verdict is-' + review.verdict, review.verdictText));
    body.append(score);
    const list = el('div', 'pitch-parts');
    for (const p of review.parts) {
      const row = el('div', 'pitch-part');
      row.append(el('span', 'pitch-part-label', p.label));
      const bar = el('span', 'pitch-part-bar');
      const fill = el('i'); fill.style.width = `${Math.round((p.got / p.max) * 100)}%`;
      bar.append(fill);
      row.append(bar);
      let text = String(p.value);
      if (p.unit === 'months' && typeof p.value === 'number') text = p.value === Infinity ? '∞' : p.value.toFixed(1);
      const v = p.unit === 'money' ? money(p.value) : el('b', 'pitch-part-value', text);
      row.append(v);
      list.append(row);
    }
    body.append(list);
    body.append(el('p', 'pitch-note', `أضعف بندين: ${review.weak.map((w) => w.label).join(' و')}. هذه هي أول جملة يقولها المستثمر.`));
    counter.textContent = 'المراجعة';
    prev.disabled = false;
    // زر إغلاق واحد فقط: «إغلاق» أعلى الشاشة. زر التالي يختفي في المراجعة.
    next.style.display = 'none';
  };

  prev.addEventListener('click', () => { if (i > 0) { i -= 1; renderSlide(); } });
  next.addEventListener('click', () => {
    if (i < slides.length - 1) { i += 1; renderSlide(); }
    else if (document.querySelector('.pitch-score')) overlay.remove();
    else renderReview();
  });
  overlay.addEventListener('click', (ev) => { if (ev.target === overlay) overlay.remove(); });

  renderSlide();
  overlay.append(card);
  document.body.append(overlay);
  return overlay;
}
