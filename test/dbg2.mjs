import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
p.on('console', m => console.log('[console]', m.text().slice(0, 400)));
await p.goto('http://127.0.0.1:8901/test/dbg3.html', { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise(r => setTimeout(r, 3000));
console.log('result:', await p.evaluate(() => window.__r));
await b.close();
