// باني سكربت التحكم الذي يُنفَّذ داخل الصفحة على الجهاز.
// يفصل بناء النص عن تنفيذه حتى يمكن اختبار أنه يُصرَّف فعلًا، ولا يعتمد على أي
// متغيّر من Node غير مُدرَج — خطأ من هذا النوع أسقط جولتين كاملتين بصمت.
export function buildDriver(bad) {
  const crisisIdx = bad ? 'crs.length - 1' : '0';
  const optIdx = bad ? 'opts.length - 1' : '0';
  return `(() => {
    const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().height > 10;
    const all = (sel) => Array.prototype.slice.call(document.querySelectorAll(sel)).filter(vis);
    const crs = all('.crisis-choices .crisis-btn');
    const cr = crs.length ? crs[${crisisIdx}] : null;
    if (cr) { cr.click(); return 'crisis'; }
    const cont = all('.card .big-btn, .ftue-skip').filter(function (b) { return /^(التالي|تابع|حسنًا|فهمت|استمر|تخطّ|نفّذ|أكّد|تأكيد)/.test(b.textContent.trim()); })[0];
    if (cont) { cont.click(); return 'continue:' + cont.textContent.trim().slice(0, 18); }
    const opts = all('.opt-list .big-btn, .more-sheet .big-btn');
    // في وضع bad نُفضّل الخيار الذي يستنزف النقد أو يزيد الدين، لأنه الأقرب للإفلاس
    const drain = opts.filter(function (b) { return /نقد ↓|دين ↑/.test(b.textContent); })[0];
    const opt = drain || (opts.length ? opts[${optIdx}] : null);
    if (opt) { opt.click(); return 'decide:' + opt.textContent.trim().slice(0, 24); }
    const any = all('.card-screen .big-btn').filter(function (b) { return !/الشركة|موسيقى|⚙/.test(b.textContent); })[0];
    if (any) { any.click(); return 'fallback:' + any.textContent.trim().slice(0, 24); }
    return '';
  })()`;
}
