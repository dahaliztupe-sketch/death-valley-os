// حسابات اختيارية (بريد + كلمة مرور) فوق الدخول المجهول الحالي. خلف علم ACCOUNTS_ENABLED.
// لا تعمل فعليًا حتى يفعّل المستخدم مزوّد Email/Password في لوحة Firebase (خارج الكود، يحتاج موافقته).
// الربط يحافظ على نفس uid، فلا تتغير قواعد Firestore ولا لوحة الصدارة. غير مُختبرة على الخلفية الحقيقية: الاختبار هنا بطلب مزيّف يتحقق من شكل الطلبات فقط.
import { CLOUD_CONFIG, CLOUD_ENABLED } from '../cloud-config.js';
export const ACCOUNTS_ENABLED = true; // مفعّل بطلب المستخدم نفسه (2 ديسمبر 2026، 10:20 م): «تسجيل الدخول بالبريد الالكتروني أو جوجل أو غيره». المُنفَّذ بريد+كلمة مرور فقط؛ الدخول بجوجل لم يُنفَّذ. اقلبه إلى false للتراجع.
const AUTH_KEY = 'dvos_cloud_auth';
const ACC_KEY = 'dvos_account_email';
const API = 'https://identitytoolkit.googleapis.com/v1/accounts';

export function createAccounts({ config = CLOUD_CONFIG, masterOn = CLOUD_ENABLED, enabled = ACCOUNTS_ENABLED, fetchFn = (...a) => fetch(...a), storage = globalThis.localStorage } = {}) {
  const ok = () => !!(masterOn && enabled && config.apiKey);
  const post = async (path, body) => {
    const r = await fetchFn(`${API}:${path}?key=${config.apiKey}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || 'HTTP ' + r.status);
    return j;
  };
  const keep = (j, email) => {
    storage.setItem(AUTH_KEY, JSON.stringify({ uid: j.localId, token: j.idToken, exp: Date.now() + Number(j.expiresIn || 3600) * 1000, refresh: j.refreshToken }));
    storage.setItem(ACC_KEY, email);
  };
  const cached = () => { try { return JSON.parse(storage.getItem(AUTH_KEY) || 'null'); } catch { return null; } };
  return {
    available: ok,
    email: () => (storage.getItem(ACC_KEY) || ''),
    // يربط الحساب المجهول الحالي ببريد وكلمة مرور (نفس uid). يتطلب جلسة مجهولة قائمة.
    async link(email, password) {
      if (!ok()) return { ok: false, reason: 'disabled' };
      const a = cached(); if (!a || !a.token) return { ok: false, reason: 'no-session' };
      if (!/^\S+@\S+\.\S+$/.test(email) || String(password).length < 8) return { ok: false, reason: 'invalid-input' };
      try {
        const j = await post('signUp', { idToken: a.token, email, password, returnSecureToken: true }); keep(j, email);
        post('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: j.idToken }).catch(() => {}); // تحقق من ملكية البريد (حد 1000 يوميًا)، لا يمنع الربط
        return { ok: true };
      }
      catch (e) { return { ok: false, reason: String(e.message) }; }
    },
    // دخول على جهاز آخر: يعيد uid نفسه، فيتبعه الحفظ السحابي.
    async signIn(email, password) {
      if (!ok()) return { ok: false, reason: 'disabled' };
      try { keep(await post('signInWithPassword', { email, password, returnSecureToken: true }), email); return { ok: true }; }
      catch (e) { return { ok: false, reason: String(e.message) }; }
    },
    async reset(email) {
      if (!ok()) return { ok: false, reason: 'disabled' };
      if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, reason: 'invalid-input' };
      try { await post('sendOobCode', { requestType: 'PASSWORD_RESET', email }); return { ok: true }; } catch (e) { return { ok: false, reason: String(e.message) }; }
    },
    signOut() { storage.removeItem(AUTH_KEY); storage.removeItem(ACC_KEY); },
  };
}
