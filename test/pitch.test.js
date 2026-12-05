// العرض التقديمي: ست شرائح من أرقام المحرك، ومراجعة بعتبات معلنة.
import { deckFor, pitchReview, reviewParts, REVIEW_BANDS, REVIEW_WEIGHTS } from '../js/engine/pitch.js';
import { newGame, computeValuation } from '../js/engine/state.js';

let failures = 0;
const check = (name, ok) => { if (ok) console.log('PASS ' + name); else { failures++; console.error('FAIL ' + name); } };

const mk = (over = {}) => {
  const st = newGame({ founderName: 'أ', companyName: 'وادي الموت', backgroundId: 'dropout', seedCode: 'PITCH' });
  st.month = 9; st.cash = 60000; st.mrr = 5000; st.pmf = 45; st.features = ['a', 'b']; st.reputation = 5;
  return Object.assign(st, over);
};

const st = mk();
const deck = deckFor(st);
check('ست شرائح', deck.length === 6);
check('كل شريحة لها عنوان وثلاثة صفوف', deck.every((s) => s.title && s.rows.length === 3));
check('كل صف له تسمية وقيمة', deck.every((s) => s.rows.every((r) => r.label && r.value !== undefined && r.value !== null)));
check('شريحة الشركة تعرض تقييم المحرك', deck[0].rows[1].value === computeValuation(st));

const review = pitchReview(st);
check('الدرجة بين 0 و100', review.score >= 0 && review.score <= 100);
check('مجموع الأوزان 100', Object.values(REVIEW_WEIGHTS).reduce((a, b) => a + b, 0) === 100);
check('الدرجة = مجموع أجزاء مقرّبة', Math.abs(review.score - Math.round(reviewParts(st).reduce((s, p) => s + p.got, 0))) <= 1);
check('الحكم مطابق للعتبات', (review.score >= REVIEW_BANDS.ready ? 'ready' : review.score >= REVIEW_BANDS.close ? 'close' : 'early') === review.verdict);
check('أضعف بندين موجودان', review.weak.length === 2 && review.weak.every((w) => w.label));

// الإيراد يرفع الدرجة: نفس الشركة بإيراد أعلى لا تنزل درجتها
const rich = pitchReview(mk({ mrr: 20000 }));
check('إيراد أعلى = درجة أعلى', rich.score > review.score);
check('سقف التطبيع يمنع تجاوز الوزن', reviewParts(mk({ mrr: 999999 })).find((p) => p.key === 'mrr').got === REVIEW_WEIGHTS.mrr);

// شركة ميتة: درجة منخفضة وحكم مبكر
const dead = pitchReview(mk({ mrr: 0, pmf: 5, cash: 100, reputation: 0 }));
check('شركة بلا أرقام: حكم مبكر', dead.verdict === 'early' && dead.score < REVIEW_BANDS.close);

// لا انهيار على حالة ناقصة
const bare = { month: 1, mrr: 0, pmf: 0, cash: 0, features: [], reputation: 0, employees: [], seats: {}, rivals: [], health: 50, mental: 50, techDebt: 0, booksCollected: [] };
const bd = deckFor(bare);
check('حالة ناقصة: شرائح كاملة بلا انهيار', bd.length === 6 && bd.every((s) => s.rows.every((r) => r.value !== undefined)));
check('حالة ناقصة: مراجعة بلا انهيار', pitchReview(bare).score >= 0);

// المنافس الأقوى من المحرك
const withRival = mk({ rivals: [{ name: 'دفتر', quality: 8, share: 40, tier: 2 }, { name: 'صغير', quality: 2, share: 5, tier: 1 }] });
check('شريحة السوق تسمّي المنافس الأقوى', deckFor(withRival)[4].rows[0].value === 'دفتر');

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('pitch ok');
