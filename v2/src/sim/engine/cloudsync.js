// مزامنة الحفظ السحابي: تلقائية مرة كل شهر لعبة، قابلة للإيقاف، تفشل بصمت وتبقي اللعبة محلية.
import { createCloud } from './cloud.js';
import { migrateState } from './migrations.js';

const cloud = createCloud();
const KEY = 'dvos_cloud_sync';
export const cloudAvailable = () => cloud.enabled;
// افتراضيًا: متوقف. لا يخرج شيء من الجهاز حتى يفعّله اللاعب بنفسه (زر في لوحة الشركة).
export function syncOn() { try { return cloud.enabled && localStorage.getItem(KEY) === '1'; } catch { return false; } }
// العلم الرئيسي: لما يكون مطفأ، لا طلب شبكة ولا كتابة، واللوحة تختفي.
export function setSync(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* تجاهل */ } }

let lastMonth = -1;
export async function autoSave(state) {
  if (!syncOn() || state.month === lastMonth) return { ok: false, skipped: true };
  lastMonth = state.month;
  const r = await cloud.saveSlot(state);
  try { if (r.ok) localStorage.setItem('dvos_cloud_last', String(Date.now())); } catch { /* تجاهل */ }
  return r;
}
export async function fetchCloudSave() {
  const s = await cloud.loadSlot();
  return s ? migrateState(s) : null;
}
export const lastSyncAt = () => { try { return Number(localStorage.getItem('dvos_cloud_last') || 0); } catch { return 0; } };
