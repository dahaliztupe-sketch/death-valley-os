import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 1400, height: 1150, deviceScaleFactor: 1.5 });
await p.goto('http://127.0.0.1:8901/test/fonts.html', { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise(r => setTimeout(r, 1200));
await p.screenshot({ path: '/tmp/font-specimen.png' });
await b.close();
console.log('ok');
