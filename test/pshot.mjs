import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const s = process.env.S || 'a';
const p = await b.newPage(); await p.setViewport({ width: 540, height: 960 });
p.on('console', m => { if (m.type() !== 'log') console.log(s, m.text().slice(0, 150)); });
await p.goto('http://127.0.0.1:8901/proto/style.html?s=' + s);
await new Promise(r => setTimeout(r, 14000));
await p.screenshot({ path: '/downloads/proto-' + s + '.png' }); await b.close(); console.log('done', s);
