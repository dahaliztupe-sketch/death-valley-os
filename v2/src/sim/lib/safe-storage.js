// وصول آمن إلى localStorage: بعض المتصفحات (وضع خاص صارم، iframe معزول، إعدادات حظر) ترمي عند مجرد قراءة الخاصية،
// فلا يكفي try/catch حول getItem. هذه الدالة تُرجع null بدل أن ترمي، وكل مستهلك يتعامل مع null كـ«لا تخزين».
export function safeLocalStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}
