// أسماء الشركات المولّدة: مخزون أوسع وأكثر واقعية من أربعة عشر اسمًا ثابتًا.
// مهم: الاسم يُشتق من هاش مستقل (لا يسحب من مولّد أرقام السوق)،
// فتبقى أرقام السوق كما هي حرفًا بحرف، ويتغيّر الاسم وحده.

function hashStr(s) {
  let h = 2166136261;
  const t = String(s || 'DVOS');
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// أسماء منتجات أعمال عربية تُقرأ كعلامة تجارية، لا بصيغة ملكية («حسابك/مخزني»)
// ولا كلمة إنجليزية مكتوبة بالعربية («كاشير بلس»).
export const NAME_ROOTS = [
  'دفتر', 'ميزان', 'فاتورة', 'صندوق', 'خزينة', 'سجل', 'حساب', 'مخزون', 'طلبات', 'متجر',
  'أساس', 'خطوة', 'رصيد', 'مداد', 'نبض', 'بصمة', 'مسار', 'حصيلة', 'صافي', 'مكسب',
  'منارة', 'بوصلة', 'مفتاح', 'شبكة', 'نواة', 'خلية', 'تيار', 'رافد', 'نبع', 'حصاد',
  'دليل', 'خريطة', 'قلم', 'جسر', 'عقد', 'رقم', 'مرصد', 'دفة', 'قيد', 'ورقة',
  'ملف', 'جدول', 'بطاقة', 'لوح', 'مورد', 'مصاريف', 'دكان', 'حسابات', 'سند', 'بيدر',
];

// لاحقات شائعة في تسمية المنتجات العربية؛ الفراغ يعني اسمًا مفردًا.
export const NAME_SUFFIXES = ['', '', '', ' بلس', ' برو', ' للحسابات'];

// الجذر بلا لاحقة: أساس منع التشابه («دفتر» و«دفتر بلس» اسمان لشركتين متشابهتين).
export function rootOf(name) {
  const n = String(name || '').trim();
  for (let i = 0; i < NAME_SUFFIXES.length; i++) {
    const suf = NAME_SUFFIXES[i];
    if (suf && n.endsWith(suf)) return n.slice(0, -suf.length).trim();
  }
  return n;
}

export function nameAt(i) {
  const h = (i >>> 0);
  const root = NAME_ROOTS[h % NAME_ROOTS.length];
  const suf = NAME_SUFFIXES[Math.floor(h / NAME_ROOTS.length) % NAME_SUFFIXES.length];
  return root + suf;
}

// اسم حتمي من مفتاح نصي، مع تجنّب المأخوذ (باسمه أو بجذره) بإزاحة حتمية لا بسحب عشوائي.
// الجذر واللاحقة من هاشين مستقلين، فلا تتكدّس الأسماء على لاحقة واحدة.
function nameForKey(key) {
  const h = hashStr(key);
  const root = NAME_ROOTS[h % NAME_ROOTS.length];
  const suf = NAME_SUFFIXES[hashStr(key + ':s') % NAME_SUFFIXES.length];
  return root + suf;
}

export function companyNameFor(key, taken) {
  const used = taken || [];
  const usedRoots = used.map(rootOf);
  for (let k = 0; k < 400; k++) {
    const name = nameForKey(key + '#' + k);
    if (used.indexOf(name) < 0 && usedRoots.indexOf(rootOf(name)) < 0) return name;
  }
  return nameForKey(key);
}

export const NAME_POOL_SIZE = NAME_ROOTS.length * NAME_SUFFIXES.length;
