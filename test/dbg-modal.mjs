import puppeteer from 'puppeteer';
const b = await puppeteer.launch({args:['--no-sandbox']});
const p = await b.newPage();
p.on('console', m => console.log('CONSOLE:', m.type(), m.text().slice(0,150)));
p.on('pageerror', e => console.log('PAGEERROR:', String(e).slice(0,200)));
await p.setViewport({width:320, height:533, deviceScaleFactor:1});
await p.goto('http://localhost:8124/start.html', {waitUntil:'networkidle0', timeout:30000});
await new Promise(r=>setTimeout(r,1500));
const m = await p.evaluate(() => {
  const md = document.querySelector('#setup-modal');
  return {cls: md.className, display: getComputedStyle(md).display,
    hiddenRule: [...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch(e){return []}}).filter(r=>r.selectorText==='.hidden').length};
});
console.log(JSON.stringify(m));
await b.close();
