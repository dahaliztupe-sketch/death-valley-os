// يدرّب نموذج «خطر الموت خلال 6 أشهر» (انحدار لوجستي) على لعب آلي محاكى، ويحفظه في content/risk-model.json.
// صراحة: التدريب على محاكاة اللعبة نفسها (روبوتات بثلاث سياسات)، لا على بيانات شركات حقيقية.
// الأرقام الواقعية (BLS, CB Insights) تُستخدم لمعايرة التوازن فقط، لا كمدخلات تدريب.
import { writeFileSync } from 'node:fs';
import { playRun, FEATURE_NAMES, isVictory } from '../js/engine/headless.js';
import { BACKGROUNDS } from '../js/data/backgrounds.js';

const RUNS = Number(process.argv[2] || 900);
const HORIZON = 6;
const policies = ['random', 'prudent', 'reckless'];
const data = [];
for (let i = 0; i < RUNS; i++) {
  const policy = policies[i % 3];
  const r = playRun({ seedCode: 'T' + String(100000 + i).slice(1) + 'Z', backgroundId: BACKGROUNDS[i % BACKGROUNDS.length].id, policy });
  const died = !isVictory(r.ending) && r.ending !== 'timeout';
  const endMonth = r.months;
  for (const t of r.trace) data.push({ run: i, x: t.f, y: died && endMonth - t.month <= HORIZON ? 1 : 0 });
}
const split = (d) => (d.run % 5 === 0 ? 'test' : 'train');
const train = data.filter(d => split(d) === 'train'), test = data.filter(d => split(d) === 'test');
const sig = z => 1 / (1 + Math.exp(-z));
const dim = FEATURE_NAMES.length;
let w = new Array(dim).fill(0);
// SGD بذرة ثابتة (LCG) لتكون النتيجة قابلة للتكرار
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pos = train.filter(d => d.y).length / train.length;
const posW = (1 - pos) / Math.max(pos, 1e-6);
for (let ep = 0; ep < 60; ep++) {
  const lr = 0.08 / (1 + ep * 0.15);
  for (let k = 0; k < train.length; k++) {
    const d = train[Math.floor(rnd() * train.length)];
    const p = sig(d.x.reduce((s, v, j) => s + v * w[j], 0));
    const g = (p - d.y) * (d.y ? Math.min(posW, 4) : 1);
    for (let j = 0; j < dim; j++) w[j] -= lr * (g * d.x[j] + 0.0005 * w[j]);
  }
}
function auc(set) {
  const sc = set.map(d => ({ s: d.x.reduce((a, v, j) => a + v * w[j], 0), y: d.y }));
  const P = sc.filter(a => a.y), N = sc.filter(a => !a.y);
  let wins = 0, n = 0;
  const step = Math.max(1, Math.floor(N.length / 400));
  for (const p of P) for (let i = 0; i < N.length; i += step) { n++; wins += p.s > N[i].s ? 1 : p.s === N[i].s ? 0.5 : 0; }
  return wins / n;
}
const base = test.filter(d => d.y).length / test.length;
const model = {
  version: 1, type: 'logistic-regression', horizonMonths: HORIZON, featureNames: FEATURE_NAMES, weights: w.map(x => +x.toFixed(4)),
  trainedOn: { source: 'simulated bot play (headless engine)', runs: RUNS, policies, samples: data.length, positiveShare: +pos.toFixed(3) },
  metrics: { aucTrain: +auc(train).toFixed(3), aucHoldout: +auc(test).toFixed(3), holdoutBaseRate: +base.toFixed(3) },
};
writeFileSync(new URL('../content/risk-model.json', import.meta.url), JSON.stringify(model, null, 1));
console.log(JSON.stringify(model.metrics), JSON.stringify(model.trainedOn));
console.log(FEATURE_NAMES.map((n, i) => `${n}:${w[i].toFixed(2)}`).join(' '));
