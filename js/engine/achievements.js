// إنجازات محلية على الجهاز فقط (dvos_ach_v1). لا شبكة ولا لوحة صدارة. لا إنجاز على النهايات المأساوية.
export const ACH_KEY = 'dvos_ach_v1';
export const ACHIEVEMENTS = [
  { id: 'first-end', title: 'أول وادٍ', desc: 'أنهِ تشغيلًا واحدًا', test: (c) => c.runs >= 1 },
  { id: 'survivor', title: 'نجوتَ', desc: 'اصل إلى نهاية النجاة', test: (c) => c.ending === 'survivor' },
  { id: 'acquired', title: 'صفقة', desc: 'انتهِ بالاستحواذ على شركتك', test: (c) => c.ending === 'acquired' },
  { id: 'five-runs', title: 'عائد إلى الوادي', desc: 'أنهِ خمسة تشغيلات', test: (c) => c.runs >= 5 },
  { id: 'know-all', title: 'يعرفون اسمك', desc: 'قابل سلمى وطارق ورانيا وأمين', test: (c) => c.chars.every((s) => s !== 'unmet') },
  { id: 'trust-all', title: 'وفاء', desc: 'اكسب ثقة الأربعة أو حمايتهم', test: (c) => c.chars.every((s) => s === 'trusted' || s === 'saved') },
  { id: 'hard-month-36', title: 'ثلاث سنوات', desc: 'اصمد حتى الشهر 36', test: (c) => c.month >= 36 },
  { id: 'cash-rich', title: 'خزينة ممتلئة', desc: 'انتهِ التشغيل والسيولة فوق مليون', test: (c) => c.cash >= 1_000_000 },
  { id: 'shoulder', title: 'كتف بكتف', desc: 'انهِ التشغيل وموظف يثق بك ثقة عميقة', test: (c) => c.founderBond },
  { id: 'declared-war', title: 'عدو معلن', desc: 'أشعل حربًا معلنة مع منافس وعِش لترويها', test: (c) => c.atWar },
  { id: 'full-memory', title: 'ذاكرة ممتلئة', desc: 'موظف يحمل أربع ذكريات من شركتك', test: (c) => c.fullMemory },
];
export function loadAch(storage = globalThis.localStorage) {
  try { const o = JSON.parse(storage.getItem(ACH_KEY)); return Array.isArray(o) ? o.filter((id) => ACHIEVEMENTS.some((a) => a.id === id)) : []; } catch { return []; }
}
// يُستدعى بعد commitRun. يعيد الإنجازات الجديدة فقط.
export function evaluateAch(state, endingType, legacy, storage = globalThis.localStorage) {
  const rels = state.relations || {};
  const ctx = { ending: String(endingType || ''), runs: legacy.runs, chars: Object.values(legacy.chars), month: state.month || 0, cash: state.cash || 0,
    founderBond: Object.keys(rels).some(k => k.split('|').includes('founder') && rels[k] >= 60),
    atWar: (state.rivals || []).some(r => r.declaredWar),
    fullMemory: (state.employees || []).some(e => Array.isArray(e.memory) && e.memory.length >= 4) };
  const have = new Set(loadAch(storage)); const fresh = [];
  for (const a of ACHIEVEMENTS) if (!have.has(a.id) && a.test(ctx)) { have.add(a.id); fresh.push(a); }
  if (fresh.length) { try { storage.setItem(ACH_KEY, JSON.stringify([...have])); } catch {} }
  return fresh;
}
export function resetAch(storage = globalThis.localStorage) { try { storage.removeItem(ACH_KEY); } catch {} }
