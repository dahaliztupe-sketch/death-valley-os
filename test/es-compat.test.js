// حارس توافق: كود الطرف الأول يجب أن يُحلَّل على WebView قديم (Chrome < 66).
// يمنع رجوع صنف «الشاشة السوداء»: ?. و?? و= { } المدمرة الحديثة تقتل كل شجرة الوحدات.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BAD = [
  [/\?\.[a-zA-Z_$[(\s]/, 'optional chaining (Chrome 80+)'],
  [/\?\?/, 'nullish coalescing (Chrome 80+)'],
];
// ملفات مسموح لها: تُحمَّل كسولًا داخل try/catch مع بديل ثابت
const ALLOW = [/js[\\/]scene3d(-office)?\.js$/];

const files = [];
const walk = (dir) => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { if (n !== 'vendor' && n !== 'node_modules') walk(p); }
    else if (n.endsWith('.js')) files.push(p);
  }
};
walk('js');

const problems = [];
for (const f of files) {
  if (ALLOW.some((re) => re.test(f))) continue;
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '').replace(/'[^']*'/g, "''").replace(/"[^"]*"/g, '""');
    for (const [re, what] of BAD) {
      if (re.test(code)) problems.push(`${f}:${i + 1} ${what}: ${line.trim().slice(0, 80)}`);
    }
  });
}
if (problems.length) {
  console.error('كود لا يُحلَّل على WebView قديم:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log('es-compat OK', files.length, 'ملفًا');
