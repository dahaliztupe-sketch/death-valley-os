// ارتفاع العرض المرئي الحقيقي: على أندرويد لا تنكمش وحدات vh عند فتح لوحة المفاتيح،
// فتُدفن أزرار النوافذ تحت اللوحة. ننشر --vvh من visualViewport (Chrome 61+) ونستخدمه في CSS.
(function () {
  var vv = typeof window !== 'undefined' ? window.visualViewport : null;
  if (!vv) return;
  var root = document.documentElement;
  var apply = function () {
    try { root.style.setProperty('--vvh', Math.round(vv.height) + 'px'); } catch (e) {}
  };
  vv.addEventListener('resize', apply);
  vv.addEventListener('scroll', apply);
  window.addEventListener('orientationchange', apply);
  apply();
})();
export {};
