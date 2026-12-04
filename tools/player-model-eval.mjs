// تقييم نمذجة أسلوب اللاعب (بند ML 2) على لاعبين محاكين فقط — لا بيانات لاعبين حقيقيين.
// لاعب محاكى له نبرة مفضلة؛ يختار قراراته بنبرته باحتمال 1-ε، وعشوائيًا باحتمال ε. نسأل: متى يعرف
// styleProfile نبرته الحقيقية؟ وكم مرة يخطئ مبكرًا فيدفع الموجّه ضد النبرة الخطأ؟
import { playRun } from '../js/engine/headless.js';
import { SUGGESTIONS } from '../js/data/decisions.js';
import { classify } from '../js/engine/parser.js';
import { INTENT_TONES, CRISIS_CHOICE_TONES } from '../js/data/reactions.js';
import { BACKGROUNDS } from '../js/data/backgrounds.js';
import { styleProfile, styleConfidence } from '../js/engine/style.js';

export const TONES = ['honor', 'cheap', 'bold', 'cautious', 'harsh'];
const byTone = Object.fromEntries(TONES.map(t => [t, SUGGESTIONS.filter(s => INTENT_TONES[classify(s).intent] === t)]));

export function seedFor(i) { return 'P' + String(100000 + i).slice(1) + 'Z'; }

export function simulatePlayer(i, tone, eps, months = 24) {
  const snaps = [];
  const policy = (state, rng) => {
    snaps.push({ m: state.month, tones: { ...((state.stats && state.stats.tones) || {}) } });
    const pool = byTone[tone];
    return (rng.next() < eps || !pool.length) ? rng.pick(SUGGESTIONS) : rng.pick(pool);
  };
  let h = i * 2654435761 % 4294967296 || 1;
  const rnd = () => { h = (h * 1664525 + 1013904223) % 4294967296; return h / 4294967296; };
  const crisisPick = (id, n) => {
    const tones = CRISIS_CHOICE_TONES[id] || [];
    const idx = tones.indexOf(tone);
    // الأزمة المحسومة تُلتقط بنبرتها إن وُجدت؛ وإلا عشوائي
    return idx >= 0 && idx < n && rnd() >= eps ? idx : null;
  };
  const r = playRun({ seedCode: seedFor(i), backgroundId: BACKGROUNDS[i % BACKGROUNDS.length].id, policy, crisisPick, maxMonths: months });
  snaps.push({ m: r.state.month, tones: { ...r.state.stats.tones } });
  return snaps;
}

export function evaluate({ N = 300, eps = 0.3, checkpoints = [4, 6, 9, 12, 18], minConf = 0.6 } = {}) {
  const out = {};
  for (const k of checkpoints) out[k] = { n: 0, shown: 0, right: 0, shownRight: 0, confShown: 0, confRight: 0 };
  for (let i = 0; i < N; i++) {
    const tone = TONES[i % TONES.length];
    const snaps = simulatePlayer(i, tone, eps, Math.max(...checkpoints) + 1);
    for (const k of checkpoints) {
      const s = snaps.find(x => x.m >= k) || snaps[snaps.length - 1];
      const state = { stats: { tones: s.tones } };
      const o = out[k]; o.n++;
      const p = styleProfile(state);
      if (p) { o.shown++; if (p.dom === tone) { o.right++; } }
      const c = styleConfidence(state);
      if (c && c.confidence >= minConf) { o.confShown++; if (c.dom === tone) o.confRight++; }
    }
  }
  const pct = (a, b) => b ? +(100 * a / b).toFixed(1) : null;
  return Object.fromEntries(Object.entries(out).map(([k, o]) => [k, {
    n: o.n, plainShown: pct(o.shown, o.n), plainAcc: pct(o.right, o.shown),
    confShown: pct(o.confShown, o.n), confAcc: pct(o.confRight, o.confShown),
  }]));
}

if (process.argv[1] && process.argv[1].endsWith('player-model-eval.mjs')) {
  const N = +process.argv[2] || 300;
  for (const eps of [0.2, 0.4, 0.6]) {
    console.log('ε=' + eps);
    console.table(evaluate({ N, eps }));
  }
}
