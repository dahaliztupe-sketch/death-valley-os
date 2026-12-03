import puppeteer from 'puppeteer';
const b = await puppeteer.launch({args:['--no-sandbox']});
const p = await b.newPage();
await p.setViewport({width:360, height:640, deviceScaleFactor:1});
await p.goto('http://localhost:8123/start.html', {waitUntil:'networkidle0', timeout:30000});
await new Promise(r=>setTimeout(r,1500));
const m = await p.evaluate(() => {
  const de = document.documentElement, bd = document.body;
  const btn = document.getElementById('btn-new');
  const r = btn ? btn.getBoundingClientRect() : null;
  const scroller = [bd, de, ...document.querySelectorAll('body *')].filter(e => e.scrollHeight > e.clientHeight + 20 && e.clientHeight > 0).map(e => ({sel: e.tagName+'.'+(e.className&&e.className.baseVal===undefined?e.className:''), sh: e.scrollHeight, ch: e.clientHeight}));
  return {docSH: de.scrollHeight, winH: innerHeight, bodySH: bd.scrollHeight,
    btnRect: r && {top: r.top, bottom: r.bottom, h: r.height},
    canScrollWin: de.scrollHeight > innerHeight + 5, scrollers: scroller.slice(0,6)};
});
console.log(JSON.stringify(m, null, 1));
// try scrolling to bottom and re-measure button
await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
await new Promise(r=>setTimeout(r,600));
const m2 = await p.evaluate(() => { const r = document.getElementById('btn-new').getBoundingClientRect(); return {scrollY, btnTop: r.top, btnH: r.height, btnVisible: r.top >= 0 && r.bottom <= innerHeight}; });
console.log('AFTER SCROLL:', JSON.stringify(m2));
await p.screenshot({path:'/tmp/start-360-bottom.png'});
await b.close();
