// فحص أيقونات بطاقات القرار: كل رمز في js/data له أيقونة SVG مضمّنة،
// ولا واحدة منها تعتمد على خط خارجي أو ملف بعيد.
import fs from 'fs';
import path from 'path';
import { ICON_BY_EMOJI, GLYPH_NAMES, cardIconSvg } from '../js/lib/cardicons.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let fails = 0;
const ok = (cond, label, extra) => {
  if (cond) { console.log('OK  ' + label); return; }
  fails++; console.log('FAIL ' + label + (extra ? ' — ' + JSON.stringify(extra) : ''));
};

// 1) اجمع كل الرموز المستخدمة فعلًا في بيانات اللعبة
const used = new Set();
for (const f of fs.readdirSync(path.join(root, 'js/data'))) {
  if (!f.endsWith('.js')) continue;
  const src = fs.readFileSync(path.join(root, 'js/data', f), 'utf8');
  for (const m of src.matchAll(/\bico:\s*'([^']{1,6})'/g)) used.add(m[1]);
}
ok(used.size >= 20, 'رموز البطاقات موجودة في البيانات', used.size);

// 2) كل رمز له أيقونة: لا مربع فارغ على جهاز بلا خط رموز
const missing = [...used].filter((e) => !cardIconSvg(e));
ok(missing.length === 0, 'كل رمز له أيقونة SVG', missing);

// 3) الأيقونات SVG مضمّنة بلا مصدر خارجي
const bad = [];
for (const name of GLYPH_NAMES) {
  const svg = cardIconSvg(Object.keys(ICON_BY_EMOJI).find((k) => ICON_BY_EMOJI[k] === name));
  if (!svg || !svg.startsWith('<svg')) bad.push({ name, why: 'ليست svg' });
  else if (/https?:|href=|<image|url\(/i.test(svg)) bad.push({ name, why: 'مصدر خارجي' });
}
ok(bad.length === 0, 'الأيقونات مضمّنة بلا خط أو ملف خارجي', bad);
ok(GLYPH_NAMES.length >= 8, 'عدد الأشكال كافٍ لتغطية الرموز', GLYPH_NAMES.length);

// 4) البطاقة ترسم SVG فعليًا، ولا تُرجع الرمز التعبيري كنص
const cardsSrc = fs.readFileSync(path.join(root, 'js/ui/cards.js'), 'utf8');
ok(/cardIconSvg\(/.test(cardsSrc), 'cards.js يستخدم أيقونة SVG', 'cards.js');
ok(!/el\('span', 'opt-ico', v\.ico/.test(cardsSrc), 'لا يُطبع الرمز التعبيري في البطاقة', 'cards.js');
const cssSrc = fs.readFileSync(path.join(root, 'css/cards.css'), 'utf8');
ok(/\.opt-ico svg/.test(cssSrc), 'للأيقونة مقاس داخل الدائرة', 'cards.css');

console.log(fails ? `\n${fails} فحصًا فاشلًا` : '\nكل فحوص الأيقونات ناجحة');
process.exit(fails ? 1 : 0);
