import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
for (const [w, h, name] of [[1280, 800, 'a11y-desk'], [390, 844, 'a11y-m390']]) {
  const p = await b.newPage();
  await p.setViewport({ width: w, height: h });
  await p.goto('http://127.0.0.1:8123/start.html', { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise(r => setTimeout(r, 800));
  // keyboard reachability check: tab to first bg option and report focus visibility
  const info = await p.evaluate(() => {
    const btns = [...document.querySelectorAll('.bg-option')];
    const dlg = document.querySelector('#setup-modal');
    btns[0].focus();
    const cs = getComputedStyle(btns[0]);
    return { tag: btns[0].tagName, pressed: btns.map(x => x.getAttribute('aria-pressed')).join(','),
      role: dlg.getAttribute('role'), modal: dlg.getAttribute('aria-modal'),
      outline: cs.outlineStyle + ' ' + cs.outlineWidth, focused: document.activeElement === btns[0] };
  });
  console.log(name, JSON.stringify(info));
  await p.screenshot({ path: `/tmp/${name}.png`, fullPage: false });
  await p.close();
}
await b.close();
