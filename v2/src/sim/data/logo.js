// هوية الشركة: شعار يصممه اللاعب (شكل + لون + رمز). بيانات خالصة، تُخزَّن مع المؤسس على الجهاز فقط.
export const LOGO_SHAPES = [
  { id: 'circle', name: 'دائرة' },
  { id: 'square', name: 'مربع' },
  { id: 'hex', name: 'سداسي' },
  { id: 'shield', name: 'درع' },
  { id: 'diamond', name: 'معيّن' },
  { id: 'tri', name: 'مثلث' },
];
export const LOGO_COLORS = [
  { id: 'green', name: 'أخضر', hex: '#3dffa0' },
  { id: 'amber', name: 'كهرماني', hex: '#ffb03d' },
  { id: 'blue', name: 'أزرق', hex: '#4da3ff' },
  { id: 'red', name: 'أحمر', hex: '#ff5a5a' },
  { id: 'violet', name: 'بنفسجي', hex: '#b48bff' },
  { id: 'white', name: 'أبيض', hex: '#e8f0ee' },
];
export const LOGO_GLYPHS = [
  { id: 'bolt', name: 'برق', d: 'M13 2 5 14h6l-2 8 10-13h-6z' },
  { id: 'leaf', name: 'ورقة', d: 'M5 19C5 9 11 4 20 4c0 9-5 15-15 15zm0 0 8-8' },
  { id: 'star', name: 'نجمة', d: 'm12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 17l-5.6 3 1.3-6.2L3 9.5l6.3-.7z' },
  { id: 'wave', name: 'موجة', d: 'M3 12c3-6 6-6 9 0s6 6 9 0' },
  { id: 'dot', name: 'نقطة', d: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z' },
  { id: 'arrow', name: 'سهم', d: 'M5 19 19 5m0 0H9m10 0v10' },
  { id: 'bars', name: 'أعمدة', d: 'M6 20V12m6 8V5m6 15V9' },
  { id: 'ring', name: 'حلقة', d: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z' },
];
export const DEFAULT_LOGO = { shape: 'hex', color: 'green', glyph: 'bolt' };

const SHAPE_PATH = {
  circle: 'M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21z',
  square: 'M3 3h18v18H3z',
  hex: 'M12 1.5 21 6.75v10.5L12 22.5 3 17.25V6.75z',
  shield: 'M12 1.5 20.5 4.5v7c0 5-3.6 8.6-8.5 10-4.9-1.4-8.5-5-8.5-10v-7z',
  diamond: 'M12 1.5 22.5 12 12 22.5 1.5 12z',
  tri: 'M12 2.5 22 20.5H2z',
};

function pick(list, id, fallback) {
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return fallback;
}

// يعيد قيمة سليمة دائمًا (حفظ قديم أو قيمة تالفة ترجع إلى الافتراضي).
export function normalizeLogo(l) {
  const o = l && typeof l === 'object' ? l : {};
  return {
    shape: pick(LOGO_SHAPES, o.shape, pick(LOGO_SHAPES, DEFAULT_LOGO.shape)).id,
    color: pick(LOGO_COLORS, o.color, pick(LOGO_COLORS, DEFAULT_LOGO.color)).id,
    glyph: pick(LOGO_GLYPHS, o.glyph, pick(LOGO_GLYPHS, DEFAULT_LOGO.glyph)).id,
  };
}

// SVG نصي آمن: كل القيم من قوائم ثابتة، لا نص من اللاعب فيه.
export function logoSvg(logo, size) {
  const l = normalizeLogo(logo);
  const hex = pick(LOGO_COLORS, l.color).hex;
  const g = pick(LOGO_GLYPHS, l.glyph);
  const px = size || 48;
  return '<svg class="co-logo" width="' + px + '" height="' + px + '" viewBox="0 0 24 24" role="img" aria-label="شعار الشركة">' +
    '<path d="' + SHAPE_PATH[l.shape] + '" fill="' + hex + '" fill-opacity="0.16" stroke="' + hex + '" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<g transform="translate(6 6) scale(0.5)"><path d="' + g.d + '" fill="none" stroke="' + hex + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
}
