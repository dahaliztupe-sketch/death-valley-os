// تحقق بقياسات DOM عند 360x640 (شاشة المستخدم): لا قصّ ولا شريط سفلي يغطي ولا تكرار.
import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 360, height: 640, isMobile: true, hasTouch: true });
const errors = [];
p.on('pageerror', e => errors.push(e.message));
await p.goto('http://127.0.0.1:8125/', { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 1000));
await p.type('#founder-name', 'عبدالرحمن'); await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForNavigation({ waitUntil: 'networkidle0', timeout: 15000 }).catch(() => {});
await new Promise(r => setTimeout(r, 4500));
await p.evaluate(() => { const t = [...document.querySelectorAll('button')].find(b => b.offsetParent && b.textContent.trim() === 'ابدأ'); if (t) t.click(); });
await new Promise(r => setTimeout(r, 2000));

const measure = () => p.evaluate(() => {
  const scr = document.querySelector('.card-screen');
  const bar = document.querySelector('.card-bar');
  const btns = [...scr.querySelectorAll('button.big-btn')].filter(b => b.offsetParent);
  const last = btns[btns.length - 1];
  scr.scrollTop = scr.scrollHeight;
  const lb = last.getBoundingClientRect(), bb = bar.getBoundingClientRect();
  return { canScroll: scr.scrollHeight > scr.clientHeight, scrollH: scr.scrollHeight, clientH: scr.clientHeight,
    lastBottom: Math.round(lb.bottom), barTop: Math.round(bb.top), covered: lb.bottom > bb.top,
    labels: btns.map(b => b.querySelector('.opt-lbl')?.textContent || b.textContent.trim().slice(0, 20)) };
});

const before = await measure();
console.log('decision card:', JSON.stringify({ canScroll: before.canScroll, covered: before.covered, opts: before.labels.length }));
console.log('dupes:', before.labels.length - new Set(before.labels).size);
await p.screenshot({ path: '/tmp/scroll-decision.png' });

await p.evaluate(() => { const m = [...document.querySelectorAll('button')].find(b => b.offsetParent && /قرارات أخرى/.test(b.textContent)); if (m) m.click(); });
await new Promise(r => setTimeout(r, 800));
const after = await measure();
console.log('expanded:', JSON.stringify({ canScroll: after.canScroll, covered: after.covered, opts: after.labels.length }));
console.log('expanded dupes:', after.labels.length - new Set(after.labels).size);
await p.screenshot({ path: '/tmp/scroll-expanded-bottom.png' });
// ولقطة لأعلى القائمة الموسعة
await p.evaluate(() => { document.querySelector('.card-screen').scrollTop = 0; });
await new Promise(r => setTimeout(r, 400));
await p.screenshot({ path: '/tmp/scroll-expanded-top.png' });
console.log('pageerrors:', errors.length ? errors.join(' | ') : 'none');
await b.close();
