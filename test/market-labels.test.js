// فحص نصوص أزرار السوق: لا قصّ بنقاط («سعّر أرخص م…») ولا سطر واحد يُبتر.
// الفحص على المصدر نفسه: قاعدة CSS لا تمنع الالتفاف، وكل اسم زر قصير بما يكفي لسطرين
// داخل زر بعرض الثلث على شاشة 390px (الخط 10.5px عريض ≈ 14 حرفًا في السطر).
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let fails = 0;
const ok = (cond, label, extra) => {
  if (cond) { console.log('OK  ' + label); return; }
  fails++; console.log('FAIL ' + label + (extra ? ' — ' + JSON.stringify(extra) : ''));
};

const css = fs.readFileSync(path.join(root, 'css/cards.css'), 'utf8');
const mkt = fs.readFileSync(path.join(root, 'js/data/market.js'), 'utf8');

// 1) قاعدة اسم زر السوق موجودة
const rule = (css.match(/\.mkt-act-lbl\s*\{[^}]*\}/) || [''])[0];
ok(rule.length > 0, 'قاعدة .mkt-act-lbl موجودة');
ok(!/white-space:\s*nowrap/.test(rule), 'اسم الزر لا يُحبَس في سطر واحد', rule);
ok(!/text-overflow:\s*ellipsis/.test(rule), 'اسم الزر لا يُقصّ بنقاط', rule);
ok(/white-space:\s*normal/.test(rule), 'اسم الزر يلتف على سطرين', rule);

// 2) كل اسم زر في السوق قصير بما يكفي لسطرين (حد 24 حرفًا)
const labels = [...mkt.matchAll(/label:\s*'([^']+)'/g)].map((m) => m[1]);
ok(labels.length >= 4, 'عدد أزرار السوق المقروءة معقول', labels.length);
const long = labels.filter((l) => l.length > 24);
ok(long.length === 0, 'كل أسماء الأزرار 24 حرفًا أو أقل', long);
const empty = labels.filter((l) => l.trim() === '');
ok(empty.length === 0, 'لا اسم زر فارغ');

// 3) الأسماء التي رآها المستخدم مقصوصة صارت كاملة (بلا كلمات ناقصة)
ok(labels.includes('سعّر أرخص منهم'), 'اسم زر التسعير موجود كاملًا', labels);
ok(labels.includes('استحوذ على الشركة'), 'اسم زر الاستحواذ موجود كاملًا', labels);

if (fails) { console.log('\nفشل ' + fails + ' فحصًا'); process.exit(1); }
console.log('\nكل فحوص أسماء أزرار السوق نجحت (' + labels.length + ' أزرار)');
