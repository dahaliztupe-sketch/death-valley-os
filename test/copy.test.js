// اختبار النصوص والأسماء: يمنع نصوصًا فارغة أو مكررة أو غير مترجمة،
// ويمنع أن يختلف اسم الوجهة الواحدة بين الشريط السفلي وشريط الدرج.
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let fails = 0;
const ok = (cond, label, extra) => {
  if (cond) { console.log('OK  ' + label); return; }
  fails++; console.log('FAIL ' + label + (extra ? ' — ' + JSON.stringify(extra) : ''));
};

// 1) تبويبات الصفحة من game.html: data-tab => النص
const html = read('game.html');
const pageTabs = {};
for (const m of html.matchAll(/<button class="tab-btn[^"]*"[^>]*data-tab="([^"]+)"[^>]*>([^<]*)<\/button>/g)) {
  pageTabs[m[1]] = m[2].trim();
}
const pageIds = Object.keys(pageTabs);
ok(pageIds.length >= 7, 'تبويبات الصفحة موجودة', pageIds);
ok(pageIds.every((k) => pageTabs[k].length > 0), 'لا تبويب بنص فارغ', pageIds.filter((k) => !pageTabs[k]));
ok(new Set(Object.values(pageTabs)).size === pageIds.length, 'لا اسمين متطابقين داخل شريط التبويبات', Object.values(pageTabs));

// 2) كل صفحة لها تبويب، وكل تبويب له صفحة (لا وجهة ميتة)
const pageDivs = [...html.matchAll(/id="tab-([^"]+)"/g)].map((m) => m[1]);
ok(pageDivs.length === pageIds.length && pageIds.every((k) => pageDivs.includes(k)),
  'كل تبويب له صفحة وكل صفحة لها تبويب', { pageIds, pageDivs });

// 3) الشريط السفلي: أسماء فريدة وغير فارغة
const shellSrc = read('js/ui/shell.js');
const shellTabs = [...shellSrc.matchAll(/\{ id: '([^']+)', label: '([^']*)', icon: '[^']+' \}/g)]
  .map((m) => ({ id: m[1], label: m[2] }));
ok(shellTabs.length >= 5, 'تبويبات الشريط السفلي موجودة', shellTabs.map((t) => t.id));
ok(shellTabs.every((t) => t.label.trim().length > 0), 'لا اسم فارغ في الشريط السفلي', shellTabs);
ok(new Set(shellTabs.map((t) => t.label)).size === shellTabs.length, 'لا اسمين متطابقين في الشريط السفلي', shellTabs.map((t) => t.label));

// 4) الوجهة الواحدة تحمل الاسم نفسه في الشريطين
const gameSrc = read('js/game.js');
const mapLine = (gameSrc.match(/const SHELL_TAB_MAP = \{([^}]*)\}/) || [])[1] || '';
const map = {};
for (const m of mapLine.matchAll(/(\w+):\s*'([^']+)'/g)) map[m[1]] = m[2];
ok(Object.keys(map).length >= 5, 'خريطة الشريط السفلي موجودة', map);
const mismatched = shellTabs
  .filter((t) => map[t.id] && pageTabs[map[t.id]])
  .filter((t) => pageTabs[map[t.id]] !== t.label)
  .map((t) => ({ dest: map[t.id], bottomBar: t.label, tab: pageTabs[map[t.id]] }));
ok(mismatched.length === 0, 'اسم الوجهة نفسه في الشريطين', mismatched);

// 5) عنوان مجموعة الدرج لا يكرر اسم تبويب داخلها (عيب «الشركة» مرتين في صف واحد)
const cardsSrc = read('js/ui/cards.js');
const sectionsRaw = (cardsSrc.match(/const SECTIONS = \[([\s\S]*?)\];/) || [])[1] || '';
const groups = [...sectionsRaw.matchAll(/\['([^']+)', \[([^\]]*)\]\]/g)]
  .map((m) => ({ label: m[1], keys: m[2].split(',').map((s) => s.trim().replace(/'/g, '')).filter(Boolean) }));
ok(groups.length >= 1, 'مجموعات الدرج مقروءة', groups.length);
const clash = [];
for (const g of groups) for (const k of g.keys) if (pageTabs[k] === g.label) clash.push({ group: g.label, tab: k });
ok(clash.length === 0, 'عنوان المجموعة لا يساوي اسم تبويب داخلها', clash);
ok(groups.every((g) => g.label.trim().length > 0 && g.keys.length > 0), 'كل مجموعة بعنوان وتبويبات', groups);

// 6) لا نصوص غير مترجمة: كلمات لاتينية داخل نص عربي إلا مصطلحات مسموحة
const allow = new Set(['OS', 'Death', 'Valley', 'DevOps', 'BLS', 'CBI', 'CB', 'Insights', 'A-Z',
  'Google', 'Firebase', 'MAGNiTT', 'AskSami', 'GitHub', 'Slack', 'LinkedIn', 'Notion', 'Excel',
  'Gmail', 'API', 'MRR', 'PMF', 'SaaS', 'VC', 'KPI', 'ARR', 'SQL', 'LTV', 'CAC', 'iOS', 'Android',
  'CEO', 'CTO', 'PDF', 'SMS', 'OKR', 'B2B', 'B2C', 'AI', 'NPS', 'SEO', 'CRM', 'SLA', 'UI', 'UX',
  'MVP', 'PRD', 'vs', 'Q']);
// realdata.js ملف مصادر: أسماء تقارير وجهات أجنبية مقصودة كما هي
const skipFiles = new Set(['js/data/realdata.js']);
const files = [];
for (const d of ['js/data', 'js/ui', 'js/lib']) {
  for (const f of fs.readdirSync(path.join(root, d))) if (f.endsWith('.js')) files.push(d + '/' + f);
}
const untranslated = [];
const emptyStrings = [];
for (const f of files) {
  if (skipFiles.has(f)) continue;
  const src = read(f);
  for (const m of src.matchAll(/(["'`])((?:(?!\1)[^\\\n]){2,400})\1/g)) {
    const raw = m[2];
    if (/^\s*$/.test(raw)) { emptyStrings.push(f); continue; }
    if (!/[\u0600-\u06FF]/.test(raw)) continue;      // نص غير عربي: ليس شأن هذا الفحص
    if (/\$\{/.test(raw)) continue;                   // قوالب: تُركَّب من متغيّرات
    if (/[<>=(){}[\]]/.test(raw)) continue;           // شظايا HTML/كود داخل نص
    const words = (raw.match(/[A-Za-z][A-Za-z0-9+.\-]{1,}/g) || []).filter((w) => !allow.has(w));
    if (words.length) untranslated.push({ file: f, text: raw.slice(0, 60), words: [...new Set(words)] });
  }
}
ok(untranslated.length === 0, 'لا كلمات إنجليزية غير ضرورية داخل نص عربي', untranslated.slice(0, 8));
ok(emptyStrings.length === 0, 'لا نصوص فارغة', [...new Set(emptyStrings)].slice(0, 5));

// 7) رسائل الخطأ لا تسرّب رموزًا إنجليزية للاعب
const settingsSrc = read('js/ui/settings-ui.js');
ok(!/\+ r\.reason/.test(settingsSrc), 'رسالة الخطأ لا تلصق رمز السبب الإنجليزي', 'settings-ui.js');
const arabicError = /'[^']*[\u0600-\u06FF][^']*'/;
ok(arabicError.test(settingsSrc), 'رسائل إعدادات الحساب بالعربية', 'settings-ui.js');

console.log(fails ? `\n${fails} فحصًا فاشلًا` : '\nكل فحوص النصوص ناجحة');
process.exit(fails ? 1 : 0);
