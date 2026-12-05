// سوق الإعلانات المشترك: المؤشر من عدد المعلنين، الكلفة من المحرك، ولا أثر بلا سوق.
import { adIndex, campaignCost, spendPayload, AD_MARKET } from '../js/engine/admarket.js';
import { CAMPAIGN, startCampaign } from '../js/engine/power.js';
import { newGame } from '../js/engine/state.js';

let failures = 0;
const check = (n, ok, d = '') => { if (ok) console.log('PASS ' + n); else { failures++; console.error('FAIL ' + n + ' ' + d); } };
const mk = (o = {}) => Object.assign(newGame({ founderName: 'أ', companyName: 'ب', backgroundId: 'dropout', seedCode: 'ADM1' }), { month: 5, cash: 50000 }, o);

check('بلا سوق: المؤشر 1', adIndex(null) === 1 && adIndex({}) === 1 && adIndex({ campaigns: 0 }) === 1);
check('بلا سوق: الكلفة الأساسية', campaignCost(mk(), null) === CAMPAIGN.cost);
check('حشد كامل يضاعف', adIndex({ campaigns: AD_MARKET.fullCrowd }) === 2);
check('المؤشر يكبر مع الحشد', adIndex({ campaigns: 3 }) < adIndex({ campaigns: 7 }));
check('سقف المؤشر', adIndex({ campaigns: 500 }) === AD_MARKET.maxIndex);
check('قيمة غير رقمية لا تكسر', adIndex({ campaigns: 'x' }) === 1 && adIndex({ campaigns: -4 }) === 1);
check('الكلفة مقرّبة لخطوة', campaignCost(mk(), { campaigns: 3 }) % AD_MARKET.step === 0);
check('الكلفة تزيد مع الحشد', campaignCost(mk(), { campaigns: 5 }) > CAMPAIGN.cost);

const quiet = mk();
const a = startCampaign(quiet);
check('بلا سوق: يدفع الأساسية', a.ok && quiet.campaign.cost === CAMPAIGN.cost);
const busy = mk({ flags: { adMarket: { campaigns: AD_MARKET.fullCrowd } } });
const b = startCampaign(busy);
check('بسوق مزدحم: يدفع الضعف', b.ok && busy.campaign.cost === CAMPAIGN.cost * 2);
check('السيولة خُصمت بكلفة السوق', busy.cash === 50000 - CAMPAIGN.cost * 2);
const poor = mk({ cash: CAMPAIGN.cost + 10, flags: { adMarket: { campaigns: AD_MARKET.fullCrowd } } });
check('سيولة لا تكفي الكلفة المرتفعة: رفض', startCampaign(poor).ok === false && poor.cash === CAMPAIGN.cost + 10);
const spend = spendPayload(busy);
check('الإنفاق المُعلن يعادل حملتين', spend.campaigns === 2 && spend.month === 5);
check('لا اسم ولا معرّف في ما يُنشر', Object.keys(spend).sort().join(',') === 'campaigns,month');

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('admarket ok');
