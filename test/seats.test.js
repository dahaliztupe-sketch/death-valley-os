// المقاعد الوظيفية: ثمانية دائمًا، المستوى الروماني من المهارة، حرق المستشار، ولا NaN بلا موظفين.
// لا DOM حقيقي في Node، فنُركّب شجرة مصغّرة تكفي ما تستخدمه الوحدة: عناصر، نصوص، مستمعات نقر.
import { renderSeats, seatLevelRoman, advisorBurn, SEATS, seatLabel, unseatedEmployees, seatSummaryText, autoSeatFor, freeSeatOf } from '../js/ui/seats.js';

function makeNode(tag) {
  const node = {
    tagName: String(tag).toUpperCase(),
    className: '',
    textContent: '',
    children: [],
    style: {},
    attrs: {},
    listeners: {},
    disabled: false,
    title: '',
    type: '',
    parentNode: null,
  };
  node.appendChild = (kid) => {
    if (!kid) return kid;
    kid.parentNode = node;
    node.children.push(kid);
    return kid;
  };
  node.append = (...kids) => { for (const kid of kids) node.appendChild(kid); };
  node.setAttribute = (name, value) => { node.attrs[name] = String(value); };
  node.getAttribute = (name) => (Object.prototype.hasOwnProperty.call(node.attrs, name) ? node.attrs[name] : null);
  node.addEventListener = (type, fn) => { (node.listeners[type] = node.listeners[type] || []).push(fn); };
  node.remove = () => {
    const p = node.parentNode;
    if (p) p.children = p.children.filter((x) => x !== node);
    node.parentNode = null;
  };
  node.click = () => { for (const fn of node.listeners.click || []) fn(); };
  return node;
}
globalThis.document = { createElement: (tag) => makeNode(tag) };

let failures = 0;
const check = (name, cond, detail) => {
  if (cond) console.log('PASS ' + name);
  else { console.error('FAIL ' + name + (detail === undefined ? '' : ' — ' + detail)); failures++; }
};

const walk = (node, fn) => { fn(node); for (const kid of node.children || []) walk(kid, fn); };
const texts = (node) => { const out = []; walk(node, (n) => { if (n.textContent) out.push(String(n.textContent)); }); return out; };
const withClass = (node, cls) => { const out = []; walk(node, (n) => { if (String(n.className).split(/\s+/).indexOf(cls) >= 0) out.push(n); }); return out; };
const buttons = (node) => { const out = []; walk(node, (n) => { if (n.tagName === 'BUTTON') out.push(n); }); return out; };
const buttonByText = (node, label) => buttons(node).find((b) => String(b.textContent).indexOf(label) >= 0) || null;
const seatOf = (root, id) => withClass(root, 'seat').find((n) => n.getAttribute('data-seat') === id) || null;

const emp = (id, extra) => Object.assign({
  id, name: 'موظف ' + id, role: 'dev', level: 'junior', skill: 5, salary: 900, loyalty: 50,
}, extra || {});

const emptyState = () => ({ month: 1, cash: 12000, employees: [], gameOver: false });
const oneState = () => ({ month: 1, cash: 12000, employees: [emp('e1')], gameOver: false });

// 1) قائمة المقاعد: ثمانية، معرّفات فريدة، وكل مقعد بعنوان عربي.
{
  const ids = SEATS.map((s) => s.id);
  check('ثمانية مقاعد', SEATS.length === 8, String(SEATS.length));
  check('معرّفات المقاعد فريدة', new Set(ids).size === 8, ids.join(','));
  check('كل مقعد بعنوان عربي غير فارغ', SEATS.every((s) => s.label && /[\u0600-\u06FF]/.test(s.label)));
  check('كل مقعد يشرح ثمن بقائه فارغًا', SEATS.every((s) => s.vacant && s.vacant.length > 20));
  check('seatLabel يعيد العنوان', seatLabel('tech') === 'التقنية' && seatLabel('nope') === '');
}

// 2) المستوى الروماني من الرتبة الحقيقية: intern→I، junior→II، senior→III، lead→IV، manager→V.
{
  check('intern ⇒ I', seatLevelRoman({ level: 'intern' }) === 'I', seatLevelRoman({ level: 'intern' }));
  check('junior ⇒ II', seatLevelRoman({ level: 'junior' }) === 'II', seatLevelRoman({ level: 'junior' }));
  check('senior ⇒ III', seatLevelRoman({ level: 'senior' }) === 'III', seatLevelRoman({ level: 'senior' }));
  check('lead ⇒ IV', seatLevelRoman({ level: 'lead' }) === 'IV', seatLevelRoman({ level: 'lead' }));
  check('manager ⇒ V', seatLevelRoman({ level: 'manager' }) === 'V', seatLevelRoman({ level: 'manager' }));
  check('رتبة غير معروفة ⇒ I', seatLevelRoman({ level: 'cto' }) === 'I', seatLevelRoman({ level: 'cto' }));
  check('بلا رتبة ⇒ I', seatLevelRoman({}) === 'I' && seatLevelRoman(null) === 'I' && seatLevelRoman({ level: '' }) === 'I');
  // المهارة لم تعد تحرّك الرقم: الرتبة وحدها تقرر.
  check('مهارة 2 لا تجعل المدير III', seatLevelRoman({ level: 'manager', skill: 2 }) === 'V', seatLevelRoman({ level: 'manager', skill: 2 }));
  check('مهارة 9 لا ترفع المتدرب', seatLevelRoman({ level: 'intern', skill: 9 }) === 'I', seatLevelRoman({ level: 'intern', skill: 9 }));
  check('المدير لا يظهر III', ['I', 'II', 'III', 'IV'].every((r) => seatLevelRoman({ level: 'manager', skill: 5 }) !== r));
  check('خمس رتب، خمس درجات', ['intern', 'junior', 'senior', 'lead', 'manager'].map((l) => seatLevelRoman({ level: l })).join(',') === 'I,II,III,IV,V');
}

// 3) حرق المستشار: صفر بلا مستشار، وتكلفته مع مستشار.
{
  check('بلا مستشار ⇒ 0', advisorBurn(emptyState()) === 0);
  check('بلا حالة ⇒ 0', advisorBurn(null) === 0 && advisorBurn({}) === 0);
  const withAdv = Object.assign(emptyState(), { advisor: { name: 'مستشار مالي', cost: 1400, effect: 'حرق -6%' } });
  check('مع مستشار ⇒ تكلفته', advisorBurn(withAdv) === 1400, String(advisorBurn(withAdv)));
  const badCost = Object.assign(emptyState(), { advisor: { name: 'x', cost: 'كثير' } });
  check('تكلفة غير رقمية ⇒ 0 بلا NaN', advisorBurn(badCost) === 0 && !Number.isNaN(advisorBurn(badCost)));
}

// 4) ثمانية مقاعد دائمًا: بلا موظفين، بموظف واحد، وفي نهاية اللعبة.
{
  const a = renderSeats(emptyState(), {});
  check('بلا موظفين: ثمانية مقاعد', withClass(a, 'seat').filter((n) => n.getAttribute('data-seat') !== 'advisor').length === 8);
  check('بلا موظفين: كلها فارغة', withClass(a, 'seat-empty').length === 9);
  const b = renderSeats(oneState(), {});
  check('موظف واحد: ثمانية مقاعد', withClass(b, 'seat').filter((n) => n.getAttribute('data-seat') !== 'advisor').length === 8);
  const over = { month: 9, employees: SEATS.map((s, i) => emp('e' + i, { skill: 3 + (i % 6), salary: 800 + i * 50 })),
    seats: Object.fromEntries(SEATS.map((s, i) => [s.id, 'e' + i])) };
  const c = renderSeats(over, {});
  check('ممتلئة: ثمانية مقاعد بلا تكرار', new Set(withClass(c, 'seat').map((n) => n.getAttribute('data-seat'))).size === 9);
  check('ممتلئة: الملخص يقول 8 من 8', texts(c).some((t) => t.indexOf('8 من 8') >= 0));
  const dead = renderSeats(Object.assign(emptyState(), { gameOver: true }), {});
  check('نهاية اللعبة: ثمانية مقاعد', withClass(dead, 'seat').length === 9);
}

// 5) لا NaN في أي نص، بلا موظفين وبلا مستشار وبموظف بلا مهارة.
{
  const states = [emptyState(), oneState(), { month: 1, employees: [emp('e9', { skill: undefined, salary: undefined })] },
    Object.assign(emptyState(), { advisor: { name: 'مستشار', cost: 900 } })];
  let clean = true, bad = '';
  for (const s of states) {
    for (const t of texts(renderSeats(s, {}))) if (/NaN|undefined|\[object/.test(t)) { clean = false; bad = t; }
  }
  check('لا NaN ولا undefined في النصوص', clean, bad);
  check('حرق المستشار بلا مستشار ليس NaN', Number.isFinite(advisorBurn(emptyState())));
}

// 6) مقعد فارغ: الضغط يفتح ورقة الإسناد، واختيار موظف ينادي onAssign(seatId, employeeId).
{
  const calls = [];
  const root = renderSeats(oneState(), { onAssign: (seatId, empId) => calls.push([seatId, empId]) });
  const tech = seatOf(root, 'tech');
  check('المقعد الفارغ يعرض ثمن بقائه فارغًا', texts(tech).some((t) => t.indexOf('الدين التقني') >= 0));
  const pick = buttonByText(tech, 'عيّن موظفًا');
  check('المقعد الفارغ فيه زر إسناد', !!pick);
  pick.click();
  const rows = withClass(tech, 'seat-pick');
  check('ورقة الإسناد تعرض كل موظف', rows.length === 1, String(rows.length));
  rows[0].click();
  check('onAssign يُنادى بالمقعد والموظف', calls.length === 1 && calls[0][0] === 'tech' && calls[0][1] === 'e1', JSON.stringify(calls));
  check('الورقة تُغلق بعد الاختيار', withClass(tech, 'seat-pick').length === 0);
  pick.click();
  check('الورقة لا تتكرر بالنقر مرتين', withClass(tech, 'seat-pick').length === 1);
}

// 7) مقعد مشغول: يعرض الاسم والدور والمستوى، وزر الإفراغ ينادي onVacate(seatId).
{
  const calls = [];
  const st = { month: 3, employees: [emp('e2', { name: 'ليلى الحداد', level: 'senior', skill: 2, salary: 1200 })], seats: { design: 'e2' } };
  const root = renderSeats(st, { onVacate: (seatId) => calls.push(seatId) });
  const design = seatOf(root, 'design');
  check('المقعد المشغول يعرض الاسم', texts(design).indexOf('ليلى الحداد') >= 0, texts(design).join(' | '));
  check('المقعد المشغول يعرض رتبة senior ⇒ III (لا المهارة)', texts(design).some((t) => t.indexOf('III') >= 0), texts(design).join(' | '));
  check('المقعد المشغول يعرض الراتب', texts(design).some((t) => t.indexOf('1,200') >= 0));
  const vacate = buttonByText(design, 'أفرغ المقعد');
  vacate.click();
  check('onVacate يُنادى بمعرّف المقعد', calls.length === 1 && calls[0] === 'design', JSON.stringify(calls));
  check('مقعد مشغول لا يعرض زر إسناد', !buttonByText(design, 'عيّن موظفًا'));
}

// 8) ورقة الإسناد بلا موظفين: رسالة لا انهيار، ولا صفوف.
{
  const root = renderSeats(emptyState(), { onAssign: () => { throw new Error('لا يجب أن يُنادى'); } });
  buttonByText(seatOf(root, 'sales'), 'عيّن موظفًا').click();
  const sheet = withClass(seatOf(root, 'sales'), 'seat-sheet')[0];
  check('ورقة بلا موظفين تعرض رسالة', !!sheet && texts(sheet).some((t) => t.indexOf('لا أحد في الشركة') >= 0));
  check('ورقة بلا موظفين بلا صفوف اختيار', withClass(sheet, 'seat-pick').length === 0);
}

// 9) مقعد المستشار: تكلفته الشهرية وأثره الرقمي، والاستعانة والإنهاء.
{
  const hireCalls = [];
  const open = renderSeats(emptyState(), { onHireAdvisor: () => hireCalls.push('hire') });
  const advSeat = seatOf(open, 'advisor');
  check('مقعد المستشار موجود وله عنوان', !!advSeat && texts(advSeat).indexOf('المستشار') >= 0);
  check('المقعد الفارغ يقول إنه مدفوع', texts(advSeat).some((t) => t.indexOf('مدفوع') >= 0));
  buttonByText(advSeat, 'استعن بمستشار').click();
  check('onHireAdvisor يُنادى', hireCalls.length === 1);

  const dismissCalls = [];
  const st = Object.assign(emptyState(), { advisor: { name: 'هدى قنديل', cost: 1400, effect: 'حرق -6%' } });
  const full = renderSeats(st, { onDismissAdvisor: () => dismissCalls.push('dismiss') });
  const advFull = seatOf(full, 'advisor');
  check('المقعد المشغول يعرض الاسم', texts(advFull).indexOf('هدى قنديل') >= 0, texts(advFull).join(' | '));
  check('المقعد المشغول يعرض التكلفة الشهرية', texts(advFull).some((t) => t.indexOf('1,400') >= 0 && t.indexOf('شهر') >= 0));
  check('المقعد المشغول يعرض الأثر الرقمي', texts(advFull).some((t) => t.indexOf('حرق -6%') >= 0));
  buttonByText(advFull, 'أنهِ الاستعانة').click();
  check('onDismissAdvisor يُنادى', dismissCalls.length === 1);
  check('الملخص يعلن تكلفة المستشار', texts(full).some((t) => t.indexOf('1,400/شهر') >= 0));
}

// 10) نهاية اللعبة: قراءة فقط — لا أزرار إطلاقًا.
{
  const dead = renderSeats(Object.assign(oneState(), { gameOver: true, seats: { tech: 'e1' } }), {
    onAssign: () => { throw new Error('لا إسناد بعد النهاية'); },
    onVacate: () => { throw new Error('لا إفراغ بعد النهاية'); },
    onHireAdvisor: () => { throw new Error('لا استعانة بعد النهاية'); },
  });
  check('نهاية اللعبة: صفر أزرار', buttons(dead).length === 0, String(buttons(dead).length));
  check('نهاية اللعبة: تظهر رسالة القراءة فقط', texts(dead).some((t) => t.indexOf('للقراءة فقط') >= 0));
  check('نهاية اللعبة: المقاعد المشغولة تبقى مقروءة', texts(dead).indexOf('موظف e1') >= 0);
}

// 11) بلا معالجات أو بحالة ناقصة: لا انهيار.
{
  let threw = '';
  try { renderSeats(undefined, undefined); renderSeats({}, undefined); } catch (e) { threw = e.message; }
  check('بلا حالة وبلا معالجات لا انهيار', threw === '', threw);
  const root = renderSeats({}, {});
  buttonByText(seatOf(root, 'tech'), 'عيّن موظفًا').click();
  check('معالج غائب: لا انهيار عند النقر', true);
}

// 12) الأسماء تُكتب كنص لا كوسم: لا innerHTML، والوسم يظهر حرفيًا.
{
  const st = { month: 2, employees: [emp('e5', { name: '<b>كريم</b>' })], seats: { tech: 'e5' } };
  const root = renderSeats(st, {});
  const holder = withClass(seatOf(root, 'tech'), 'seat-holder')[0];
  check('اسم الموظف نصّي كما هو', holder && holder.textContent === '<b>كريم</b>', holder && holder.textContent);
  check('لا عنصر b داخل الشجرة', (() => { let found = false; walk(root, (n) => { if (n.tagName === 'B') found = true; }); return !found; })());
}

// 13) الموظفون بلا مقعد: يُقال العدد بدل أن تُخفي البطاقات الفريق
{
  const st = { month: 4, employees: [emp('a1', { name: 'طارق' }), emp('a2', { name: 'هشام' }), emp('a3', { name: 'سارة' })], seats: {} };
  check('ثلاثة بلا مقعد', unseatedEmployees(st).length === 3);
  check('الملخّص يقول العدد', /3 على الرواتب بلا مقعد/.test(seatSummaryText(st)));
  check('الملخّص يبقى صادقًا بلا فريق', !/بلا مقعد/.test(seatSummaryText({ employees: [], seats: {} })));
  const one = { ...st, seats: { tech: 'a1' } };
  check('بعد تعيين واحد يبقى اثنان', unseatedEmployees(one).length === 2 && /2 على الرواتب بلا مقعد/.test(seatSummaryText(one)));
  const root = renderSeats(st, {});
  const line = withClass(root, 'seat-unseated')[0];
  check('السطر يظهر في اللوحة بأسماء الفريق', !!line && line.textContent.includes('طارق') && line.textContent.includes('عيّن موظفًا'));
  const full = renderSeats({ ...st, seats: { tech: 'a1', product: 'a2', growth: 'a3' } }, {});
  check('بلا موظفين غير معيّنين لا يظهر السطر', withClass(full, 'seat-unseated').length === 0);
}

// 14) الإسناد التلقائي عند التوظيف (قرار المستخدم 17:50)
{
  const st = { month: 3, employees: [], seats: {} };
  const dev = { id: 'd1', name: 'مطور', role: 'dev' };
  st.employees.push(dev);
  const seat1 = autoSeatFor(st, dev);
  check('المطور يجلس في مقعد التقنية', seat1 === 'tech' && st.seats.tech === 'd1');
  const ux = { id: 'u1', name: 'باحث', role: 'ux' };
  st.employees.push(ux);
  const seat2 = autoSeatFor(st, ux);
  check('باحث التجربة يجلس في أول مقعد من وظيفة المنتج', seat2 === 'product' && st.seats.product === 'u1');
  // مقعد واحد فقط لكل وظيفة هنا: المنتج مشغول الآن، والتصميم ما زال فارغًا
  const designer = { id: 'g1', name: 'مصمم', role: 'design' };
  st.employees.push(designer);
  check('المصمم يأخذ مقعد التصميم الفارغ', autoSeatFor(st, designer) === 'design');
  // بلا مقعد مناسب: كل مقاعد التقنية مشغولة
  const dev2 = { id: 'd2', name: 'مطور ثانٍ', role: 'dev' };
  st.employees.push(dev2);
  check('لا مقعد مناسب → null والموظف يبقى بلا مقعد', autoSeatFor(st, dev2) === null && !Object.values(st.seats).includes('d2'));
  check('التوظيف لم يُمنع: الموظف في القائمة', st.employees.some((e) => e.id === 'd2'));
  check('التسريح يفرّغ المقعد', freeSeatOf(st, 'd1') === 'tech' && !st.seats.tech);
  check('تسريح موظف بلا مقعد لا يمسّ أحدًا', freeSeatOf(st, 'd2') === null && st.seats.product === 'u1');
  // الحفظ والتحميل يحافظان على الإسناد
  const round = JSON.parse(JSON.stringify(st));
  check('الإسناد يبقى بعد الحفظ والتحميل', round.seats.product === 'u1' && !round.seats.tech);
  check('بلا حالة لا انهيار', autoSeatFor(null, dev) === null && freeSeatOf(null, 'd1') === null && autoSeatFor(st, null) === null);
}

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('seats ok', SEATS.length, 'seats');
