// لقطة الأهداف: ثلاثة مسارات نصر من 100، محسوبة من أرقام المحرّك وحده بلا DOM.
// اللقطة تُحفظ في ملف الحفظ عند كل حسم، فيقدر اللاعب يقارن نفسه بالشهر الماضي.
import { computeValuation, computeRunway } from './state.js';

const num = (v) => (Number.isFinite(v) ? v : 0);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pct = (v) => Math.round(clamp(num(v), 0, 100));

// المخرج: التقييم مقابل 8 ملايين. الأثر: الملاءمة والسمعة والميزات. الاستقلال: المدرج والإيراد.
export function goalScores(state) {
  // مسار المخرج يقيس القمة لا الحاضر: تقييم وصل 4M ثم نزل لا يمحو ما وصل إليه اللاعب.
  const val = Math.max(num(computeValuation(state)), num(state && state.highestValuation));
  const exit = pct((val / 8000000) * 100);
  const features = (state.features || []).length;
  const impact = pct(num(state.pmf) * 0.5 + num(state.reputation) * 0.3 + Math.min(100, features * 10) * 0.2);
  const rw = computeRunway(state);
  const runwayPart = rw === Infinity ? 1 : clamp(num(rw) / 24, 0, 1);
  const mrrPart = clamp(num(state.mrr) / 50000, 0, 1);
  const independence = pct(runwayPart * 70 + mrrPart * 30);
  return { exit, impact, independence };
}

// لقطة واحدة لكل شهر: إعادة النداء في نفس الشهر لا تغيّر شيئًا ولا تمسح اللقطة السابقة.
export function snapshotGoals(state) {
  if (!state || typeof state !== 'object') return null;
  const month = Number(state.month) || 0;
  if (state.goals && state.goals.month === month) return state.goals;
  state.goalsPrev = state.goals || null;
  state.goals = Object.assign({ month }, goalScores(state));
  return state.goals;
}

// الفرق بين اللقطة الحالية والسابقة، أو null إن لم تكن هناك سابقة.
export function goalsDelta(state) {
  const now = state && state.goals;
  const prev = state && state.goalsPrev;
  if (!now || !prev) return null;
  return {
    exit: num(now.exit) - num(prev.exit),
    impact: num(now.impact) - num(prev.impact),
    independence: num(now.independence) - num(prev.independence),
  };
}

// المسارات الثلاثة كما تُعرض عند النهاية: اسم وهينت ودرجة 0-100 وأقرب مسار.
// لا رقم جديد: كل درجة من goalScores، وهذه الدالة تنسّق فقط.
export const PATHS = [
  { id: 'exit', name: 'المخرج', hint: 'التقييم مقابل 8 ملايين' },
  { id: 'impact', name: 'الأثر', hint: 'الملاءمة والسمعة والميزات' },
  { id: 'independence', name: 'الاستقلال', hint: 'المدرج والإيراد' },
];

export function pathSummary(state) {
  const s = goalScores(state || {});
  const rows = PATHS.map((p) => {
    const score = pct(s[p.id]);
    return { id: p.id, name: p.name, hint: p.hint, score, reached: score >= 100 };
  });
  const top = rows.slice().sort((a, b) => b.score - a.score)[0] || null;
  return { rows, closest: top && top.score > 0 ? top.id : null, anyReached: rows.some((r) => r.reached) };
}
