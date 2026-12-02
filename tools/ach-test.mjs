import { evaluateAch, loadAch, ACHIEVEMENTS } from '../js/engine/achievements.js';
const m = new Map(); const st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) };
const A = (c) => { if (!c) { console.error('FAIL'); process.exit(1); } };
const lg = (runs, chars) => ({ runs, chars: { salma: chars[0], tariq: chars[1], rania: chars[2], amin: chars[3] } });
let f = evaluateAch({ month: 10, cash: 5 }, 'bankruptcy', lg(1, ['unmet', 'unmet', 'unmet', 'unmet']), st); A(f.length === 1 && f[0].id === 'first-end');
f = evaluateAch({ month: 40, cash: 2e6 }, 'survivor', lg(2, ['trusted', 'saved', 'used', 'betrayed']), st); A(['survivor', 'know-all', 'hard-month-36', 'cash-rich'].every(id => f.some(x => x.id === id)) && !f.some(x => x.id === 'trust-all'));
A(evaluateAch({ month: 40, cash: 2e6 }, 'survivor', lg(2, ['trusted', 'saved', 'used', 'betrayed']), st).length === 0); // لا تكرار
A(loadAch(st).length === 5 && new Set(ACHIEVEMENTS.map(a => a.id)).size === ACHIEVEMENTS.length);
A(!ACHIEVEMENTS.some(a => /death|family|threat/.test(a.test.toString())));
console.log('achievements OK');
