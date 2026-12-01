// يولّد هوية التطبيق: أيقونات، أيقونة قابلة للقص (maskable)، صورة المشاركة، رسم المتجر، وشاشة البداية.
// الاستخدام: node tools/build-icons.mjs   (يحتاج puppeteer كاعتماد تطوير)
import puppeteer from 'puppeteer';
import { writeFileSync, mkdirSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets/brand');
mkdirSync(out, { recursive: true });

const NEON = '#3dffa0', AMBER = '#ffb347', BG = '#04080a';

// رمز الوادي: حرف V عريض، شمس حارقة داخله، وخطوط مسح CRT
function mark({ scale = 1, bg = true, round = true } = {}) {
  const s = scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="g" cx="50%" cy="78%" r="70%"><stop offset="0" stop-color="#0d3a28"/><stop offset="1" stop-color="${BG}"/></radialGradient>
    <radialGradient id="sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe2a8"/><stop offset="1" stop-color="${AMBER}"/></radialGradient>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  ${bg ? `<rect width="512" height="512" rx="${round ? 112 : 0}" fill="url(#g)"/>` : ''}
  <g transform="translate(256 256) scale(${s}) translate(-256 -256)">
    <circle cx="256" cy="168" r="44" fill="url(#sun)" filter="url(#glow)"/>
    <polyline points="104,128 256,384 408,128" fill="none" stroke="${NEON}" stroke-width="52" stroke-linejoin="miter" stroke-linecap="butt" filter="url(#glow)"/>
    <g stroke="${NEON}" stroke-opacity=".35" stroke-width="5"><line x1="150" y1="428" x2="362" y2="428"/><line x1="188" y1="448" x2="324" y2="448"/><line x1="222" y1="468" x2="290" y2="468"/></g>
  </g>
</svg>`;
}

writeFileSync(path.join(out, 'icon.svg'), mark());
writeFileSync(path.join(out, 'icon-maskable.svg'), mark({ scale: 0.74, round: false }));

const fonts = `<link rel="stylesheet" href="file://${root}/css/fonts.css">`;
const page = (w, h, body, extraCss = '') => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${fonts}<style>
html,body{margin:0;width:${w}px;height:${h}px;background:${BG};overflow:hidden;font-family:'Noto Kufi Arabic','IBM Plex Sans Arabic',sans-serif;color:#d8fff0}
.scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 2px,transparent 2px 4px);pointer-events:none}
.glow{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 85%,rgba(61,255,160,.22),transparent 60%)}
.mono{font-family:'Share Tech Mono',monospace;color:${NEON};letter-spacing:.12em}
${extraCss}</style></head><body><div class="glow"></div>${body}<div class="scan"></div></body></html>`;

const logoSmall = (px) => mark({ bg: false }).replace('width="512" height="512"', `width="${px}" height="${px}"`);

const jobs = [
  ['icon-512.png', 512, 512, mark(), true],
  ['icon-192.png', 192, 192, mark(), true],
  ['maskable-512.png', 512, 512, mark({ scale: 0.74, round: false }), false],
  ['apple-touch-180.png', 180, 180, mark({ round: false }), false],
  ['favicon-32.png', 32, 32, mark(), true],
].map(([f, w, h, svg, transparent]) => ({ f, w, h, html: `<!doctype html><body style="margin:0;background:transparent"><div style="width:${w}px;height:${h}px">${svg.replace('width="512" height="512"', `width="${w}" height="${h}"`)}</div></body>`, transparent }));

jobs.push({
  f: 'og-image.png', w: 1200, h: 630, transparent: false,
  html: page(1200, 630, `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:56px;padding:0 70px">
    <div style="flex:1;text-align:right"><div class="mono" style="font-size:26px;margin-bottom:10px">DEATH VALLEY OS</div>
    <div style="font-size:112px;font-weight:900;line-height:1.1;color:#eafff6;text-shadow:0 0 28px rgba(61,255,160,.45)">وادي الموت</div>
    <div style="font-size:34px;line-height:1.7;color:#9fd8c0;margin-top:14px">٩٠٪ من الشركات الناشئة تفشل.<br>أنت التالي، أو الاستثناء.</div></div>
    <div>${logoSmall(330)}</div></div>`),
});
jobs.push({
  f: 'feature-graphic-1024x500.png', w: 1024, h: 500, transparent: false,
  html: page(1024, 500, `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:40px;padding:0 60px">
    <div style="flex:1;text-align:right"><div class="mono" style="font-size:22px">DEATH VALLEY OS</div>
    <div style="font-size:92px;font-weight:900;line-height:1.15;color:#eafff6;text-shadow:0 0 24px rgba(61,255,160,.45)">وادي الموت</div>
    <div style="font-size:30px;color:#9fd8c0;margin-top:8px">محاكاة ريادة أعمال بلا رحمة</div></div>
    <div>${logoSmall(280)}</div></div>`),
});
jobs.push({
  f: 'splash-1080x1920.png', w: 1080, h: 1920, transparent: false,
  html: page(1080, 1920, `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px">
    ${logoSmall(420)}
    <div style="font-size:120px;font-weight:900;color:#eafff6;text-shadow:0 0 30px rgba(61,255,160,.5)">وادي الموت</div>
    <div class="mono" style="font-size:30px">DEATH VALLEY OS</div></div>
    <div class="mono" style="position:absolute;bottom:90px;width:100%;text-align:center;font-size:24px;opacity:.6">SURVIVE 24 MONTHS</div>`),
});

const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
for (const j of jobs) {
  const tmp = path.join(root, `.brand-tmp-${j.f}.html`);
  writeFileSync(tmp, j.html);
  const p = await b.newPage();
  await p.setViewport({ width: j.w, height: j.h, deviceScaleFactor: 1 });
  await p.goto('file://' + tmp, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 300));
  await p.screenshot({ path: path.join(out, j.f), omitBackground: j.transparent });
  await p.close();
  unlinkSync(tmp);
  console.log('wrote', j.f);
}
await b.close();
