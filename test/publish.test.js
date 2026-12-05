// لا رفع بلا نقرة: publishScore لا يكلّم السحابة إلا بـ consent === true.
import { publishScore, publishPlan, PUBLISH_FIELDS } from '../js/engine/publish.js';
import { newGame } from '../js/engine/state.js';

let failures = 0;
const check = (n, ok, d = '') => { if (ok) console.log('PASS ' + n); else { failures++; console.error('FAIL ' + n + ' ' + d); } };

const st = Object.assign(newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode: 'PUB1' }), { month: 22, highestValuation: 450000 });
let calls = 0;
const cloud = { enabled: true, submitScore: async () => { calls++; return { ok: true, status: 200 }; } };

const noConsent = await publishScore({ cloud, state: st, ending: 'survivor', alias: 'ظل', consent: false, fingerprint: 'f'.repeat(64) });
check('بلا موافقة: لا إرسال', noConsent.sent === false && noConsent.reason === 'no-consent');
check('بلا موافقة: صفر طلب', calls === 0);
const missing = await publishScore({ cloud, state: st, ending: 'survivor', alias: 'ظل', consent: undefined, fingerprint: 'f'.repeat(64) });
check('موافقة غائبة ليست موافقة', missing.sent === false && calls === 0);
const truthy = await publishScore({ cloud, state: st, ending: 'survivor', alias: 'ظل', consent: 'yes', fingerprint: 'f'.repeat(64) });
check('قيمة صادقة غير true لا تكفي', truthy.sent === false && calls === 0);
const noAlias = await publishScore({ cloud, state: st, ending: 'survivor', alias: '   ', consent: true, fingerprint: 'f'.repeat(64) });
check('بلا اسم مستعار: مرفوض', noAlias.ok === false && noAlias.reason === 'alias-required' && calls === 0);
const ok = await publishScore({ cloud, state: st, ending: 'survivor', alias: '  ظل الوادي  ', consent: true, fingerprint: 'f'.repeat(64) });
check('بنقرة صريحة: إرسال واحد', ok.sent === true && ok.ok === true && calls === 1);
check('الاسم مقصوص', ok.plan.alias === 'ظل الوادي');

const plan = publishPlan(st, 'survivor', 'ظل');
check('الإفصاح يذكر ما سيُرفع', plan.disclosure === PUBLISH_FIELDS && /اسم مستعار/.test(plan.disclosure) && /لا بريد/.test(plan.disclosure));
check('المعاينة فيها الأربعة', plan.preview.alias === 'ظل' && plan.preview.valuation === 450000 && plan.preview.months === 22 && plan.preview.ending === 'survivor');

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('publish ok');
