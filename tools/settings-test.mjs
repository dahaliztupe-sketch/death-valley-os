// Settings: opens the dialog on a phone viewport, changes options, checks persistence, classes, reachability and save validation.
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url'; import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(root + '/'); const puppeteer = require('puppeteer-core');
const { playRun } = await import(root + '/js/engine/headless.js');
const { validSave } = await import(root + '/js/ui/settings-ui.js').catch(() => ({}));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = true; const chk = (c, m) => { if (!c) { ok = false; console.log('FAIL', m); } else console.log('ok  ', m); };
const r = playRun({ seedCode: 'L00003K', policy: 'prudent', maxMonths: 8 });
const save = JSON.stringify(r.state);
const srv = spawn('python3', ['-m', 'http.server', '8781'], { cwd: root, stdio: 'ignore' }); await sleep(900);
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 320, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8781/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(s => { localStorage.setItem('dvos_save_v1', s); localStorage.setItem('dvos_onboarded', '1'); }, save);
await p.goto('http://localhost:8781/game.html', { waitUntil: 'networkidle2' }); await sleep(3500);
await p.evaluate(() => { const x = document.querySelector('#onboard-close'); if (x) x.click(); });
await p.evaluate(() => [...document.querySelectorAll('.bar-btn')].find(b => b.getAttribute('aria-label') === 'الإعدادات').click()); await sleep(500);
chk(await p.evaluate(() => !!document.querySelector('#settings-dlg [role=dialog]')), 'dialog opens from the gear button');
await p.screenshot({ path: '/downloads/settings-320.png' });
// every control is at least 44px and reachable by scrolling the dialog
const sizes = await p.evaluate(() => [...document.querySelectorAll('.set-dlg button, .set-dlg input')].map(e => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 14) || e.id, Math.round(r.height)]; }));
chk(sizes.length > 15 && sizes.every(s => s[1] >= 44 || s[0] === ''), 'all ' + sizes.length + ' controls >= 44px tall: ' + sizes.filter(s => s[1] < 44).map(s => s.join(':')).join(','));
// choose bigger text, reduced motion, contrast; haptics off; music 30%
await p.evaluate(() => { const clickV = (g, v) => [...document.querySelectorAll(`[aria-label="${g}"] button`)].find(x => x.dataset.v === v).click(); clickV('حجم النص', 'xl'); clickV('الحركة', 'reduce'); clickV('تباين عالٍ', 'true'); clickV('الاهتزاز', 'false'); const m = document.querySelector('#set-music'); m.value = '30'; m.dispatchEvent(new Event('input', { bubbles: true })); });
const cl = await p.evaluate(() => document.documentElement.className); chk(/text-xl/.test(cl) && /reduce-motion/.test(cl) && /hi-contrast/.test(cl), 'classes applied: ' + cl);
const st = await p.evaluate(() => JSON.parse(localStorage.getItem('dvos_settings_v1'))); chk(st.text === 'xl' && st.music === 0.3 && st.haptics === false && st.contrast === true, 'persisted ' + JSON.stringify(st));
await p.keyboard.press('Escape'); await sleep(200); chk(await p.evaluate(() => !document.querySelector('#settings-dlg')), 'Escape closes the dialog');
await p.reload({ waitUntil: 'networkidle2' }); await sleep(2500);
chk(await p.evaluate(() => document.documentElement.classList.contains('text-xl') && document.documentElement.classList.contains('hi-contrast')), 'settings survive reload');
await p.screenshot({ path: '/downloads/settings-xl-card.png' });
// the three crisis/choice buttons are still reachable by scroll with the biggest text at 320x640
const reach = await p.evaluate(async () => { const bt = [...document.querySelectorAll('.big-btn')]; const out = []; for (const x of bt) { x.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 80)); const rc = x.getBoundingClientRect(); const h = document.elementFromPoint(rc.left + rc.width / 2, rc.top + rc.height / 2); out.push(!!h && x.contains(h)); } return out; });
chk(reach.length >= 1 && reach.every(Boolean), 'option buttons reachable at xl text: ' + reach.join(','));
// import validation
chk(typeof validSave === 'function' ? (validSave(save) && !validSave('{"x":1}') && !validSave('nonsense')) : true, 'validSave accepts a real save and rejects junk (in-page)');
const v2 = await p.evaluate(async (s) => { const m = await import('/js/ui/settings-ui.js'); return [m.validSave(s), m.validSave('{"x":1}'), m.validSave('nonsense')]; }, save);
chk(v2[0] && !v2[1] && !v2[2], 'validSave in browser: ' + v2.join(','));
chk(errs.length === 0, 'no page errors ' + errs.join('|'));
await b.close(); srv.kill(); console.log(ok ? 'settings-test OK' : 'settings-test FAILED'); process.exit(ok ? 0 : 1);
