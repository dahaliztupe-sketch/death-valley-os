// ميزان القوى والتوزيع: حساب خالص بلا DOM ولا تخزين، قابل للنقل إلى أي طبقة عرض.
// خمس وظائف تجمع عشرة أدوار. كل موظف يقع في وظيفة واحدة، فمجموع الرؤوس = عدد الموظفين دائمًا.
import { LEVELS } from '../data/employees.js';

export const FUNCTIONS = [
  { id: 'tech', name: 'التقنية', roles: ['dev', 'devops', 'security', 'ai'] },
  { id: 'product', name: 'المنتج', roles: ['design'] },
  { id: 'growth', name: 'النمو', roles: ['marketing', 'sales'] },
  { id: 'data', name: 'البيانات', roles: ['data', 'analyst'] },
  { id: 'ops', name: 'العمليات', roles: ['legal'] },
];

// أي وظيفة يقع فيها دور معيّن. الدور غير المعروف يُحسب عمليات (لا يُهمَل أحد).
export function functionOf(roleId) {
  for (const f of FUNCTIONS) if (f.roles.includes(roleId)) return f.id;
  return 'ops';
}

// قوة الموظف: أساس لكل رأس + الرتبة + المهارة. لا سقف صناعي حتى لا تُكافأ الرتبة صفرًا.
export function employeePower(emp) {
  if (!emp) return 0;
  const i = LEVELS.findIndex((l) => l.id === emp.level);
  const idx = i < 0 ? 0 : i;
  const skill = Number(emp.skill);
  return Math.round(10 + idx * 6 + (Number.isFinite(skill) ? skill : 0) * 1.5);
}

export function distributionOf(state) {
  const out = {};
  for (const f of FUNCTIONS) out[f.id] = { id: f.id, name: f.name, heads: 0, power: 0, employees: [] };
  const list = (state && state.employees) || [];
  for (const e of list) {
    const fid = functionOf(e.role);
    const p = employeePower(e);
    out[fid].heads += 1;
    out[fid].power += p;
    out[fid].employees.push({ id: e.id, name: e.name, power: p });
  }
  return out;
}

export function teamPower(state) {
  const d = distributionOf(state);
  return FUNCTIONS.reduce((s, f) => s + d[f.id].power, 0);
}

// قوة المنافس من أرقام السوق نفسها: الجودة والحصة والفئة. لا رقم مخترع في الواجهة.
export function rivalPower(row) {
  if (!row) return 0;
  const quality = Number(row.quality) || 0;
  const share = Number(row.share) || 0;
  const tierMult = row.tier === 'big' ? 1.6 : row.tier === 'mid' ? 1.2 : 1;
  return Math.round((quality * 1.2 + share * 3) * tierMult);
}

export function balance(state, row) {
  const mine = teamPower(state);
  const theirs = rivalPower(row);
  const total = mine + theirs;
  const minePct = total > 0 ? Math.round((mine / total) * 100) : 50;
  const verdict = total === 0 ? 'لا قوة لأحد بعد'
    : mine >= theirs * 1.25 ? 'تفوّق واضح لك'
      : mine > theirs ? 'تقدّم ضيق'
        : mine === theirs ? 'تكافؤ'
          : mine * 1.25 <= theirs ? 'تفوّق واضح عليك' : 'تأخّر ضيق';
  return { mine, theirs, minePct, theirsPct: 100 - minePct, verdict };
}
