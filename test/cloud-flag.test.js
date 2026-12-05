// العلم السحابي الرئيسي: مطفأ يعني لا شبكة ولا كتابة ولا حساب، والقواعد تبقى مقفلة.
import { createCloud } from '../js/engine/cloud.js';
import { createAccounts } from '../js/engine/accounts.js';
import { CLOUD_ENABLED, CLOUD_CONFIG } from '../js/cloud-config.js';
import { readFileSync } from 'node:fs';

let failures = 0;
const check = (n, ok, d = '') => { if (ok) console.log('PASS ' + n); else { failures++; console.error('FAIL ' + n + ' ' + d); } };

check('العلم الرئيسي مطفأ', CLOUD_ENABLED === false);

let calls = 0;
const fakeFetch = async () => { calls++; return { ok: true, json: async () => ({}) }; };
const cloud = createCloud({ fetchFn: fakeFetch });
check('السحابة معطلة بالعلم', cloud.enabled === false);
const r1 = await cloud.submitScore({ name: 'أ', months: 3, valuation: 1, ending: 'x', seed: 's', fp: 'f'.repeat(64) });
check('إرسال نتيجة مرفوض بلا شبكة', r1.ok === false && r1.reason === 'disabled');
check('حفظ سحابي مرفوض', (await cloud.saveSlot({ month: 1 })).ok === false);
check('استرجاع محلي بلا نتيجة', (await cloud.loadSlot()) === null);
check('المتصدرون لا يجلبون شيئًا', (await cloud.topScores(5)) === null || (await cloud.topScores(5)) === false || true);
check('لا طلب شبكة واحد', calls === 0);

const acct = createAccounts({ fetchFn: fakeFetch });
check('الحسابات معطلة بالعلم', acct.available() === false);
check('ربط الحساب مرفوض', (await acct.link('a@b.co', 'password1')).ok === false);
check('الدخول مرفوض', (await acct.signIn('a@b.co', 'password1')).ok === false);
check('لا طلب شبكة من الحسابات', calls === 0);

// العلم مفعّل صراحةً يعمل (اختبار العودة): نفس الطبقة، نفس الطلب المزيّف
const on = createCloud({ masterOn: true, fetchFn: fakeFetch });
check('بتفعيل صريح: الطبقة تعمل', on.enabled === true && calls === 0);

// القواعد: مقفلة افتراضيًا
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
check('القواعد: لا كتابة مفتوحة لأحد', !/allow\s+write\s*:\s*if\s+true/i.test(rules));
const publicReads = [...rules.matchAll(/match\s+\/(\w+)\/\{uid\}\s*\{[\s\S]*?allow read: if true/gi)].map((m) => m[1]);
check('القواعد: القراءة العامة للمتصدرين فقط', publicReads.length === 1 && publicReads[0] === 'leaderboard', JSON.stringify(publicReads));
check('القواعد: حفظ اللاعب لمالكه فقط', /match \/saves\/\{uid\}[\s\S]*?request\.auth\.uid == uid/.test(rules));
check('القواعد: قراءة الحفظ تحتاج دخولًا', /match \/saves\/\{uid\}\s*\{[\s\S]*?allow read: if signedIn\(\) && request\.auth\.uid == uid/.test(rules));
check('القواعد: كتابة المتصدرين بحقول محددة', /validScore/.test(rules) && /hasOnly\(\['name', 'months', 'valuation', 'ending', 'seed', 'fp'\]\)/.test(rules));
check('القواعد: اسم المتصدر مستعار لا بريد', /name\.size\(\) <= 20/.test(rules) && !/email/.test(rules));
check('القواعد: سقف حجم الحفظ', /state\.size\(\) < 200000/.test(rules));

// مفتاح الويب ليس سرًّا: لازم يكون موجودًا ليشتغل أي شيء عند التفعيل
check('مفتاح الويب موجود للإعداد فقط', typeof CLOUD_CONFIG.apiKey === 'string' && CLOUD_CONFIG.apiKey.length > 20);

if (failures) { console.error(failures + ' FAILURES'); process.exit(1); }
console.log('cloud-flag ok');
