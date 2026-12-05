// جلسة سحابية مضمونة (ensureSession): تُنشأ عند أول طلب، تُعاد من الذاكرة ومن التخزين، وتفشل بأمان بلا استثناء
const { createCloud } = await import('../js/engine/cloud.js');
const mem = () => ({ _: {}, getItem(k) { return k in this._ ? this._[k] : null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } });
let fails = 0; const t = (c, m) => { if (!c) { console.log('FAIL', m); fails++; } };
let calls = [];
const mock = async (url, opt = {}) => {
  calls.push([opt.method || 'GET', url]);
  if (url.includes('accounts:signUp')) return { ok: true, status: 200, json: async () => ({ localId: 'u1', idToken: 't1', expiresIn: '3600' }) };
  return { ok: true, status: 200, json: async () => ({}) };
};
const off = createCloud({ config: { apiKey: '', projectId: '' } });
t((await off.ensureSession()).ok === false, 'disabled: no session');
const st = mem();
const c = createCloud({ masterOn: true, config: { apiKey: 'k', projectId: 'p' }, fetchFn: mock, storage: st });
let r = await c.ensureSession();
t(r.ok && r.uid === 'u1', 'creates session and returns uid');
t(calls.length === 1 && calls[0][1].includes('accounts:signUp?key=k'), 'one anonymous signUp request');
t(JSON.parse(st.getItem('dvos_cloud_auth')).token === 't1', 'session cached where accounts.link reads it');
r = await c.ensureSession(); t(r.ok && calls.length === 1, 'reuses in-memory session');
const c2 = createCloud({ masterOn: true, config: { apiKey: 'k', projectId: 'p' }, fetchFn: mock, storage: st });
r = await c2.ensureSession(); t(r.ok && calls.length === 1, 'reuses stored session on a new instance');
const boom = createCloud({ masterOn: true, config: { apiKey: 'k', projectId: 'p' }, fetchFn: async () => { throw new Error('Failed to fetch'); }, storage: mem() });
r = await boom.ensureSession(); t(r.ok === false && /Failed to fetch/.test(r.reason || ''), 'network failure reported, not thrown');
const bad = createCloud({ masterOn: true, config: { apiKey: 'k', projectId: 'p' }, fetchFn: async () => ({ ok: false, status: 500, json: async () => ({}) }), storage: mem() });
r = await bad.ensureSession(); t(r.ok === false && /500/.test(r.reason || ''), 'HTTP failure reported');
if (fails) { console.log(fails + ' FAIL'); process.exit(1); }
console.log('cloud-session OK');
