// سجل الإرث: ذاكرة صغيرة على الجهاز فقط تنتقل بين التشغيلات (حملة «الوادي يتذكر»).
// لا Firestore، لا مزامنة، لا نص حر. حد أقصى 5 شخصيات + عدّادان. قابل للمسح.
import { safeLocalStorage } from '../lib/safe-storage.js';
export const LEGACY_KEY = 'dvos_legacy_v1';
export const CHARS = ['salma', 'tariq', 'rania', 'amin'];
export const STATES = ['unmet', 'trusted', 'used', 'betrayed', 'saved'];
const empty = () => ({ v: 1, runs: 0, last: '', chars: Object.fromEntries(CHARS.map(c => [c, 'unmet'])) });

export function loadLegacy(storage = safeLocalStorage()) {
  try {
    const o = JSON.parse(storage.getItem(LEGACY_KEY));
    if (!o || o.v !== 1) return empty();
    const base = empty();
    for (const c of CHARS) if (STATES.includes(o.chars && o.chars[c])) base.chars[c] = o.chars[c];
    base.runs = Math.min(99, Math.max(0, o.runs | 0));
    base.last = typeof o.last === 'string' ? o.last.slice(0, 20) : '';
    return base;
  } catch { return empty(); }
}
export function saveLegacy(l, storage = safeLocalStorage()) {
  try { storage.setItem(LEGACY_KEY, JSON.stringify(l)); return true; } catch { return false; }
}
export function resetLegacy(storage = safeLocalStorage()) {
  try { storage.removeItem(LEGACY_KEY); } catch { /* تجاهل */ }
  return empty();
}
// يُستدعى عند ختام تشغيل: يثبّت حالات هذا التشغيل ويزيد العدّاد.
export function commitRun(state, endingType, storage = safeLocalStorage()) {
  const l = loadLegacy(storage);
  const cs = (state.flags && state.flags.camp) || {};
  for (const c of CHARS) if (STATES.includes(cs[c]) && cs[c] !== 'unmet') l.chars[c] = cs[c];
  l.runs = Math.min(99, l.runs + 1);
  l.last = String(endingType || '');
  saveLegacy(l, storage);
  return l;
}
// الإرث النشط في الذاكرة فقط (لا يدخل ملف الحفظ ولا المزامنة السحابية).
let active = empty();
export const activeLegacy = () => active;
export function activateLegacy(storage = safeLocalStorage()) { active = loadLegacy(storage); return active; }
// يُستدعى لعبة جديدة: يفعّل الإرث ويبدأ حالة هذا التشغيل (كلها unmet).
export function seedState(state, storage = safeLocalStorage()) {
  state.flags = state.flags || {};
  activateLegacy(storage);
  state.flags.camp = Object.fromEntries(CHARS.map(c => [c, 'unmet']));
  return state;
}
