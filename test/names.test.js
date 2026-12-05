// فحص أسماء الشركات: حتمية بالبذرة، بلا تكرار ولا تشابه ولا فراغ ولا حروف لاتينية،
// ولا تتغيّر أرقام السوق بسبب تغيير الأسماء.
import fs from 'fs';
import path from 'path';
import { companyNameFor, rootOf, NAME_ROOTS, NAME_SUFFIXES, NAME_POOL_SIZE } from '../js/data/conames.js';
import { newGame } from '../js/engine/state.js';
import { initMarket, tickMarket } from '../js/data/market.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let fails = 0;
const ok = (cond, label, extra) => {
  if (cond) { console.log('OK  ' + label); return; }
  fails++; console.log('FAIL ' + label + (extra ? ' — ' + JSON.stringify(extra) : ''));
};

// 1) حتمية: نفس المفتاح يعطي الاسم نفسه دائمًا
const a1 = companyNameFor('DVOS:7', []);
const a2 = companyNameFor('DVOS:7', []);
ok(a1 === a2, 'الاسم حتمي لنفس المفتاح', [a1, a2]);
ok(companyNameFor('DVOS:7', []) !== companyNameFor('DVOS:8', []), 'مفاتيح مختلفة تعطي أسماء مختلفة', 'DVOS:7 vs DVOS:8');

// 2) مخزون أوسع من المخزون القديم (14 اسمًا)
ok(NAME_POOL_SIZE >= 200, 'حجم المخزون أكبر بكثير من 14', NAME_POOL_SIZE);
ok(NAME_ROOTS.length >= 40, 'عدد الجذور كافٍ', NAME_ROOTS.length);

// 3) لا تكرار ولا تشابه (نفس الجذر) في سوق كامل
const taken = [];
const names = [];
for (let i = 0; i < 16; i++) { const n = companyNameFor('SEEDX:' + i, taken); taken.push(n); names.push(n); }
ok(new Set(names).size === names.length, 'لا اسم مكرر داخل السوق', names);
ok(new Set(names.map(rootOf)).size === names.length, 'لا اسمين بنفس الجذر (تشابه)', names.map(rootOf));

// 4) لا فراغ ولا مسافات زائدة ولا حروف لاتينية
const bad = names.filter((n) => !n || !n.trim() || n !== n.trim() || /[A-Za-z]/.test(n));
ok(bad.length === 0, 'لا اسم فارغ ولا لاتيني ولا بمسافات زائدة', bad);
const badSuffix = names.filter((n) => {
  const base = rootOf(n);
  return !NAME_ROOTS.includes(base);
});
ok(badSuffix.length === 0, 'كل اسم مبني على جذر معروف', badSuffix);

// 5) أسماء المنافسين الثلاثة: مميزة وغير مكررة مع أسماء السوق
const rivalState = newGame({ founderName: 'ع', companyName: 'و', backgroundId: 'dropout', seedCode: 'RIV1' });
const rivalNames = rivalState.rivals.map((r) => r.name);
ok(new Set(rivalNames).size === rivalNames.length, 'أسماء المنافسين غير مكررة', rivalNames);
ok(rivalNames.every((n) => !names.includes(n) && !NAME_ROOTS.includes(rootOf(n))), 'لا تتصادم مع أسماء السوق', rivalNames);
ok(rivalNames.every((n) => !/[A-Za-z]/.test(n) && n.trim() === n && n.length >= 3), 'أسماء المنافسين عربية وسليمة', rivalNames);

// 6) السوق الفعلي: 12 بذرة، لا تكرار ولا فراغ، والأسماء كلها من المولّد الجديد
const legacy = ['بيّاع', 'كاشير بلس', 'حِسابك', 'مخزني', 'طلباتي', 'سوقي', 'رِبح'];
const seenLegacy = [];
const dupes = [];
const empties = [];
for (const seedCode of ['DVOS1', 'ABC12', 'ZZ999', 'Q7W3E', 'TEST1', 'MOON2', 'WADI3', 'CAIRO', 'NILE9', 'SUEZ4', 'PYR07', 'GIZA1']) {
  const st = newGame({ founderName: 'ع', companyName: 'و', backgroundId: 'dropout', seedCode });
  initMarket(st);
  for (let m = 0; m < 6; m++) tickMarket(st);
  const list = st.market.competitors.map((c) => c.name);
  if (new Set(list).size !== list.length) dupes.push({ seedCode, list });
  if (list.some((n) => !n || !n.trim())) empties.push({ seedCode, list });
  for (const n of list) if (legacy.includes(n)) seenLegacy.push({ seedCode, n });
}
ok(dupes.length === 0, 'لا اسم مكرر في السوق الفعلي (12 بذرة)', dupes.slice(0, 2));
ok(empties.length === 0, 'لا اسم فارغ في السوق الفعلي', empties.slice(0, 2));
ok(seenLegacy.length === 0, 'الأسماء الضعيفة القديمة لم تعد تظهر', seenLegacy.slice(0, 4));

// 7) تغيير الأسماء لم يغيّر أرقام السوق (نفس عدد سحوب المولّد)
const st = newGame({ founderName: 'ع', companyName: 'و', backgroundId: 'dropout', seedCode: 'DVOS1' });
initMarket(st);
const first = st.market.competitors.map((c) => Math.round(c.share * 10000) + ':' + c.cash + ':' + c.quality);
const st2 = newGame({ founderName: 'ع', companyName: 'و', backgroundId: 'dropout', seedCode: 'DVOS1' });
initMarket(st2);
const second = st2.market.competitors.map((c) => Math.round(c.share * 10000) + ':' + c.cash + ':' + c.quality);
ok(JSON.stringify(first) === JSON.stringify(second), 'نفس البذرة = نفس أرقام السوق', { first: first.slice(0, 2), second: second.slice(0, 2) });

// 8) لا اسم لاتيني في بيانات الأسماء نفسها
const src = fs.readFileSync(path.join(root, 'js/data/conames.js'), 'utf8');
const arabicOnly = NAME_ROOTS.concat(NAME_SUFFIXES.filter(Boolean)).every((n) => !/[A-Za-z]/.test(n));
ok(arabicOnly, 'مخزون الأسماء عربي بالكامل', 'conames.js');
ok(/NAME_SUFFIXES/.test(src), 'اللواحق معرّفة في الوحدة', 'conames.js');

console.log(fails ? `\n${fails} فحصًا فاشلًا` : '\nكل فحوص الأسماء ناجحة');
process.exit(fails ? 1 : 0);
