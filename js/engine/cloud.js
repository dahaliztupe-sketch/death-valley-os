// طبقة سحابية اختيارية عبر واجهات REST الخاصة بـ Firebase (دخول مجهول + Firestore). لا SDK، ولا بريد أو هاتف.
// معطلة ما لم يُملأ js/cloud-config.js. أي فشل شبكة يترك اللعبة تعمل محليًا.
// تنبيه صريح: القواعد المجانية لا تستطيع إثبات صحة النتيجة (لا Cloud Functions بلا فوترة). الإدخالات «غير موثقة».
import { CLOUD_CONFIG, CLOUD_ENABLED } from '../cloud-config.js';
import { safeLocalStorage } from '../lib/safe-storage.js';

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// بصمة القرارات: تجمع البذرة والخلفية وسجل القرارات، فيمكن لاحقًا إعادة اللعب بالبذرة ومقارنة البصمة يدويًا
export async function runFingerprint(state) {
  const log = (state.decisionsLog || []).map(d => `${d.month}|${d.intent}|${d.text}`).join('\n');
  return sha256Hex(`${state.seedCode}|${state.backgroundId || ''}|${state.month}\n${log}`);
}

export function scoreEntry(state, ending, name, fingerprint) {
  return {
    name: String(name || 'مجهول').slice(0, 20),
    months: Math.max(0, Math.min(60, Math.floor(state.month))), // سقف اللعبة 60 شهرًا؛ كان 24 فيقصّ التشغيلات الطويلة
    valuation: Math.max(0, Math.min(1e10, Math.floor(state.highestValuation || 0))),
    ending: String(ending || ''), seed: String(state.seedCode || ''), fp: fingerprint,
  };
}

const toFields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) =>
  [k, typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }]));
const fromFields = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, v.integerValue !== undefined ? Number(v.integerValue) : v.stringValue]));

export function createCloud({ config = CLOUD_CONFIG, masterOn = CLOUD_ENABLED, fetchFn = (...a) => fetch(...a), storage = safeLocalStorage() } = {}) {
  const enabled = !!(masterOn && config.apiKey && config.projectId);
  const base = `https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/(default)/documents`;
  let auth = null;

  async function ensureAuth() {
    if (auth) return auth;
    const cached = storage && storage.getItem('dvos_cloud_auth');
    if (cached) { try { auth = JSON.parse(cached); if (auth.exp > Date.now() + 60000) return auth; } catch { /* يُنشأ من جديد */ } }
    const r = await fetchFn(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${config.apiKey}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
    if (!r.ok) throw new Error('auth ' + r.status);
    const j = await r.json();
    auth = { uid: j.localId, token: j.idToken, exp: Date.now() + Number(j.expiresIn || 3600) * 1000 };
    if (storage) storage.setItem('dvos_cloud_auth', JSON.stringify(auth));
    return auth;
  }
  const hdr = (a) => ({ 'content-type': 'application/json', authorization: 'Bearer ' + a.token });

  return {
    enabled,
    // يضمن وجود جلسة مجهولة (تُنشأ عند أول طلب فعلي فقط). تُستخدم عند ربط حساب بالبريد.
    async ensureSession() {
      if (!enabled) return { ok: false, reason: 'disabled' };
      try { const a = await ensureAuth(); return { ok: true, uid: a.uid }; }
      catch (e) { return { ok: false, reason: String(e.message || e) }; }
    },
    async submitScore(entry) {
      if (!enabled) return { ok: false, reason: 'disabled' };
      try {
        const a = await ensureAuth();
        const r = await fetchFn(`${base}/leaderboard/${a.uid}`, { method: 'PATCH', headers: hdr(a), body: JSON.stringify({ fields: toFields(entry) }) });
        return { ok: r.ok, status: r.status };
      } catch (e) { return { ok: false, reason: String(e.message || e) }; }
    },
    async topScores(n = 20) {
      if (!enabled) return [];
      try {
        const a = await ensureAuth();
        const r = await fetchFn(`${base}:runQuery`, { method: 'POST', headers: hdr(a), body: JSON.stringify({ structuredQuery: {
          from: [{ collectionId: 'leaderboard' }], orderBy: [{ field: { fieldPath: 'valuation' }, direction: 'DESCENDING' }], limit: n } }) });
        if (!r.ok) return null; // null = فشل الجلب، [] = لوحة فارغة فعلًا (للتمييز في الواجهة)
        return (await r.json()).filter(x => x.document).map(x => fromFields(x.document.fields));
      } catch { return null; }
    },
    async saveSlot(state) {
      if (!enabled) return { ok: false, reason: 'disabled' };
      try {
        const a = await ensureAuth();
        const blob = JSON.stringify(state);
        if (blob.length > 200000) return { ok: false, reason: 'too-large' };
        const r = await fetchFn(`${base}/saves/${a.uid}`, { method: 'PATCH', headers: hdr(a), body: JSON.stringify({ fields: { state: { stringValue: blob }, month: { integerValue: String(state.month) } } }) });
        return { ok: r.ok, status: r.status };
      } catch (e) { return { ok: false, reason: String(e.message || e) }; }
    },
    // حذف نسخة الحفظ السحابية (قواعد Firestore تسمح بحذف مستند uid نفسه). 404 = لا شيء للحذف = نجاح.
    async deleteSlot() {
      if (!enabled) return { ok: false, reason: 'disabled' };
      try {
        const a = await ensureAuth();
        const r = await fetchFn(`${base}/saves/${a.uid}`, { method: 'DELETE', headers: hdr(a) });
        return { ok: r.ok || r.status === 404, status: r.status };
      } catch (e) { return { ok: false, reason: String(e.message || e) }; }
    },
    // حذف إدخال لوحة الصدارة الخاص بهذا الجهاز: القواعد تسمح للمالك بحذف مستنده هو فقط. 404 = لا شيء للحذف = نجاح.
    async deleteScore() {
      if (!enabled) return { ok: false, reason: 'disabled' };
      try {
        const a = await ensureAuth();
        const r = await fetchFn(`${base}/leaderboard/${a.uid}`, { method: 'DELETE', headers: hdr(a) });
        return { ok: r.ok || r.status === 404, status: r.status };
      } catch (e) { return { ok: false, reason: String(e.message || e) }; }
    },
    async loadSlot() {
      if (!enabled) return null;
      try {
        const a = await ensureAuth();
        const r = await fetchFn(`${base}/saves/${a.uid}`, { headers: hdr(a) });
        if (!r.ok) return null;
        const j = await r.json();
        return JSON.parse(j.fields.state.stringValue);
      } catch { return null; }
    },
  };
}
