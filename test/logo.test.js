import { normalizeLogo, logoSvg, DEFAULT_LOGO, LOGO_SHAPES, LOGO_COLORS, LOGO_GLYPHS } from '../js/data/logo.js';
import { newGame } from '../js/engine/state.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('FAIL', m); } };
ok(JSON.stringify(normalizeLogo(undefined)) === JSON.stringify(DEFAULT_LOGO), 'default for missing');
ok(normalizeLogo({ shape: '<script>', color: 'x', glyph: 1 }).shape === DEFAULT_LOGO.shape, 'bad shape falls back');
for (const sh of LOGO_SHAPES) for (const c of LOGO_COLORS) for (const g of LOGO_GLYPHS) {
  const svg = logoSvg({ shape: sh.id, color: c.id, glyph: g.id }, 40);
  ok(svg.startsWith('<svg') && svg.endsWith('</svg>') && !/script|on\w+=/i.test(svg), 'svg safe ' + sh.id + c.id + g.id);
}
const st = newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout', logo: { shape: 'tri', color: 'red', glyph: 'star' } });
ok(st.founder.logo.shape === 'tri' && st.founder.logo.color === 'red', 'logo stored on founder');
ok(newGame({ founderName: 'ا', companyName: 'ب', backgroundId: 'dropout' }).founder.logo.shape === DEFAULT_LOGO.shape, 'no logo = default');
if (bad) process.exit(1); console.log('logo ok (' + (LOGO_SHAPES.length * LOGO_COLORS.length * LOGO_GLYPHS.length) + ' combos)');
