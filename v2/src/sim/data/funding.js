// V2 طور 3ب: جولة تمويل حقيقية. عرض بذرة بشروط وحصص تتغير في جدول الحصص، بقرار قبول أو تفاوض أو رفض.
// الأرقام افتراضات تصميمية (انظر docs/SOURCES.md). لا يضيف المحرك شيئًا خارج حدث القرار هذا.
import { computeValuation } from '../engine/state.js';

export function capTable(state) {
  const eq = state.equity && typeof state.equity === 'object' ? state.equity : null;
  const rounds = eq && Array.isArray(eq.rounds) ? eq.rounds : [];
  const investors = rounds.reduce((s, r) => s + (Number(r.pct) || 0), 0);
  return { founder: Math.max(0, 100 - investors), investors, rounds };
}

function roundTo(n, step) { return Math.round(n / step) * step; }

// مبلغ الجولة عند حصة pct%: pre = تقييم الشركة (حد أدنى 150 ألفًا)، والمستثمر يدفع pct% من ما بعد التمويل
export function offerFor(state, pct) {
  const pre = Math.max(150000, computeValuation(state));
  const cash = roundTo(pre * pct / (100 - pct), 1000);
  return { pre, pct, cash, post: pre + cash };
}

function takeRound(state, pct, label) {
  const o = offerFor(state, pct);
  state.equity = state.equity && typeof state.equity === 'object' ? state.equity : { rounds: [] };
  if (!Array.isArray(state.equity.rounds)) state.equity.rounds = [];
  state.equity.rounds.push({ name: label, pct, cash: o.cash, month: state.month, post: o.post });
  state.equity.checkMrr = state.mrr;
  state.equity.nextCheck = state.month + 6;
  state.flags.fundingCooldown = 0;
  return o;
}

const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

export const FUNDING_EVENTS = [
  {
    id: 'seed-offer', chain: true, weight: 6, minMonth: 8, bookTag: 'runway',
    when: (s) => (!s.equity || !s.equity.rounds || s.equity.rounds.length === 0)
      && s.pmf >= 40 && s.mrr >= 2000
      && (s.month - (s.flags.fundingCooldown || 0) >= 6),
    headline: 'مستثمر ملاك يطلب اجتماعًا ويعرض جولة بذرة',
    buildChoices: (s) => {
      const a = offerFor(s, 15), b = offerFor(s, 10);
      return {
        narrative: `قرأ أرقامك وقال بلا مجاملة: يؤمن بالمنتج لكنه يريد حصة. عرضه: ${money(a.cash)} مقابل 15% (تقييم قبل التمويل ${money(a.pre)}). المال يمدّ عمرك، لكن الحصة لا تعود، وسيصبح في كل قرار كبير صوتٌ ثانٍ. أول ما يجب أن تقرره: هل تحتاج المال أم تحتاج الوقت؟`,
        choices: [
          { label: `اقبل: ${money(a.cash)} مقابل 15%`,
            result: 'وقّعتما. السيولة دخلت الحساب في أسبوع، وجدول الحصص تغيّر: لم تعد تملك الشركة وحدك. قال لك عند الباب: «أنتظر نموًا لا أعذارًا».',
            apply: (st) => { const o = takeRound(st, 15, 'بذرة'); return { cash: o.cash, reputation: 2, mental: -2 }; } },
          { label: `فاوض على 10%: ${money(b.cash)} (قد ينسحب)`,
            result: 'لم يكن الجواب الذي توقعته، فالتفاوض فيه خطر حقيقي.',
            apply: (st, rng) => {
              if (rng.chance(0.5)) {
                const o = takeRound(st, 10, 'بذرة');
                st.flags.lastFundingNote = 'نجح التفاوض: 10% بدل 15%.';
                return { cash: o.cash, reputation: 3, mental: -1 };
              }
              st.flags.fundingCooldown = st.month;
              st.flags.lastFundingNote = 'فشل التفاوض: انسحب المستثمر.';
              return { reputation: -1, mental: -3 };
            } },
          { label: 'ارفض واستمر وحدك',
            result: 'شكرته. ربما كان القرار الأصح، وربما كان الكبرياء. لن تعرف قبل أن تنفد السيولة أو ينجح المنتج.',
            apply: (st) => { st.flags.fundingCooldown = st.month; return { mental: 2 }; } },
        ],
      };
    },
  },
];

// V2 طور 3ج: اجتماع المستثمر كل 6 أشهر بعد الجولة. يتوقع نموًا في الإيراد (افتراض تصميمي: +25% كل نصف سنة).
// حتمي بلا rng. يعيد { deltas, line } أو null. يُستدعى من endMonth.
export const INVESTOR_GROWTH = 0.25;
export function investorMeeting(state) {
  const eq = state.equity;
  if (!eq || !Array.isArray(eq.rounds) || !eq.rounds.length) return null;
  if (!Number.isFinite(eq.nextCheck) || state.month < eq.nextCheck) return null;
  const base = Math.max(1, Number(eq.checkMrr) || 1);
  const growth = state.mrr / base - 1;
  eq.checkMrr = state.mrr;
  eq.nextCheck = state.month + 6;
  const pct = Math.round(growth * 100);
  if (growth >= INVESTOR_GROWTH) {
    return { deltas: { reputation: 1, mental: 1 }, line: `اجتماع المستثمر: نما إيرادك ${pct}% في ستة أشهر. قال: «هذا ما دفعت من أجله». ارتحت قليلًا.` };
  }
  return { deltas: { reputation: -2, mental: -4 }, line: `اجتماع المستثمر: نما إيرادك ${pct}% فقط في ستة أشهر، وهو ينتظر ${Math.round(INVESTOR_GROWTH * 100)}%. لم يصرخ. سأل فقط: «ما الخطة؟» وخرجت بصدر أثقل.` };
}

// حصة المؤسس من تقييم معين (للتقرير النهائي)
export function founderStakeValue(state, valuation) {
  return Math.round(valuation * capTable(state).founder / 100);
}
