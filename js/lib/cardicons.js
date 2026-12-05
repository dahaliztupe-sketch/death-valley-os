// أيقونات بطاقات القرار: SVG مضمّن داخل الصفحة، بلا خط رموز خارجي.
// السبب: الرموز التعبيرية (emoji) تعتمد على خط النظام؛ على بعض الأجهزة تظهر مربعًا فارغًا.
// كل رمز مستخدم في js/data يُربط بشكل هندسي واحد، واختبار test/cardicons.test.js يمنع رمزًا بلا ربط.

const S = (inner) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';

const GLYPHS = {
  // شخص
  person: S('<circle cx="12" cy="8" r="3.2"/><path d="M5.5 19.5c0-3.4 2.9-5.6 6.5-5.6s6.5 2.2 6.5 5.6"/>'),
  // مستند
  doc: S('<path d="M7 3.5h6.5L18 8v12.5H7z"/><path d="M13 3.5V8h5"/><path d="M9.5 12h6M9.5 15.5h6"/>'),
  // رسم بياني
  chart: S('<path d="M4 19.5h16"/><path d="M7.5 19.5V11M12 19.5V6.5M16.5 19.5V9"/>'),
  // مال
  money: S('<rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="12" cy="12" r="2.4"/><path d="M6.5 10v4M17.5 10v4"/>'),
  // تحذير/منع
  warn: S('<path d="M12 4.5 21 19.5H3z"/><path d="M12 10v4.2"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>'),
  // إطلاق
  rocket: S('<path d="M12 3.5c3.2 2 4.8 5.2 4.8 8.6L12 16l-4.8-3.9C7.2 8.7 8.8 5.5 12 3.5z"/><circle cx="12" cy="9.2" r="1.5"/><path d="M9 16.5 7 20M15 16.5 17 20"/>'),
  // تجربة
  flask: S('<path d="M10 4h4v4.2l4.2 9.3a2 2 0 0 1-1.8 2.9H7.6a2 2 0 0 1-1.8-2.9L10 8.2z"/><path d="M8.4 14h7.2"/>'),
  // هدف/بحث
  target: S('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>'),
  // ربط
  link: S('<path d="M10 13.5a4 4 0 0 1 0-5.6l1.6-1.6a4 4 0 0 1 5.6 5.6L16 13"/><path d="M14 10.5a4 4 0 0 1 0 5.6L12.4 17.7A4 4 0 0 1 6.8 12.1L8 11"/>'),
  // صندوق/أصل
  box: S('<path d="M12 3.5 20 8v8l-8 4.5L4 16V8z"/><path d="M4 8l8 4.5L20 8M12 12.5V20"/>'),
  // هاتف
  phone: S('<path d="M6 4.5h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2 2C10.5 20 4 13.5 4 6.5a2 2 0 0 1 2-2z"/>'),
};

// ربط كل رمز مستخدم في js/data بشكل واحد. مفتاح غير موجود هنا = فحص فاشل.
export const ICON_BY_EMOJI = {
  '🗣': 'person', '🧑‍💻': 'person', '🧑‍🏫': 'person', '🤝': 'person', '🤲': 'person', '🚶': 'person',
  '📝': 'doc', '📜': 'doc', '📘': 'doc', '📰': 'doc', '📬': 'doc', '📅': 'doc', '🧾': 'doc', '🎟': 'doc',
  '📊': 'chart', '📈': 'chart', '🧮': 'chart',
  '💵': 'money', '💰': 'money', '💸': 'money', '🏷': 'money', '🏦': 'money',
  '🚫': 'warn', '🛑': 'warn', '⚖️': 'warn', '✂️': 'warn',
  '🚀': 'rocket',
  '🧪': 'flask',
  '🎯': 'target', '🔍': 'target', '🧭': 'target', '🗺': 'target', '🧲': 'target', '🌍': 'target',
  '🔗': 'link',
  '📁': 'box', '🗂': 'box', '🧩': 'box', '📦': 'box', '🔌': 'box', '🪑': 'box', '🏢': 'box', '🏛': 'box',
  '☎️': 'phone',
};

export const GLYPH_NAMES = Object.keys(GLYPHS);

export function cardIconSvg(emoji) {
  const name = ICON_BY_EMOJI[String(emoji || '').trim()];
  return name ? GLYPHS[name] : null;
}
