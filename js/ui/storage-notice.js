// تنبيه صادق عند حظر التخزين على الجهاز: اللعبة تعمل، لكن لا شيء يُحفظ بين الجلسات.
// يظهر في كل تحميل لأن الإغلاق لا يمكن تذكّره بلا تخزين — وهذا نفسه ما يقوله التنبيه.
import { safeLocalStorage } from '../lib/safe-storage.js';

const TEXT = 'متصفحك يمنع التخزين على هذا الجهاز، فلن يُحفظ تقدمك بعد إغلاق الصفحة. اللعبة تعمل، لكن ما تبنيه يضيع مع الإغلاق.';

export function storageBlocked() { return !safeLocalStorage(); }

export function showStorageNotice(doc = (typeof document === 'undefined' ? null : document)) {
  if (!doc || !storageBlocked()) return null;
  if (doc.getElementById('storage-notice')) return null;
  const bar = doc.createElement('div');
  bar.id = 'storage-notice';
  bar.className = 'storage-notice';
  bar.setAttribute('role', 'status');
  const p = doc.createElement('p');
  p.textContent = TEXT;
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.className = 'storage-notice-x';
  btn.textContent = 'فهمت';
  btn.setAttribute('aria-label', 'إغلاق تنبيه التخزين');
  btn.addEventListener('click', () => bar.remove());
  bar.append(p, btn);
  doc.body.append(bar);
  return bar;
}
