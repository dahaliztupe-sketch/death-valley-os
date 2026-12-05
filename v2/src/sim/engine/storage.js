// حفظ IndexedDB: مرآة لحفظ localStorage ولقطات شهرية، لحمايتك لو مسح المتصفح localStorage.
// localStorage يبقى المصدر المتزامن الأساسي؛ IndexedDB نسخة احتياطية تُستعاد تلقائيًا عند الحاجة.
// مخطط القاعدة له نسخة مستقلة (DB_VERSION) وترقيات في onupgradeneeded.
import { migrateState, isPlayableState } from './migrations.js';

const DB_NAME = 'dvos';
const DB_VERSION = 2;
const SAVE_KEY = 'dvos_save_v1';

function open() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no-idb'));
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (ev) => {
      const db = req.result;
      const old = ev.oldVersion;
      if (old < 1) db.createObjectStore('saves');                       // v1: الحفظ الحالي
      if (old < 2) db.createObjectStore('history', { keyPath: 'month' }); // v2: لقطة لكل شهر
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(db, store, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const r = fn(t.objectStore(store));
    t.oncomplete = () => resolve(r && r.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

let timer = null;
// يُستدعى بعد كل حفظ؛ يؤجل الكتابة قليلًا ليجمع الحفظات المتتالية
export function mirrorSave(state) {
  clearTimeout(timer);
  const copy = JSON.stringify(state);
  timer = setTimeout(async () => {
    try {
      const db = await open();
      const s = JSON.parse(copy);
      await tx(db, 'saves', 'readwrite', st => st.put({ savedAt: Date.now(), month: s.month, state: s }, 'current'));
      await tx(db, 'history', 'readwrite', st => st.put({ month: s.month, savedAt: Date.now(), state: s }));
      db.close();
    } catch { /* المتصفح لا يدعم أو الخصوصية: نتجاهل بصمت */ }
  }, 400);
}

export async function readMirror() {
  try {
    const db = await open();
    const rec = await tx(db, 'saves', 'readonly', st => st.get('current'));
    db.close();
    const st = rec ? migrateState(rec.state) : null;
    return isPlayableState(st) ? st : null;
  } catch { return null; }
}

export async function listHistory() {
  try {
    const db = await open();
    const all = await tx(db, 'history', 'readonly', st => st.getAll());
    db.close();
    return (all || []).map(r => ({ month: r.month, savedAt: r.savedAt })).sort((a, b) => a.month - b.month);
  } catch { return []; }
}

export async function clearMirror() {
  clearTimeout(timer);
  try {
    const db = await open();
    await tx(db, 'saves', 'readwrite', st => st.clear());
    await tx(db, 'history', 'readwrite', st => st.clear());
    db.close();
  } catch { /* تجاهل */ }
}

// إن اختفى حفظ localStorage وبقيت النسخة الاحتياطية: استعدها. يعيد true عند الاستعادة.
export async function restoreIfMissing() {
  try {
    if (localStorage.getItem(SAVE_KEY)) return false;
    // لاعب بدأ لعبة جديدة عمدًا: لا نبعث الحفظ القديم من القبر
    if (localStorage.getItem('dvos_cleared')) { await clearMirror(); return false; }
    const s = await readMirror();
    if (!s) return false;
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch { return false; }
}

// V2: خانات حفظ مسمّاة على الجهاز نفسه — بلا حساب ولا شبكة. الحفظ التلقائي يبقى في مكانه،
// والخانات نسخ يسمّيها اللاعب ويعود إليها متى شاء.
const SLOT_PREFIX = 'dvos_slot_v1_';

export function listSlots() {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k.indexOf(SLOT_PREFIX) !== 0) continue;
      try {
        const rec = JSON.parse(localStorage.getItem(k));
        if (rec && rec.state) out.push({ id: k.slice(SLOT_PREFIX.length), name: rec.name || 'خانة', savedAt: rec.savedAt || 0, month: rec.state.month || 1 });
      } catch { /* خانة تالفة: نتجاهلها ولا نمسحها */ }
    }
  } catch { /* تخزين محظور */ }
  return out.sort((a, b) => b.savedAt - a.savedAt);
}

export function writeSlot(id, name, stateJson) {
  try {
    const state = typeof stateJson === 'string' ? JSON.parse(stateJson) : stateJson;
    if (!state || typeof state.month !== 'number') return { ok: false, reason: 'bad-state' };
    localStorage.setItem(SLOT_PREFIX + id, JSON.stringify({ name: String(name || 'خانة').slice(0, 40), savedAt: Date.now(), state }));
    return { ok: true };
  } catch { return { ok: false, reason: 'storage' }; }
}

export function readSlot(id) {
  try {
    const rec = JSON.parse(localStorage.getItem(SLOT_PREFIX + id));
    if (!rec || !rec.state) return null;
    const st = migrateState(rec.state);
    if (!isPlayableState(st)) return null;
    return { name: rec.name, savedAt: rec.savedAt, state: st };
  } catch { return null; }
}

export function deleteSlot(id) {
  try { localStorage.removeItem(SLOT_PREFIX + id); return true; } catch { return false; }
}
