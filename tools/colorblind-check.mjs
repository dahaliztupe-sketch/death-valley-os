// Colour-blindness check: (1) every effect chip carries a non-colour cue (arrow glyph) and each option has a text label;
// (2) screenshots under Chrome's built-in vision-deficiency emulation (for human review, written to /downloads).
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url'; import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(root + '/'); const puppeteer = require('puppeteer-core');
const { playRun } = await import(root + '/js/engine/headless.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const save = JSON.stringify(playRun({ seedCode: 'L00003K', policy: 'prudent', maxMonths: 8 }).state);
const srv = spawn('python3', ['-m', 'http.server', '8783'], { cwd: root, stdio: 'ignore' }); await sleep(900);
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await p.goto('http://localhost:8783/index.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(s => { localStorage.setItem('dvos_save_v1', s); localStorage.setItem('dvos_onboarded', '1'); }, save);
await p.goto('http://localhost:8783/game.html', { waitUntil: 'networkidle2' }); await sleep(3500);
const chips = await p.evaluate(() => [...document.querySelectorAll('.big-btn')].flatMap(bt => [...bt.querySelectorAll('.opt-col > *:not(.opt-lbl) *, .opt-col > *:not(.opt-lbl)')].filter(n => n.children.length === 0).map(n => n.textContent.trim())).filter(Boolean));
const noGlyph = chips.filter(t => !/[↑↓؟?±~]/.test(t));
console.log('effect chips:', chips.length, '| without arrow/uncertainty glyph:', noGlyph.length, noGlyph.slice(0, 5).join(' / '));
const client = await p.createCDPSession();
for (const t of ['deuteranopia', 'protanopia', 'tritanopia', 'achromatopsia']) { await client.send('Emulation.setEmulatedVisionDeficiency', { type: t }); await sleep(300); await p.screenshot({ path: `/downloads/cb-${t}.png` }); }
await b.close(); srv.kill(); process.exit(noGlyph.length === 0 && chips.length > 0 ? 0 : 1);
