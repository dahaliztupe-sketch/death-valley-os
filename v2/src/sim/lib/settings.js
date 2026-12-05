// إعدادات اللاعب: تُحفظ على الجهاز فقط (dvos_settings_v1) وتُطبَّق فورًا. لا شبكة ولا حساب.
const KEY = 'dvos_settings_v1';
export const DEFAULTS = { music: 1, sfx: 1, ambient: 1, text: 'm', motion: 'auto', contrast: false, haptics: true };
const TEXTS = ['m', 'l', 'xl'], MOTIONS = ['auto', 'reduce'];
let cur = { ...DEFAULTS };
const subs = new Set();
const clamp01 = (v) => { v = Number(v); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1; };
export function sanitize(o) {
  const r = { ...DEFAULTS }; if (!o || typeof o !== 'object') return r;
  for (const k of ['music', 'sfx', 'ambient']) if (k in o) r[k] = clamp01(o[k]);
  if (TEXTS.includes(o.text)) r.text = o.text;
  if (MOTIONS.includes(o.motion)) r.motion = o.motion;
  if (typeof o.contrast === 'boolean') r.contrast = o.contrast;
  if (typeof o.haptics === 'boolean') r.haptics = o.haptics;
  return r;
}
try { cur = sanitize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { cur = { ...DEFAULTS }; }
export const getSettings = () => ({ ...cur });
export function applyClasses() {
  if (typeof document === 'undefined') return;
  const c = document.documentElement.classList;
  c.toggle('text-l', cur.text === 'l'); c.toggle('text-xl', cur.text === 'xl');
  c.toggle('reduce-motion', cur.motion === 'reduce'); c.toggle('hi-contrast', cur.contrast);
}
export function setSetting(k, v) {
  cur = sanitize({ ...cur, [k]: v });
  try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch {}
  applyClasses(); subs.forEach((f) => { try { f(cur, k); } catch {} });
}
export function resetSettings() { cur = { ...DEFAULTS }; try { localStorage.removeItem(KEY); } catch {} applyClasses(); subs.forEach((f) => { try { f(cur, '*'); } catch {} }); }
export const onSettings = (f) => { subs.add(f); return () => subs.delete(f); };
export const hapticsOn = () => cur.haptics;
applyClasses();
