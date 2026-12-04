// قياس عالم الشخصيات (بند ML 3): معدل الاستقالة لكل موظف-شهر مقابل JOLTS، وتجريد (ablation) للعلاقات والذاكرة.
// التجريد قياس فقط: خطّاف tick يمسح state.relations وemp.memory قبل كل حسم شهري، دون أي تعديل على المحرك.
import { playRun } from '../js/engine/headless.js';
import { BACKGROUNDS } from '../js/data/backgrounds.js';
export function seedFor(i) { return 'N' + String(100000 + i).slice(1) + 'Q'; }

export function measure(policy, N = 400, ablate = false) {
  let empMonths = 0, quits = 0, survived60 = 0, runsWithTeam = 0;
  const endings = {};
  for (let i = 0; i < N; i++) {
    let prev = null;
    const tick = (state) => {
      if (prev) for (const id of prev) if (!state.employees.some(e => e.id === id)) quits++;
      if (ablate) { state.relations = {}; for (const e of state.employees) e.memory = []; }
      prev = new Set(state.employees.map(e => e.id));
      empMonths += state.employees.length;
    };
    const r = playRun({ seedCode: seedFor(i), backgroundId: BACKGROUNDS[i % BACKGROUNDS.length].id, policy, tick });
    // شهر النهاية لا يُحسب: نهاية التمرد تخلي الشركة دفعة واحدة وليست استقالة فردية
    const t = r.ending || 'timeout'; endings[t] = (endings[t] || 0) + 1;
    if (r.months > 60) survived60++;
  }
  return { policy, ablate, n: N, empMonths, quits, quitPctPerEmpMonth: +(100 * quits / Math.max(1, empMonths)).toFixed(2), survival60: +(100 * survived60 / N).toFixed(1), walkout: +(100 * (endings.walkout || 0) / N).toFixed(1) };
}
if (process.argv[1] && process.argv[1].endsWith('npc-measure.mjs')) {
  const N = +process.argv[2] || 400;
  for (const p of ['random', 'prudent', 'reckless']) for (const a of [false, true]) console.log(JSON.stringify(measure(p, N, a)));
}
