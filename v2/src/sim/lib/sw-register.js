// تسجيل عامل الخدمة (يعمل فقط على https أو localhost). فشله لا يؤثر على اللعبة.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
