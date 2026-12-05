// بطاقة المشاركة: نصوصها كلها من أرقام المحرك، والرسم في الواجهة.
import { computeValuation } from './state.js';
import { roundsOf } from './funding.js';
import { marketsOf } from './expansion.js';

export function shareCardLines(state) {
  const valuation = computeValuation(state);
  const rounds = roundsOf(state).length;
  const markets = marketsOf(state).length;
  return [
    { key: 'company', value: (state.founder && state.founder.company) || 'شركتك' },
    { key: 'month', value: `${state.month || 1} شهرًا في الوادي` },
    { key: 'valuation', value: valuation },
    { key: 'mrr', value: Math.round(state.mrr || 0) },
    { key: 'team', value: `${(state.employees || []).length} في الفريق` },
    { key: 'rounds', value: `${rounds} جولة` },
    { key: 'markets', value: `${markets} سوق` },
    { key: 'seed', value: String(state.seedCode || '—') },
  ];
}
