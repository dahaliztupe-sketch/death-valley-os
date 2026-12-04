// اختبار تقسيم الأسابيع بلا DOM: ننسخ المنطق نفسه عبر استخراج الدالة من المصدر.
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../js/game.js', import.meta.url), 'utf8');
const m = src.match(/export function weekBeats[\s\S]*?\n}\n/);
let bad = 0; const ok = (c, msg) => { if (!c) { bad++; console.error('FAIL', msg); } };
ok(!!m, 'weekBeats موجودة');
const weekBeats = new Function(m[0].replace('export ', '') + '; return weekBeats;')();
const lines = ['a', 'b', 'c', 'الحرق: 1', 'd', 'e'];
const b = weekBeats(lines, 3);
ok(b.flat().length === lines.length, 'لا سطر مفقود ولا مكرر');
ok(b[b.length - 1][0] === 'الحرق: 1', 'سطر الحرق أول الأسبوع الأخير');
ok(b.length <= 3 && b.every(x => x.length), 'لا أسابيع فارغة');
ok(weekBeats([], 3).length === 0, 'سجل فارغ');
ok(weekBeats(['x'], 3).flat().length === 1, 'سطر واحد');
if (bad) process.exit(1); console.log('weeks ok');
