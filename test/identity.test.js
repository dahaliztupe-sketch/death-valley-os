// فحص هوية المؤسس: شخصيات SVG مضمّنة، وشعار الشركة في الأعلى، والحفظ يعيد القيمة نفسها.
import fs from 'fs';
import path from 'path';
import { FOUNDER_AVATARS, DEFAULT_AVATAR, normalizeAvatar, avatarSvg } from '../js/data/avatars.js';
import { newGame } from '../js/engine/state.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let fails = 0;
const ok = (cond, label, extra) => {
  if (cond) { console.log('OK  ' + label); return; }
  fails++; console.log('FAIL ' + label + (extra ? ' — ' + JSON.stringify(extra) : ''));
};

// 1) شخصيات كافية ومتنوعة، كل واحدة SVG مضمّنة بلا موارد خارجية
ok(FOUNDER_AVATARS.length >= 6, 'عدد شخصيات المؤسس كافٍ', FOUNDER_AVATARS.length);
const ids = FOUNDER_AVATARS.map((a) => a.id);
ok(new Set(ids).size === ids.length, 'معرّفات الشخصيات فريدة', ids);
const badSvg = [];
for (const a of FOUNDER_AVATARS) {
  const svg = avatarSvg(a.id, 34);
  if (!svg.startsWith('<svg')) badSvg.push({ id: a.id, why: 'ليست svg' });
  else if (/https?:|href=|<image|url\(/i.test(svg)) badSvg.push({ id: a.id, why: 'مصدر خارجي' });
}
ok(badSvg.length === 0, 'كل شخصية SVG مضمّنة بلا ملف خارجي', badSvg);

// 2) قيمة مجهولة أو قديمة لا تكسر الشاشة
ok(normalizeAvatar('غير-موجود') === DEFAULT_AVATAR, 'شخصية مجهولة ترجع للافتراضي', normalizeAvatar('غير-موجود'));
ok(normalizeAvatar(undefined) === DEFAULT_AVATAR, 'حفظ قديم بلا شخصية يعمل', normalizeAvatar(undefined));
ok(avatarSvg('غير-موجود', 20).startsWith('<svg'), 'رسم شخصية مجهولة لا ينهار', 'avatarSvg');

// 3) الحفظ يحمل الشخصية والشعار معًا
const base = { founderName: 'عبدالرحمن', companyName: 'وادي', backgroundId: 'dropout', seedCode: 'ID1' };
const s1 = newGame({ ...base, founderAvatar: FOUNDER_AVATARS[2].id });
ok(s1.founder.avatar === FOUNDER_AVATARS[2].id, 'الشخصية المختارة تُحفظ في الحالة', s1.founder.avatar);
ok(s1.founder.logo && s1.founder.logo.shape, 'الشعار يُحفظ مع الحالة', s1.founder.logo);
const s2 = newGame({ ...base, seedCode: 'ID2' });
ok(s2.founder.avatar === DEFAULT_AVATAR, 'بلا اختيار: الشخصية الافتراضية', s2.founder.avatar);
const s3 = newGame({ ...base, seedCode: 'ID3', founderAvatar: 'خربان' });
ok(s3.founder.avatar === DEFAULT_AVATAR, 'شخصية تالفة في الإعداد لا تكسر التأسيس', s3.founder.avatar);

// 4) الواجهة تعرض الشعار والصورة، لا حرفًا من الاسم
const shellSrc = read('js/ui/shell.js');
ok(/logoSvg\(/.test(shellSrc), 'رأس الشاشة يرسم شعار الشركة', 'shell.js');
ok(/avatarSvg\(/.test(shellSrc), 'رأس الشاشة يرسم شخصية المؤسس', 'shell.js');
ok(!/el\('div', 'shell-logo', logoText\)/.test(shellSrc), 'لا حرف بدل الشعار', 'shell.js');
const landingSrc = read('js/landing.js');
ok(/founderAvatar: founderAvatar/.test(landingSrc), 'اختيار الشخصية يُحفظ مع الإعداد', 'landing.js');
const startHtml = read('start.html');
ok(/id="avatar-row"/.test(startHtml), 'منتقي الشخصية موجود في شاشة التأسيس', 'start.html');

console.log(fails ? `\n${fails} فحصًا فاشلًا` : '\nكل فحوص الهوية ناجحة');
process.exit(fails ? 1 : 0);
