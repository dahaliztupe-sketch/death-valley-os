// مدير الإيقاع: نموذج انحدار لوجستي صغير (content/risk-model.json) يقدّر خطر الموت خلال 6 أشهر.
// مُدرَّب محليًا على لعب روبوتات محاكى (tools/train-risk.mjs). ليس مدرَّبًا على بيانات حقيقية، ولا يستدعي أي خدمة.
// حتمي: نفس الحالة تعطي نفس الخطر، فلا يكسر البذور المشتركة ولا إعادة اللعب.
import { setDirector } from '../data/events.js';
import { features } from './headless.js';

const HARD = new Set(['server-outage', 'funding-winter', 'poach-attempt', 'karma', 'final-storm', 'own-data-breach', 'key-client-threat', 'internet-shutdown', 'currency-crash', 'new-taxes']);
const RELIEF = new Set(['viral-luck', 'star-engineer', 'buyout-offer']);
let model = null;

export function predictRisk(state, m = model) {
  if (!m) return null;
  const x = features(state);
  const z = x.reduce((s, v, i) => s + v * m.weights[i], 0);
  return 1 / (1 + Math.exp(-z));
}

export function directorWeight(state, ev, m = model) {
  const r = predictRisk(state, m);
  if (r == null) return 1;
  if (HARD.has(ev.id)) return r < 0.1 ? 1.5 : r > 0.4 ? 0.4 : 1;
  if (RELIEF.has(ev.id)) return r > 0.4 ? 1.8 : r < 0.1 ? 0.6 : 1;
  return 1;
}

export function installModel(m) { model = m; setDirector((s, e) => directorWeight(s, e, model)); }

export async function loadRiskModel(url = 'content/risk-model.json') {
  try { const r = await fetch(url); if (r.ok) installModel(await r.json()); } catch { /* بدون نموذج تعمل اللعبة بالأوزان الأصلية */ }
}
export const getModel = () => model;
