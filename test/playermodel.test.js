// حماية نمذجة الأسلوب (بند ML 2): لاعبون محاكون فقط، بذور ثابتة، لا بيانات حقيقية.
import { evaluate } from '../tools/player-model-eval.mjs';
import { styleConfidence, styleProfile, stylePressure } from '../js/engine/style.js';
let failures = 0;
const check = (n, c, d = '') => { if (c) console.log('PASS ' + n); else { console.error('FAIL ' + n + ' ' + d); failures++; } };

check('عينة صغيرة: لا قراءة ولا ثقة', styleConfidence({ stats: { tones: { bold: 2 } } }) === null);
const c1 = styleConfidence({ stats: { tones: { bold: 8, cautious: 1 } } });
check('نبرة مهيمنة: ثقة عالية', c1 && c1.dom === 'bold' && c1.confidence > 0.9, JSON.stringify(c1));
const c2 = styleConfidence({ stats: { tones: { bold: 3, cautious: 3, harsh: 2 } } });
check('توزيع متساوٍ: ثقة منخفضة', c2 && c2.confidence < 0.6, JSON.stringify(c2));
check('ثقة منخفضة ⇒ الترجيح محايد', stylePressure({ stats: { tones: { bold: 3, cautious: 3, harsh: 2 } } }, { id: 'x' }) === 1);
check('حتمية', JSON.stringify(styleConfidence({ stats: { tones: { honor: 5, cheap: 2 } } })) === JSON.stringify(styleConfidence({ stats: { tones: { honor: 5, cheap: 2 } } })));

const r = evaluate({ N: 150, eps: 0.4, checkpoints: [6, 12] });
check('ε=0.4 شهر 12: دقة القراءة ≥ 90%', r[12].plainAcc >= 90, JSON.stringify(r[12]));
check('ε=0.4 شهر 6: بوابة الثقة لا تخفض الدقة', r[6].confAcc >= r[6].plainAcc - 1, JSON.stringify(r[6]));
check('بوابة الثقة تبقي قراءة لأغلب اللاعبين شهر 12', r[12].confShown >= 85, JSON.stringify(r[12]));
if (failures) { console.error(failures + ' FAILURES'); process.exit(1); } else console.log('ALL PASS');
