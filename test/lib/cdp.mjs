// عميل CDP صغير: يتصل بمقبس WebView مباشرة (WebView لا يدعم Target.getBrowserContexts).
import http from 'node:http';
import { writeFileSync } from 'node:fs';

// مهلة الأمر الواحد: التقييمات العادية بالملّي ثانية؛ 30ث تكفي وتمنع 90ث × عشرات التكرارات على صفحة مجمّدة
const CDP_TIMEOUT_MS = Number(process.env.CDP_TIMEOUT_MS || 30000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const getJson = (path, port = 9222) => new Promise((resolve, reject) => {
  const req = http.get(`http://127.0.0.1:${port}${path}`, (r) => {
    let d = '';
    r.on('data', (c) => (d += c));
    r.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(new Error('رد غير JSON')); } });
  });
  req.on('error', reject);
  req.setTimeout(5000, () => req.destroy(new Error('مهلة /json')));
});

class CDP {
  constructor(url, shotsDir = 'e2e-shots') {
    this.shotsDir = shotsDir;
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      } else if (m.method) {
        (this.listeners.get(m.method) || []).forEach((f) => f(m.params));
      }
    });
  }
  ready() {
    return new Promise((res, rej) => {
      this.ws.addEventListener('open', () => res());
      this.ws.addEventListener('error', () => rej(new Error('فشل مقبس CDP')));
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); rej(new Error('مهلة ' + method)); }
      }, CDP_TIMEOUT_MS);
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'خطأ تنفيذ');
    return r.result.value;
  }
  async waitFor(expression, timeout = 30000, label = '') {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      try { if (await this.eval(expression)) return true; } catch {}
      await sleep(500);
    }
    throw new Error('انتهت المهلة: ' + (label || expression));
  }
  async shot(name) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${this.shotsDir}/${name}.png`, Buffer.from(r.data, 'base64'));
  }
  close() { try { this.ws.close(); } catch {} }
}


export { CDP, getJson, sleep };
