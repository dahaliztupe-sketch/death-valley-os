// سجل جلسة محلي فقط (لا شبكة ولا إرسال): يساعد في الـplaytest. اللاعب ينسخه بنفسه.
const KEY = 'dvos-session-log';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
export function logEvent(type, data = {}) {
  try { const a = read(); a.push({ t: Date.now(), type, ...data }); localStorage.setItem(KEY, JSON.stringify(a.slice(-300))); } catch { /* ignore */ }
}
export const exportLog = () => JSON.stringify(read());
export const clearLog = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
