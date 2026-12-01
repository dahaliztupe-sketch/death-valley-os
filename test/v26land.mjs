import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 540, height: 960, deviceScaleFactor: 1, isMobile: true });
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => localStorage.clear());
await new Promise(r => setTimeout(r, 2500));
await p.screenshot({ path: '/downloads/v26-landing.png' });
await b.close();
