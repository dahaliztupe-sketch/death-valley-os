// لوحة بذرة العالم: الكود الذي يحكم العالم، وما يتحكم فيه، ونسخه للمشاركة.
import { el } from '../lib/dom.js';
import { isValidSeedCode, normalizeSeedCode } from '../lib/rng.js';

export function renderSeed(state, h = {}) {
  const box = el('div', 'panel seed');
  box.appendChild(el('h3', '', 'بذرة العالم'));
  const code = String(state.seedCode || '—');
  const row = el('div', 'seed-code-row');
  const b = el('b', 'seed-code', code);
  b.setAttribute('dir', 'ltr');
  row.append(b);
  const copy = el('button', 'seed-copy', 'انسخ');
  copy.type = 'button';
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      copy.textContent = 'تم النسخ ✓';
      setTimeout(() => { copy.textContent = 'انسخ'; }, 1600);
    } catch (e) { copy.textContent = 'تعذّر النسخ، انسخه يدويًا.'; }
  });
  row.append(copy);
  box.appendChild(row);
  box.appendChild(el('p', 'seed-line', 'نفس الكود = نفس العالم: نفس المرشحين ونفس الأحداث ونفس الأزمات. من يكتب كودك يلعب ظروفك بالضبط، لا ظروفًا تشبهها.'));
  box.appendChild(el('p', 'seed-line', isValidSeedCode(code)
    ? 'الكود صالح للمشاركة: ستة أحرف من A-Z و2-9.'
    : 'هذا الكود ليس بالصيغة القياسية. لو شاركته بغير صيغته لا يعمل عند غيرك بنفس العالم.'));
  const gal = el('button', 'seed-gallery', 'افتح المعرض');
  gal.type = 'button';
  gal.addEventListener('click', () => { if (typeof h.onGallery === 'function') h.onGallery(); });
  box.append(gal);
  return box;
}

export { normalizeSeedCode, isValidSeedCode };
