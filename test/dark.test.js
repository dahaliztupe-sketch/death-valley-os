import { DARK_EVENTS } from '../js/data/dark.js';
import { ENDING_TEXT, checkEndings } from '../js/data/endings.js';
import { CRISIS_CHOICE_TONES } from '../js/data/reactions.js';
import { newGame } from '../js/engine/state.js';
let ok = true; const check = (n, c) => { if (!c) { ok = false; console.log('FAIL', n); } };
const mk = () => { const s = newGame({ name: 'ت', company: 'ش', skills: {} }); s.month = 30; return s; };
for (const e of DARK_EVENTS) {
  check(e.id + ' tones', (CRISIS_CHOICE_TONES[e.id] || []).length === e.choices.length);
  check(e.id + ' tags on all', e.choices.every(c => c.tags && c.tags.length));
  check(e.id + ' has a safe option', e.choices.some(c => !/risk!/.test(c.tags)));
  const s = mk(); s.cash = 1000; s.mental = 30; s.health = 30;
  for (const c of e.choices) { const t = mk(); t.health = 30; try { c.apply(t, { chance: () => false }); } catch (x) { check(e.id + ' apply ' + x.message, false); } }
}
// عدالة: لا موت بلا بشارة سابقة
{ const road = DARK_EVENTS.find(e => e.id === 'dark-road'); const s = mk(); s.health = 20; road.choices[2].apply(s); check('no death without warning', !s.flags.darkEnding); }
{ const road = DARK_EVENTS.find(e => e.id === 'dark-road'); const s = mk(); s.health = 20; s.flags.darkFatigue = 1; road.choices[2].apply(s); check('death after warning', checkEndings(s) && checkEndings(s).type === 'death'); }
{ const f = DARK_EVENTS.find(e => e.id === 'dark-family-hospital'); const s = mk(); f.choices[1].apply(s); check('no family loss without prior neglect', !s.flags.darkEnding); const s2 = mk(); s2.flags.familyNeglect = 1; f.choices[1].apply(s2); check('family loss after neglect', checkEndings(s2).type === 'family'); }
for (const k of ['death', 'family', 'threat']) check('ending text ' + k, ENDING_TEXT[k] && ENDING_TEXT[k].narrative);
console.log(ok ? 'dark events OK' : 'dark FAILED'); if (!ok) process.exit(1);
