// محلل النية العربي: يطبع النص ويصنف القرار إلى نية معروفة. مجاني ويعمل دون اتصال.

export const INTENTS = [
  'launch_feature', 'marketing', 'refactor', 'pivot', 'rest', 'overwork',
  'raise_prices', 'cut_costs', 'sales_push', 'dirty_trick', 'expand', 'fundraise',
  'layoff', 'partnership', 'focus_retention',
];

function normalize(text) {
  return String(text)
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const KEYWORDS = {
  launch_feature: ['اطلق ميزه', 'ميزه جديده', 'اضف ميزه', 'طور ميزه', 'بناء ميزه', 'ميزه', 'خاصيه', 'اطلاق المنتج', 'اصدر تحديث', 'تحديث جديد'],
  marketing: ['تسويق', 'حمله', 'اعلانات', 'اعلان', 'روج', 'ترويج', 'سوشيال', 'ماركتنج', 'انتشار'],
  refactor: ['اعاده هيكله', 'هيكله الكود', 'دين تقني', 'سدد الدين', 'نظف الكود', 'ريفاكتور', 'اصلح البنيه', 'refactor'],
  pivot: ['انعطف', 'انعطاف', 'غير الاتجاه', 'بيفوت', 'pivot', 'غير الفكره', 'شريحه اخري', 'غير السوق'],
  rest: ['استرح', 'اجازه', 'ارتح', 'استعد صحتي', 'نوم', 'ارتاح', 'توقف عن العمل', 'استرخ'],
  overwork: ['بلا توقف', 'طوال الشهر', 'عمل مكثف', 'اسهر', 'اضاعف الانتاجيه', 'عطله', 'كرانش', 'crunch', 'ليل نهار'],
  raise_prices: ['ارفع الاسعار', 'زياده الاسعار', 'ارفع السعر', 'زيد السعر', 'غالي'],
  cut_costs: ['قلص التكاليف', 'خفض التكاليف', 'قلص المصاريف', 'وفّر', 'وفر', 'تقشف', 'خفض المصاريف', 'اجل الصرف'],
  sales_push: ['مبيعات', 'مكالمات', 'بيع مباشر', 'عملاء جدد', 'دوره مبيعات', 'اصطاد عملاء', 'عروض بيع'],
  dirty_trick: ['اشاعه', 'قذره', 'مناوره قذره', 'اضرب سمعه', 'سمعه المنافس', 'خرب', 'سرقه موظف', 'اخترق', 'قاعده بيانات المنافس'],
  expand: ['توسع عالمي', 'سوق جديد', 'اوروبا', 'امريكا', 'اسيا', 'عالمي', 'خريطه العالم', 'افتتح فرع', 'خليجي', 'السعوديه', 'الامارات', 'توسع'],
  layoff: ['سرح', 'تسريح', 'اطرد اضعف', 'قلص الفريق', 'صغر الفريق', 'فصل موظف', 'خفض الرواتب', 'قلص الرواتب'],
  partnership: ['شراكه', 'شارك', 'تحالف', 'اعقد شراكه', 'شركه اكبر', 'توزيع'],
  focus_retention: ['احتفاظ', 'العملاء الحاليين', 'وفاء العملاء', 'قلل التسرب', 'تسرب', 'اسمع العملاء', 'شهر مع العملاء', 'ارضاء العملاء', 'الاحتفاظ'],
  fundraise: ['استثمار', 'مستثمر', 'مستثمرين', 'جوله تمويل', 'تمويل', 'بيتش', 'pitch', 'اعرض علي مستثمر', 'فاند'],
};

export function classify(text) {
  const norm = normalize(text);
  if (!norm) return { intent: 'unknown', confidence: 0 };
  let best = { intent: 'unknown', confidence: 0 };
  for (const [intent, words] of Object.entries(KEYWORDS)) {
    let score = 0;
    for (const w of words) {
      if (norm.includes(w)) score += w.split(' ').length;
    }
    if (score > best.confidence) best = { intent, confidence: score };
  }
  return best.confidence >= 1 ? best : { intent: 'unknown', confidence: 0 };
}
