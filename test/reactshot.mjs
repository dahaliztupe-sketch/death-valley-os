import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 400)));
await p.goto('http://127.0.0.1:8901/index.html', { waitUntil: 'domcontentloaded' });
await p.click('#btn-new');
await new Promise(r => setTimeout(r, 300));
await p.type('#founder-name', 'يوسف');
await p.type('#company-name', 'نقطة');
await p.click('#btn-start');
await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 240000 });
await new Promise(r => setTimeout(r, 2000));
await p.type('.term-input', 'اعمل بلا نوم طوال الشهر');
await p.click('.term-send');
await new Promise(r => setTimeout(r, 7000));

// ازرع موظفًا وأزمة معلقة، وأعد المحاولة حتى يظهر سطر رد فعل الفريق (احتمال 60%)
let gotReaction = false;
for (let attempt = 0; attempt < 5 && !gotReaction; attempt++) {
  await p.evaluate((attempt) => {
    const s = JSON.parse(localStorage.getItem('dvos_save_v1'));
    s.rngState = (s.rngState || 1) + attempt * 7919; // غيّر البذرة لتغيير قرعة الـ 60% بين المحاولات
    if (!s.employees.length) {
      s.employees = [{
        id: 'emp-shot', name: 'كريم', role: 'مهندس', salary: 900, skill: 7, ego: 40,
        loyalty: 70, trait: 'drama', face: 'assets/portraits/m1.jpg', months: 3,
      }];
    }
    s.pendingCrisis = {
      id: 'server-outage',
      headline: 'انقطاع عالمي كبير في خدمات الحوسبة السحابية',
      narrative: 'مزودك السحابي سقط مع نصف الإنترنت. عملاؤك لا يميزون بين خطئك وخطأه؛ عندهم أنت من انقطع. أربع ساعات من الرسائل الغاضبة. ما ردك الرسمي؟',
      choices: [{ label: 'اعتذر وعوّض المتضررين' }, { label: 'بيان تقني يشرح أن الخطأ ليس خطأك' }],
    };
    localStorage.setItem('dvos_save_v1', JSON.stringify(s));
    location.reload();
  }, attempt);
  await p.waitForFunction(() => !document.querySelector('#boot-screen'), { timeout: 240000 });
  await new Promise(r => setTimeout(r, 2500));
  if (attempt === 0) await p.screenshot({ path: '/tmp/v13-crisis.png' });
  await p.evaluate(() => { document.querySelector('.crisis-btn').click(); });
  await new Promise(r => setTimeout(r, 6000));
  gotReaction = await p.evaluate(() => !!document.querySelector('.term-reaction'));
}
console.log('reaction visible:', gotReaction);
await p.screenshot({ path: '/tmp/v13-crisis-after.png' });
console.log('ok');
await b.close();
