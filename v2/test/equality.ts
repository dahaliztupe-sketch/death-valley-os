// بوابة التكافؤ البايتي: المحرك القديم (js/) مقابل المحرك المنقول (v2/src/sim/).
// 12 بذرة × 24 شهرًا × 2 خلفية × 3 سياسات. أي اختلاف في أي رقم أو أي سطر سجل = فشل.
import { createHash } from 'node:crypto';
import { playRun as oldRun } from '../../js/engine/headless.js';
import { playRun as newRun } from '../src/sim/engine/headless.js';

const SEEDS = ['DVOS1', 'DVOS2', 'DVOS3', 'DVOS4', 'DVOS5', 'DVOS6', 'ALPHA1', 'BRAVO2', 'CHARLIE3', 'DELTA4', 'ECHO5', 'FOXTROT6'];
const BACKGROUNDS = ['dropout', 'corporate'];
const POLICIES = ['random', 'prudent', 'reckless'];
const MONTHS = 24;

function canon(r: any) {
  const s = r.state || {};
  return JSON.stringify({
    ending: r.ending,
    months: r.months,
    trace: r.trace,
    log: s.decisionsLog || null,
    cash: s.cash, mrr: s.mrr, pmf: s.pmf, techDebt: s.techDebt,
    health: s.health, mental: s.mental, reputation: s.reputation,
    employees: (s.employees || []).map((e: any) => e.id || e.name),
    tasks: (s.tasks || []).map((t: any) => t.id),
    features: s.features || null,
    market: s.market ? Object.keys(s.market) : null,
    rngState: s.rngState,
  });
}

const hash = (str: string) => createHash('sha256').update(str).digest('hex').slice(0, 16);

let fails = 0;
let runs = 0;
const rows = [];
for (const seedCode of SEEDS) {
  for (const backgroundId of BACKGROUNDS) {
    for (const policy of POLICIES) {
      runs += 1;
      const args = { seedCode, backgroundId, policy, maxMonths: MONTHS };
      let a, b;
      try { a = canon(oldRun({ ...args })); } catch (e) { a = 'ERR:' + (e as Error).message; }
      try { b = canon(newRun({ ...args })); } catch (e) { b = 'ERR:' + (e as Error).message; }
      const ok = a === b;
      if (!ok) fails += 1;
      rows.push(`${ok ? 'OK  ' : 'FAIL'} ${seedCode}/${backgroundId}/${policy} old=${hash(a)} new=${hash(b)}`);
      if (!ok) {
        let i = 0;
        while (i < a.length && a[i] === b[i]) i += 1;
        rows.push(`     first diff at ${i}: old …${a.slice(Math.max(0, i - 40), i + 40)}… | new …${b.slice(Math.max(0, i - 40), i + 40)}…`);
      }
    }
  }
}

console.log(rows.join('\n'));
console.log(`\n${runs - fails}/${runs} تشغيلًا متطابقًا بايت ببايت`);
if (fails) {
  console.log(`فشل ${fails} تشغيلًا: المحرك المنقول لا يطابق الأصل`);
  process.exit(1);
}
console.log('التكافؤ البايتي مثبت: 12 بذرة × 24 شهرًا × 2 خلفية × 3 سياسات');
