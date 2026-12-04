import puppeteer from 'puppeteer';
const b = await puppeteer.launch({args:['--no-sandbox']});
const p = await b.newPage();
await p.setViewport({width:320, height:533, deviceScaleFactor:1});
await p.goto('http://localhost:8124/start.html', {waitUntil:'networkidle0', timeout:30000});
await new Promise(r=>setTimeout(r,1200));
const m = await p.evaluate(() => {
  const r = document.getElementById('btn-new').getBoundingClientRect();
  return {winH: innerHeight, btnTop: Math.round(r.top), btnBottom: Math.round(r.bottom), fullyVisible: r.top >= 0 && r.bottom <= innerHeight};
});
console.log(JSON.stringify(m));
await p.screenshot({path:'/tmp/start-320.png'});
await b.close();
