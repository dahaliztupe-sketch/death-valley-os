// Touch reachability: for long crisis cards at small phone sizes, every choice button must be tappable (not covered), >= 44px tall, and a real touch tap must resolve the crisis.
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url'; import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(root + '/'); const puppeteer = require('puppeteer-core');
const { playRun } = await import(root + '/js/engine/headless.js');
const { CHAOS_EVENTS } = await import(root + '/js/data/events.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const withChoices = CHAOS_EVENTS.filter(e => Array.isArray(e.choices) && e.choices.length >= 3 && !e.dark);
const len = e => e.choices.reduce((a, c) => a + c.label.length, 0) + e.narrative.length / 3;
const picks = [...withChoices].sort((a, b) => len(b) - len(a)).slice(0, 3);
const camp = CHAOS_EVENTS.find(e => e.id === 'camp-amin-1'); if (camp) picks.push(camp);
let r; for (let i = 0; i < 60; i++) { r = playRun({ seedCode: 'L' + String(i).padStart(5, '0') + 'K', policy: 'prudent', maxMonths: 26 }); if (!r.state.gameOver && r.state.month >= 26) break; }
const srv = spawn('python3', ['-m', 'http.server', '8780'], { cwd: root, stdio: 'ignore' }); await sleep(900);
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
let ok = true; const fail = m => { ok = false; console.log('FAIL', m); };
for (const [w, h] of [[320, 640], [390, 844]]) for (const ev of picks) {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const st = JSON.parse(JSON.stringify(r.state));
  st.pendingCrisis = { id: ev.id, headline: ev.headline, narrative: ev.narrative, choices: ev.choices.map(c => ({ label: c.label, tags: c.tags })), pending: true, dark: false };
  await p.goto('http://localhost:8780/index.html', { waitUntil: 'domcontentloaded' });
  await p.evaluate(s => localStorage.setItem('dvos_save_v1', s), JSON.stringify(st));
  await p.goto('http://localhost:8780/game.html', { waitUntil: 'networkidle2' }); await sleep(4500);
  await p.evaluate(() => { const x = document.querySelector('#onboard-close'); if (x) x.click(); }); await sleep(800);
  const info = await p.evaluate(async () => {
    const btns = [...document.querySelectorAll('.choice-row button, .choices button, .card .choice')];
    const out = [];
    for (const bt of btns) {
      bt.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 120));
      const rc = bt.getBoundingClientRect(); const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
      const hit = document.elementFromPoint(cx, cy);
      out.push({ t: bt.textContent.trim().slice(0, 18), h: Math.round(rc.height), hit: !!hit && bt.contains(hit), inView: rc.top >= 0 && rc.bottom <= innerHeight });
    }
    return out;
  });
  const tag = `${w}x${h} ${ev.id}`;
  if (info.length < 3) fail(tag + ' found only ' + info.length + ' choice buttons');
  for (const i of info) { if (!i.hit) fail(`${tag} button covered: ${i.t}`); if (i.h < 44) fail(`${tag} button too short ${i.h}px: ${i.t}`); if (!i.inView) fail(`${tag} button not fully in view after scroll: ${i.t}`); }
  // real touch tap on the last (hardest to reach) option
  const last = await p.evaluate(() => { const btns = [...document.querySelectorAll('.choice-row button, .choices button, .card .choice')]; const bt = btns[btns.length - 1]; bt.scrollIntoView({ block: 'center' }); const rc = bt.getBoundingClientRect(); return { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }; });
  await sleep(200); await p.touchscreen.tap(last.x, last.y); await sleep(1200);
  const still = await p.evaluate(h => document.body.innerText.includes(h), ev.headline.slice(0, 20));
  const resolved = await p.evaluate(() => !document.querySelector('.choice-row button, .choices button'));
  if (errs.length) fail(tag + ' page errors: ' + errs[0]);
  console.log(tag.padEnd(34), info.map(i => i.h).join('/'), still ? 'headline-still-shown' : 'tap-moved-on', resolved ? '' : '(more choices on screen)');
  if (still && !resolved) fail(tag + ' tap did not resolve the crisis');
  await p.close();
}
await b.close(); srv.kill();
console.log(ok ? 'touch-check OK' : 'touch-check FAILED'); process.exit(ok ? 0 : 1);
