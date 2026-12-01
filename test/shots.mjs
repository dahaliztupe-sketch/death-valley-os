// لقطات شاشة محلية للمراجعة البصرية (ليست جزءًا من اختبارات اللعبة)
import puppeteer from 'puppeteer';

const BASE = 'http://127.0.0.1:8901';
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--font-render-hinting=none'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1.5 });

// 1) الهبوط
await page.goto(BASE + '/index.html', { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise(r => setTimeout(r, 900));
await page.screenshot({ path: '/tmp/v2-landing.png' });

// 2) اللعبة: تأسيس ثم غرفة القيادة
await page.goto(BASE + '/index.html', { waitUntil: 'networkidle0' });
await page.click('#btn-new');
await new Promise(r => setTimeout(r, 400));
await page.type('#founder-name', 'يوسف');
await page.type('#company-name', 'نقطة');
await page.click('#btn-start');
await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 30000 }).catch(() => {});
await new Promise(r => setTimeout(r, 2600)); // شاشة الإقلاع
await page.screenshot({ path: '/tmp/v2-game.png' });

// 3) الفريق/السوق
const tab = await page.$('[data-tab="company"]');
if (tab) { await tab.click(); await new Promise(r => setTimeout(r, 700)); }
await page.screenshot({ path: '/tmp/v2-company.png' });

await browser.close();
console.log('shots done');
