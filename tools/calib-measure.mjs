// قياس ضغوط أسباب الموت — منطق مشترك بين أداة المعايرة (tools/calibrate-causes.mjs)
// واختبار الحماية من الانحراف (test/calibration.test.js).
// الفكرة: اللعبة تسجل نهاية واحدة لكن الواقع متعدد الأسباب، لذا نقيس الضغوط في الأشهر الستة الأخيرة.
import { playRun, POLICIES } from '../js/engine/headless.js';
import { BACKGROUNDS } from '../js/data/backgrounds.js';

export const FAILED = new Set(['bankruptcy', 'burnout', 'clinic', 'walkout']);
export const PRESSURE_KEYS = ['capital', 'pmf', 'unitEconomics', 'team', 'founder'];

// بذور ثابتة: نفس الأرقام في كل تشغيل، فلا يهتز الاختبار.
export function seedFor(i) { return 'C' + String(100000 + i).slice(1) + 'X'; }

// سمات المتجه: 1=runway(24=1), 3=mrr(6000=1), 4=pmf(100=1), 6=health, 7=mental, 8=loyalty, 11=team
export function pressureFlags(trace, ending) {
  const last = trace.slice(-6);
  const any = (fn) => last.some((t) => fn(t.f));
  return {
    capital: any((f) => f[1] < 0.125) || ending === 'bankruptcy',       // مدرج أقل من 3 أشهر
    pmf: any((f) => f[4] < 0.25),                                       // ملاءمة سوق تحت 25
    unitEconomics: any((f) => f[3] < 0.25 && f[11] > 0.125),            // إيراد ضعيف مع فريق
    team: any((f) => f[8] < 0.35) || ending === 'walkout',              // ولاء تحت 35
    founder: any((f) => f[6] < 0.3 || f[7] < 0.3),                      // صحة أو ذهن تحت 30
  };
}

export function measurePolicy(policy, N = 400, { hiring = 'auto' } = {}) {
  if (!POLICIES[policy]) throw new Error('سياسة غير معروفة: ' + policy);
  const counts = Object.fromEntries(PRESSURE_KEYS.map((k) => [k, 0]));
  const endings = {};
  let failed = 0, survived60 = 0;
  for (let i = 0; i < N; i++) {
    const r = playRun({ seedCode: seedFor(i), backgroundId: BACKGROUNDS[i % BACKGROUNDS.length].id, policy, hiring });
    const type = r.ending || 'timeout';
    endings[type] = (endings[type] || 0) + 1;
    if (r.months > 60) survived60++;
    if (!FAILED.has(type)) continue;
    failed++;
    const flags = pressureFlags(r.trace, type);
    for (const k of PRESSURE_KEYS) if (flags[k]) counts[k]++;
  }
  const pct = (n) => +(100 * n / Math.max(1, failed)).toFixed(1);
  return {
    policy, hiring, n: N, failed, endings,
    survival60: +(100 * survived60 / N).toFixed(1),
    pct: Object.fromEntries(PRESSURE_KEYS.map((k) => [k, pct(counts[k])])),
  };
}
