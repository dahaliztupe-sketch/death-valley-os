// العرض التقديمي ومراجعة المستثمر: كل رقم على الشريحة من المحرك.
// الدرجة مجموع أوزان على خمسة أرقام موجودة أصلًا (إيراد، ملاءمة، فريق، مدرج، سمعة)،
// والعتبات افتراض تصميم مسجل في docs/DECISIONS.md.
import { computeValuation, computeRunway } from './state.js';
import { teamPower, rivalPower } from './power.js';
import { capTableOf, roundsOf, offerFor } from './funding.js';

export const REVIEW_WEIGHTS = { mrr: 30, pmf: 25, team: 20, runway: 15, reputation: 10 };
export const REVIEW_BANDS = { ready: 70, close: 40 };
// سقوف التطبيع: عندها يُعتبر البند كامل الدرجة. افتراض تصميم.
export const REVIEW_CAPS = { mrr: 10000, team: 120, runway: 12, reputation: 50 };

const clamp01 = (n) => Math.max(0, Math.min(1, Number(n) || 0));

// حساب المدرج يلمس flags في المحرك؛ حالة ناقصة لا يجب أن تُسقط شاشة العرض.
function safeRunway(state) {
  try { return computeRunway(state); } catch (e) { return undefined; }
}

export function reviewParts(state) {
  const runway = safeRunway(state);
  return [
    { key: 'mrr', label: 'الإيراد المتكرر', value: state.mrr || 0, unit: 'money', got: clamp01((state.mrr || 0) / REVIEW_CAPS.mrr) * REVIEW_WEIGHTS.mrr, max: REVIEW_WEIGHTS.mrr },
    { key: 'pmf', label: 'ملاءمة السوق', value: Math.round(state.pmf || 0), unit: 'pct', got: clamp01((state.pmf || 0) / 100) * REVIEW_WEIGHTS.pmf, max: REVIEW_WEIGHTS.pmf },
    { key: 'team', label: 'قوة الفريق', value: Math.round(teamPower(state)), unit: 'num', got: clamp01(teamPower(state) / REVIEW_CAPS.team) * REVIEW_WEIGHTS.team, max: REVIEW_WEIGHTS.team },
    { key: 'runway', label: 'المدرج', value: runway === undefined ? '—' : runway, unit: 'months', got: (runway === Infinity ? 1 : (typeof runway === 'number' ? clamp01(runway / REVIEW_CAPS.runway) : 0)) * REVIEW_WEIGHTS.runway, max: REVIEW_WEIGHTS.runway },
    { key: 'reputation', label: 'السمعة', value: Math.round(state.reputation || 0), unit: 'num', got: clamp01((state.reputation || 0) / REVIEW_CAPS.reputation) * REVIEW_WEIGHTS.reputation, max: REVIEW_WEIGHTS.reputation },
  ];
}

export function pitchReview(state) {
  const parts = reviewParts(state);
  const score = Math.round(parts.reduce((s, p) => s + p.got, 0));
  const verdict = score >= REVIEW_BANDS.ready ? 'ready' : score >= REVIEW_BANDS.close ? 'close' : 'early';
  const verdictText = verdict === 'ready' ? 'جاهز للعرض' : verdict === 'close' ? 'قريب، ينقصه رقم' : 'مبكر على العرض';
  // أضعف بندين: هما ما يقوله المستثمر أولًا
  const weak = parts.slice().sort((a, b) => (a.got / a.max) - (b.got / b.max)).slice(0, 2);
  return { score, verdict, verdictText, parts, weak };
}

// ست شرائح. كل صف {label, value, kind}: الواجهة هي التي تُنسّق المال، فالمحرك
// يعطي أرقامًا لا نصوصًا منسّقة.
export function deckFor(state) {
  const offer = offerFor(state);
  const rounds = roundsOf(state);
  const cap = capTableOf(state);
  const rivals = Array.isArray(state.rivals) ? state.rivals : [];
  const strongest = rivals.slice().sort((a, b) => rivalPower(b) - rivalPower(a))[0];
  const review = pitchReview(state);
  const features = Array.isArray(state.features) ? state.features.length : 0;
  const employees = Array.isArray(state.employees) ? state.employees.length : 0;
  const runway = safeRunway(state);
  const company = (state.founder && state.founder.company) || 'شركتك';

  return [
    {
      title: 'الشركة',
      rows: [
        { label: 'الاسم والشهر', value: `${company} — الشهر ${state.month}`, kind: 'text' },
        { label: 'التقييم الآن', value: computeValuation(state), kind: 'money' },
        { label: 'الملكية', value: rounds.length ? `حصتك ${cap[0].pct}% بعد ${rounds.length} جولة` : 'كل الشركة لك، بلا جولات', kind: 'text' },
      ],
    },
    {
      title: 'المنتج',
      rows: [
        { label: 'ميزات منجزة', value: String(features), kind: 'text' },
        { label: 'ملاءمة السوق', value: `${Math.round(state.pmf || 0)}%`, kind: 'text' },
        { label: 'دين تقني', value: String(Math.round(state.techDebt || 0)), kind: 'text' },
      ],
    },
    {
      title: 'الأرقام',
      rows: [
        { label: 'إيراد متكرر شهري', value: state.mrr || 0, kind: 'money' },
        { label: 'سيولة', value: Math.round(state.cash || 0), kind: 'money' },
        { label: 'المدرج', value: runway === Infinity ? 'مكتفية ذاتيًا' : (typeof runway === 'number' ? `${runway.toFixed(1)} شهر` : '—'), kind: 'text' },
      ],
    },
    {
      title: 'الفريق',
      rows: [
        { label: 'عدد الفريق', value: String(employees), kind: 'text' },
        { label: 'قوة التوزيع', value: String(Math.round(teamPower(state))), kind: 'text' },
        { label: 'المؤسس', value: `صحة ${Math.round(state.health || 0)} · ذهن ${Math.round(state.mental || 0)}`, kind: 'text' },
      ],
    },
    {
      title: 'السوق',
      rows: [
        { label: 'أقوى منافس', value: strongest ? strongest.name : 'لا منافس مسجَّل', kind: 'text' },
        { label: 'قوته', value: strongest ? String(Math.round(rivalPower(strongest))) : '—', kind: 'text' },
        { label: 'سمعتك', value: String(Math.round(state.reputation || 0)), kind: 'text' },
      ],
    },
    {
      title: 'الطلب',
      rows: [
        { label: 'أطلب', value: offer ? offer.raise : 0, kind: 'money' },
        { label: 'مقابل حصة', value: offer ? `${offer.pct}%` : '—', kind: 'text' },
        { label: 'مراجعة المستثمر', value: `${review.score} من 100 — ${review.verdictText}`, kind: 'text' },
      ],
    },
  ];
}
