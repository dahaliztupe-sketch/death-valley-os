// localStorage محظور تمامًا (الوضع الخاص الصارم / iframe معزول): مجرد قراءة الخاصية ترمي SecurityError.
// المطلوب: اللعبة تُحمّل ولا ترمي استثناءً غير ملتقط — تعمل بلا تخزين.
let fails = 0; const t = (c, m) => { if (!c) { console.log('FAIL', m); fails++; } };
Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError: blocked'); } });
try {
  const legacy = await import('../js/engine/legacy.js');
  let ok = true;
  try { legacy.activateLegacy(); } catch (e) { ok = false; console.log('activateLegacy threw', e.message); }
  t(ok, 'activateLegacy survives blocked localStorage');
  ok = true; try { legacy.seedState({}); } catch (e) { ok = false; }
  t(ok, 'seedState survives blocked localStorage');
  const l = legacy.loadLegacy();
  t(l && l.v === 1 && l.chars && l.chars.salma === 'unmet', 'loadLegacy returns a default record');
  t(legacy.saveLegacy(l) === false, 'saveLegacy reports failure instead of throwing');
  const { createCloud } = await import('../js/engine/cloud.js');
  ok = true; let c = null;
  try { c = createCloud({ config: { apiKey: '', projectId: '' } }); } catch (e) { ok = false; console.log('createCloud threw', e.message); }
  t(ok && c && c.enabled === false, 'createCloud survives blocked localStorage');
  const { safeLocalStorage } = await import('../js/lib/safe-storage.js');
  t(safeLocalStorage() === null, 'safeLocalStorage returns null when blocked');
  const { showStorageNotice, storageBlocked } = await import('../js/ui/storage-notice.js');
  t(storageBlocked() === true, 'storageBlocked true when blocked');
  t(showStorageNotice() === null, 'showStorageNotice is a no-op without a document');
} finally {
  delete globalThis.localStorage;
}
if (fails) process.exit(1); console.log('storage-safe OK');
