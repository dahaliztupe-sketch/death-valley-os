// يبني قاعدة المحتوى الثابتة content/content.json من ملفات البيانات + فهرس البحث.
// الاستخدام: node tools/build-content.mjs   (ثم node tools/validate-content.mjs)
import { writeFileSync } from 'node:fs';
import { CHAOS_EVENTS } from '../js/data/events.js';
import { BOOKS } from '../js/data/books.js';
import { ENDING_TEXT } from '../js/data/endings.js';
import { CRISIS_CHOICE_TONES, TONE_LABELS } from '../js/data/reactions.js';
import { buildIndex } from '../js/lib/search.js';

export const SCHEMA_VERSION = 1;

export function buildContent() {
  const events = CHAOS_EVENTS.map(e => {
    const dynamic = !!e.buildChoices;
    const choices = (e.choices || []).map((c, i) => ({
      label: c.label,
      result: c.result,
      tone: (CRISIS_CHOICE_TONES[e.id] || [])[i] || null,
      gate: c.gate || null,
    }));
    return {
      id: e.id, headline: e.headline,
      narrative: e.narrative || (e.narratives && e.narratives[0]) || '',
      minMonth: e.minMonth || 1, weight: e.weight,
      kind: dynamic ? 'dynamic' : (choices.length ? 'crisis' : 'direct'),
      bookTag: e.bookTag || null,
      requires: Object.fromEntries(['needsStaff', 'needsDebt', 'needsMrr', 'needsReputation', 'needsFlag'].filter(k => e[k]).map(k => [k, e[k]])),
      choices,
    };
  });
  const books = BOOKS.map(b => ({ id: b.id, title: b.title, author: b.author, lesson: b.lesson, tags: b.tags }));
  const endings = Object.entries(ENDING_TEXT).map(([id, v]) => ({ id, title: v.title, narrative: v.narrative, victory: !!v.victory }));
  const docs = [];
  for (const e of events) docs.push({ id: `event:${e.id}`, text: [e.headline, e.narrative, ...e.choices.flatMap(c => [c.label, c.result])].join(' ') });
  for (const b of books) docs.push({ id: `book:${b.id}`, text: [b.title, b.author, b.lesson].join(' ') });
  for (const n of endings) docs.push({ id: `ending:${n.id}`, text: [n.title, n.narrative].join(' ') });
  return {
    schema: SCHEMA_VERSION,
    toneLabels: TONE_LABELS,
    events, books, endings,
    index: buildIndex(docs),
  };
}

if (process.argv[1] && process.argv[1].endsWith('build-content.mjs')) {
  const c = buildContent();
  writeFileSync(new URL('../content/content.json', import.meta.url), JSON.stringify(c));
  console.log(`content.json: ${c.events.length} events, ${c.books.length} books, ${c.endings.length} endings, ${Object.keys(c.index.terms).length} index terms`);
}
