// المعرض البصري: كل صورة هنا إجرائية من الكود (لا ملف صورة)، وبطاقة المشاركة
// تُرسم على Canvas وتُنزَّل من الجهاز نفسه بلا رفع ولا شبكة.
import { el, fmtMoney } from '../lib/dom.js';
import { portraitHTML } from '../data/employees.js';
import { logoSvg } from '../data/logo.js';
import { shareCardLines } from '../engine/sharecard.js';

export function showGallery(state, h = {}) {
  const old = document.querySelector('.gallery-overlay');
  if (old) old.remove();

  const ov = el('div', 'gallery-overlay');
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', 'المعرض');
  const card = el('div', 'gallery-card');
  const head = el('div', 'gallery-head');
  head.append(el('span', 'gallery-tag', 'GALLERY // PROCEDURAL'));
  const close = el('button', 'gallery-close', 'إغلاق');
  close.type = 'button';
  close.addEventListener('click', () => ov.remove());
  head.append(close);
  card.append(head);

  const body = el('div', 'gallery-body');
  card.append(body);

  // 1) وجوه إجرائية
  body.append(el('div', 'gallery-title', 'وجوه الفريق — صور المشروع نفسها بضغوط مختلفة، ولا صورة مولّدة'));
  const grid = el('div', 'gallery-grid');
  for (let i = 1; i <= 12; i++) {
    const cell = el('div', 'gallery-face');
    cell.innerHTML = portraitHTML({ seed: i * 37, stress: (i * 7) % 60 }, (i * 11) % 60);
    grid.append(cell);
  }
  body.append(grid);

  // 2) شعارك بثلاث أشكال
  body.append(el('div', 'gallery-title', 'شعارك — نفس الشكل بثلاث هيئات'));
  const logos = el('div', 'gallery-logos');
  for (const shape of ['circle', 'shield', 'square']) {
    const cell = el('div', 'gallery-logo');
    cell.innerHTML = logoSvg({ ...(state.founder && state.founder.logo ? state.founder.logo : {}), shape }, 64);
    logos.append(cell);
  }
  body.append(logos);

  // 3) بطاقة المشاركة
  body.append(el('div', 'gallery-title', 'بطاقة المشاركة — تُرسم هنا وتُنزَّل من جهازك'));
  const canvas = document.createElement('canvas');
  canvas.width = 720; canvas.height = 520;
  canvas.className = 'gallery-canvas';
  body.append(canvas);
  drawCard(canvas, state);

  const row = el('div', 'gallery-actions');
  const dl = el('button', 'gallery-dl', 'نزّل البطاقة');
  dl.type = 'button';
  dl.addEventListener('click', () => {
    try {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `death-valley-${state.seedCode || 'card'}.png`;
      a.click();
      dl.textContent = 'تم التنزيل ✓';
      setTimeout(() => { dl.textContent = 'نزّل البطاقة'; }, 1600);
    } catch (e) { dl.textContent = 'تعذّر التنزيل، جرّب ثانية.'; }
  });
  row.append(dl);
  body.append(row);

  ov.append(card);
  document.body.append(ov);
  return ov;
}

// رسم البطاقة: خطوط النص من shareCardLines، والتنسيق هنا.
export function drawCard(canvas, state) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = '#04120f';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.8, H * 0.15, 20, W * 0.8, H * 0.15, W * 0.9);
  glow.addColorStop(0, 'rgba(61,255,160,0.16)');
  glow.addColorStop(1, 'rgba(61,255,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(61,255,160,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  const lines = shareCardLines(state);
  const get = (k) => (lines.find((l) => l.key === k) || {}).value;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#3dffa0';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('DEATH VALLEY OS', W - 34, 56);
  ctx.fillStyle = '#eafff6';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(String(get('company')), W - 34, 112);
  ctx.fillStyle = '#9fd8c8';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(String(get('month')), W - 34, 148);

  const stats = [
    ['التقييم الآن', fmtMoney(get('valuation'))],
    ['إيراد شهري', fmtMoney(get('mrr'))],
    ['الفريق', String(get('team'))],
    ['جولات', String(get('rounds'))],
    ['أسواق', String(get('markets'))],
  ];
  // عمودان ثابتان: التسمية يمينًا والقيمة يسارًا، فلا يتصادم نصّان في RTL
  stats.forEach(([label, val], i) => {
    const y = 208 + i * 44;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8fb3ab';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(label, W - 34, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#eafff6';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(val, 34, y);
  });
  ctx.strokeStyle = 'rgba(61,255,160,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(34, H - 92); ctx.lineTo(W - 34, H - 92); ctx.stroke();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#3dffa0';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`كود العالم: ${get('seed')}`, W - 34, H - 40);
}
