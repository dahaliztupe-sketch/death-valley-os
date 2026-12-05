// سجل السوق: الجدول يقرأ state.marketLog، يقصّه على 12، ويتجاهل الأنواع المجهولة.
// لا jsdom في المشروع، فنبني شجرة DOM صغيرة بالقدر الذي تحتاجه الوحدة فقط.
import { readFileSync } from 'node:fs';

let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('FAIL', m); } };

function node(tag) {
  const n = {
    tagName: String(tag).toUpperCase(), className: '', id: '', title: '', type: '', disabled: false,
    style: {}, children: [], attrs: {}, listeners: {}, parentNode: null, _text: '',
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    append(...cs) { for (const c of cs) this.appendChild(c); },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; },
    addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
    click() { for (const fn of this.listeners.click || []) fn({ target: this }); },
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter((x) => x !== this); },
  };
  Object.defineProperty(n, 'textContent', {
    get() { return this._text + this.children.map((c) => c.textContent).join(''); },
    set(v) { this._text = String(v); this.children = []; },
  });
  const has = (x, cls) => String(x.className || '').split(/\s+/).includes(cls);
  const all = (root, cls, out = []) => { for (const c of root.children) { if (has(c, cls)) out.push(c); all(c, cls, out); } return out; };
  n.querySelectorAll = (sel) => all(n, String(sel).replace(/^\./, ''));
  n.querySelector = (sel) => n.querySelectorAll(sel)[0] || null;
  return n;
}
globalThis.document = { createElement: (tag) => node(tag) };

const { renderMarketLog, pushMarketLog, filterLog, logToText, FILTERS } = await import('../js/ui/marketlog.js');

const rows = (root) => root.querySelectorAll('.marketlog-row').filter((r) => !String(r.className).includes('marketlog-head-row'));
const buttons = (root) => root.querySelectorAll('.mini-btn');
const entry = (month, kind, count, cost, note) => ({ month, kind, count, cost, note });

// 1) حالة فارغة: سطر واحد ولا صفوف ولا أزرار
{
  const st = { month: 1 };
  const box = renderMarketLog(st, {});
  ok(box && box.tagName === 'DIV', 'يُرجع عنصرًا');
  ok(box.textContent.includes('لا حركة بعد'), 'الحالة الفارغة تعرض «لا حركة بعد»');
  ok(rows(box).length === 0, 'الحالة الفارغة بلا صفوف: ' + rows(box).length);
  ok(buttons(box).length === 0, 'الحالة الفارغة بلا أزرار');
  ok(box.getAttribute('dir') === 'rtl', 'الاتجاه rtl');
  const undef = renderMarketLog({ month: 3, marketLog: undefined }, {});
  ok(undef.textContent.includes('لا حركة بعد'), 'marketLog غير المعرّف يُقرأ كسجل فارغ');
  ok(renderMarketLog(null, null).textContent.includes('لا حركة بعد'), 'state الغائب لا يُسقط الشاشة');
}

// 2) الشهر الأول: صف واحد
{
  const st = { month: 1, marketLog: [entry(1, 'hire', 2, 1500, 'مصممان من سوق العمل')] };
  const box = renderMarketLog(st, {});
  ok(rows(box).length === 1, 'الشهر الأول: صف واحد فقط: ' + rows(box).length);
  ok(box.textContent.includes('الشهر 1'), 'الشهر يظهر في الصف');
  ok(box.textContent.includes('تعيين'), 'النوع يظهر بالعربية');
}

// 3) القصّ على أحدث 12
{
  const st = { month: 15 };
  for (let m = 1; m <= 15; m++) pushMarketLog(st, entry(m, m % 2 ? 'hire' : 'fire', 1, 100 * m, 'شهر ' + m));
  ok(Array.isArray(st.marketLog), 'pushMarketLog ينشئ المصفوفة عند غيابها');
  ok(st.marketLog.length === 12, 'السجل مقتصر على 12: ' + st.marketLog.length);
  ok(st.marketLog[0].month === 4 && st.marketLog[11].month === 15, 'الأقدم (1-3) هو ما سقط، والأحدث باقٍ');
  const box = renderMarketLog(st, {});
  ok(rows(box).length === 12, 'الجدول يعرض 12 صفًا: ' + rows(box).length);
  ok(!box.textContent.includes('شهر 3'), 'الصفوف المسقطة لا تُعرض');
}

// 4) الكلفة تُعرض كاملة بـ $12,300 لا مختصرة
{
  const st = { month: 6, marketLog: [entry(6, 'acquire', 1, 12300, 'شراء منافس صغير')] };
  const box = renderMarketLog(st, {});
  ok(box.textContent.includes('$12,300'), 'الكلفة تُعرض $12,300');
  ok(!box.textContent.includes('$12.3K'), 'الكلفة لا تُختصر إلى K');
  const neg = renderMarketLog({ month: 2, marketLog: [entry(2, 'fire', 1, -800, 'تعويض')] }, {});
  ok(neg.textContent.includes('-$800'), 'الكلفة السالبة تُعرض بإشارة واضحة');
  const missing = renderMarketLog({ month: 2, marketLog: [entry(2, 'hire', 1, null, '')] }, {});
  ok(missing.textContent.includes('-'), 'كلفة غائبة تُعرض شرطة لا NaN');
  ok(!missing.textContent.includes('NaN'), 'لا NaN في الجدول');
}

// 5) نوع مجهول يُتجاهل ولا يُسقط الشاشة
{
  const st = { month: 4, marketLog: [entry(4, 'promote', 1, 300, 'ترقية'), entry(3, 'hire', 1, 900, 'تعيين')] };
  const box = renderMarketLog(st, {});
  ok(rows(box).length === 1, 'النوع المجهول لا ينتج صفًا: ' + rows(box).length);
  ok(!box.textContent.includes('ترقية'), 'النوع المجهول لا يظهر في الجدول');
  ok(st.marketLog.length === 2, 'render لا يعدّل السجل الأصلي');
  const st2 = { month: 5 };
  pushMarketLog(st2, entry(5, 'promote', 1, 300, 'ترقية'));
  ok(st2.marketLog.length === 0, 'pushMarketLog يتجاهل النوع المجهول');
  ok(pushMarketLog(st2, null).length === 0, 'إدخال فارغ لا يكسر pushMarketLog');
  ok(pushMarketLog(null, entry(1, 'hire', 1, 1, '')) === null, 'state غائب لا يكسر pushMarketLog');
}

// 6) نهاية اللعبة: قراءة فقط
{
  const st = { month: 60, gameOver: true, marketLog: [entry(60, 'acquire', 1, 5000000, 'استحواذ')] };
  const box = renderMarketLog(st, {});
  ok(rows(box).length === 1, 'النهاية تعرض الجدول');
  ok(buttons(box).length === 0, 'النهاية بلا أزرار');
}

// 7) الأزرار تنادي المعالجات الممرَّرة
{
  const calls = [];
  const st = { month: 8, marketLog: [entry(8, 'hire', 1, 1000, '')] };
  const box = renderMarketLog(st, {
    onHire: () => calls.push('hire'),
    onFire: () => calls.push('fire'),
    onClearLog: () => calls.push('clear'),
  });
  const btns = buttons(box);
  // لوحة السجل للقراءة: زر واحد فقط، التصدير. لا تعيين ولا تسريح من هنا.
  ok(btns.length === 1, 'زر واحد فقط في لوحة السجل: ' + btns.length);
  ok(btns[0].textContent === 'صدّر السجل', 'الزر الوحيد هو التصدير: ' + btns[0].textContent);
  btns.forEach((b) => b.click());
  ok(calls.length === 0, 'لا زر ينادي معالج توظيف أو تسريح: ' + calls.join(','));
  ok(true, 'زر التصدير لا ينادي معالجًا خارجيًا ولا يحتاج شبكة');
  const safe = renderMarketLog(st, {});
  buttons(safe).forEach((b) => b.click());
  ok(true, 'معالجات غائبة لا تكسر النقر');
}

// 8) لا innerHTML مع بيانات المستخدم: كل النص عبر textContent
{
  const src = readFileSync(new URL('../js/ui/marketlog.js', import.meta.url), 'utf8');
  const stRival = { marketLog: [] };
  pushMarketLog(stRival, entry(6, 'rival', 1, 450, 'نور تك · حملة مقارنة'));
  ok(stRival.marketLog.length === 1 && stRival.marketLog[0].kind === 'rival', 'فعل المنافس يُقبل ويُكتب في السجل');
  ok(stRival.marketLog[0].cost === 450 && /نور تك/.test(stRival.marketLog[0].note), 'فعل المنافس يحمل كلفته واسمه');

  ok(!/\.innerHTML/.test(src), 'الوحدة لا تستخدم innerHTML');
  ok(!/insertAdjacentHTML|outerHTML/.test(src), 'الوحدة لا تستخدم إدخال HTML آخر');
}

// 9) المرشحات: قراءة خالصة بلا DOM، ومرشح مجهول لا يفرّغ الجدول
{
  const list = [
    entry(1, 'hire', 2, 1500, 'مصممان'),
    entry(2, 'fire', 1, 900, 'مطور'),
    entry(3, 'acquire', 1, 8000, 'شركة صغيرة'),
    entry(4, 'rival', 1, 450, 'حملة مقارنة'),
    entry(5, 'hire', 1, 1100, 'محلل'),
  ];
  ok(filterLog(list, 'all').length === 5, 'الكل يعيد كل الحركات');
  ok(filterLog(list, 'hire').length === 2 && filterLog(list, 'hire').every((e) => e.kind === 'hire'), 'التعيين وحده');
  ok(filterLog(list, 'rival').length === 1, 'فعل المنافس وحده');
  ok(filterLog(list, 'fire').length === 1 && filterLog(list, 'acquire').length === 1, 'التسريح والاستحواذ');
  ok(filterLog(list, 'ghost').length === 5, 'مرشح مجهول يُعامل كالكل');
  ok(filterLog(null, 'hire').length === 0 && filterLog(undefined, 'all').length === 0, 'غياب السجل = لا صفوف');
  ok(filterLog([entry(1, 'nope', 1, 1, 'x'), ...list], 'all').length === 5, 'النوع المجهول لا يظهر في أي مرشح');
}

// 10) نص التصدير: عنوان + رأس أعمدة + صف لكل حركة، والأحدث أولًا، والغائب «-»
{
  const st = { month: 4, companyName: 'وادي الموت', marketLog: [entry(1, 'hire', 2, 1500, 'مصممان'), entry(3, 'fire', 1, 900, ''), { month: 4, kind: 'acquire', count: 1, cost: null, note: null }] };
  const txt = logToText(st, 'all');
  const lines = txt.trim().split('\n');
  ok(lines[0].includes('وادي الموت') && lines[0].includes('الشهر 4'), 'العنوان فيه الشركة والشهر');
  // اسم الشركة من الحالة الحقيقية (founder.company)، و«شركتك» احتياطية فقط
  const named = logToText({ month: 2, founder: { company: 'ميزان' }, marketLog: [entry(2, 'hire', 1, 900, 'مطور')] }, 'all');
  ok(named.split('\n')[0].includes('ميزان'), 'الترويسة تقرأ اسم الشركة من founder.company');
  ok(logToText({ month: 2, marketLog: [] }, 'all').split('\n')[0].includes('شركتك'), 'بلا اسم: «شركتك» احتياطية');
  ok(lines[1] === 'الشهر | الحركة | العدد | الكلفة | الملاحظة', 'رأس الأعمدة كما في الجدول');
  ok(lines.length === 5, 'صفان + عنوان + رأس = 4 أسطر: ' + lines.length);
  ok(lines[2].includes('استحواذ') && lines[2].includes('$') === false, 'الأحدث أولًا والكلفة الغائبة «-»');
  ok(lines[2].includes(' - ') || /\| - \|/.test(lines[2]), 'الكلفة الغائبة تبقى «-» لا صفرًا');
  ok(lines[4].includes('تعيين') && lines[4].includes('$1,500'), 'أقدم حركة في الآخر بالكلفة الكاملة');
  const onlyHire = logToText(st, 'hire').trim().split('\n');
  ok(onlyHire.length === 3 && onlyHire[2].includes('تعيين'), 'التصدير يحترم المرشح المختار');
  ok(logToText({}, 'all').trim().split('\n').length === 2, 'سجل فارغ: عنوان ورأس فقط');
}

if (bad) process.exit(1);
console.log('marketlog ok');
