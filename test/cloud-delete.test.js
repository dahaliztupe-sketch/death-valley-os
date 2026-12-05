// حذف النسخة السحابية: يرسل DELETE لمستند uid ويعد 404 نجاحًا ويعالج الفشل بلا استثناء
const { createCloud } = await import('../js/engine/cloud.js');
const mem = { _: {}, getItem(k) { return k in this._ ? this._[k] : null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
let calls = []; let status = 200;
const mock = async (url, opt = {}) => {
  calls.push([opt.method || 'GET', url]);
  if (url.includes('accounts:signUp')) return { ok: true, status: 200, json: async () => ({ localId: 'u1', idToken: 't', expiresIn: '3600' }) };
  return { ok: status < 400, status, json: async () => ({}) };
};
let fails = 0; const t = (c, m) => { if (!c) { console.log('FAIL', m); fails++; } };
const off = createCloud({ config: { apiKey: '', projectId: '' } });
t((await off.deleteSlot()).ok === false, 'disabled returns not ok');
const on = createCloud({ masterOn: true, config: { apiKey: 'k', projectId: 'p' }, fetchFn: mock, storage: mem });
let r = await on.deleteSlot();
t(r.ok && calls.some(([m, u]) => m === 'DELETE' && u.endsWith('/saves/u1')), 'DELETE saves/uid');
status = 404; r = await on.deleteSlot(); t(r.ok, '404 counts as ok');
status = 500; r = await on.deleteSlot(); t(!r.ok, '500 is not ok');
const boom = createCloud({ masterOn: true, config: { apiKey: 'k', projectId: 'p' }, fetchFn: async () => { throw new Error('net'); }, storage: { getItem: () => null, setItem() {} } });
r = await boom.deleteSlot(); t(!r.ok, 'network error handled');
// حذف إدخال لوحة الصدارة: DELETE leaderboard/uid، و404 نجاح، والفشل بلا استثناء
t((await off.deleteScore()).ok === false, 'deleteScore disabled returns not ok');
calls = []; status = 200;
r = await on.deleteScore();
t(r.ok && calls.some(([m, u]) => m === 'DELETE' && u.endsWith('/leaderboard/u1')), 'DELETE leaderboard/uid');
status = 404; r = await on.deleteScore(); t(r.ok, 'deleteScore 404 counts as ok');
status = 403; r = await on.deleteScore(); t(!r.ok, 'deleteScore 403 is not ok');
r = await boom.deleteScore(); t(!r.ok, 'deleteScore network error handled');
if (fails) process.exit(1); console.log('cloud-delete OK');
