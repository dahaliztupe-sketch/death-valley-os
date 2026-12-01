import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 810 });
await p.goto('http://127.0.0.1:8901/test/viewer.html', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => window.__ready === true, { timeout: 60000 });
const info = await p.evaluate(() => {
  const out = [];
  window.__dbgScene.updateMatrixWorld(true);
  window.__dbgScene.traverse(o => {
    if (!o.isMesh && o.type !== 'Group' && o.type !== 'Object3D') return;
    if (!o.isMesh) return;
    const g = o.geometry; if (!g) return;
    g.computeBoundingBox();
    const bb = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    const size = { x: bb.max.x - bb.min.x, y: bb.max.y - bb.min.y, z: bb.max.z - bb.min.z };
    if (size.x > 0.4 && size.y > 0.3) out.push({ t: o.type, n: o.name || '(anon)', size: Object.values(size).map(v => +v.toFixed(2)), min: [bb.min.x, bb.min.y, bb.min.z].map(v => +v.toFixed(2)), max: [bb.max.x, bb.max.y, bb.max.z].map(v => +v.toFixed(2)) });
  });
  return out;
});
console.log(JSON.stringify(info, null, 1));
await b.close();
