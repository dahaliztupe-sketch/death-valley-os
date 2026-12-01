// تحقق من سلامة المحتوى: معرفات فريدة، حقول إلزامية، نبرات صحيحة، قواعد الخيارات المقيدة، وفهرس سليم.
import { buildContent } from './build-content.mjs';
import { searchIndex } from '../js/lib/search.js';
import { readFileSync } from 'node:fs';

export function validate(c) {
  const errs = [];
  const ids = new Set();
  const need = (cond, msg) => { if (!cond) errs.push(msg); };
  const tones = Object.keys(c.toneLabels);
  for (const e of c.events) {
    need(!ids.has('event:' + e.id), `duplicate event id ${e.id}`); ids.add('event:' + e.id);
    need(e.headline && e.headline.length > 8, `${e.id}: headline missing`);
    need(e.kind === 'dynamic' || e.narrative.length > 30, `${e.id}: narrative too short`);
    need(Number.isInteger(e.minMonth) && e.minMonth >= 1 && e.minMonth <= 24, `${e.id}: minMonth out of range`);
    need(e.weight > 0, `${e.id}: weight`);
    if (e.kind === 'crisis') {
      need(e.choices.length >= 2 && e.choices.length <= 4, `${e.id}: choices must be 2-4`);
      const gated = e.choices.filter(x => x.gate);
      need(gated.length <= 1, `${e.id}: at most one gated choice`);
      need(!gated.length || e.choices[e.choices.length - 1].gate, `${e.id}: gated choice must be last`);
      e.choices.forEach((x, i) => {
        need(x.label && x.result, `${e.id}[${i}]: label/result`);
        need(tones.includes(x.tone), `${e.id}[${i}]: tone missing/unknown (${x.tone})`);
        if (x.gate) need(tones.includes(x.gate.tone) && x.gate.min >= 1, `${e.id}[${i}]: bad gate`);
      });
    }
  }
  for (const b of c.books) { need(!ids.has('book:' + b.id), `dup book ${b.id}`); ids.add('book:' + b.id); need(b.title && b.author && b.lesson, `book ${b.id} fields`); }
  for (const n of c.endings) { need(!ids.has('ending:' + n.id), `dup ending ${n.id}`); ids.add('ending:' + n.id); need(n.title && n.narrative, `ending ${n.id} fields`); }
  const idxIds = new Set(c.index.ids);
  for (const id of ids) need(idxIds.has(id), `not indexed: ${id}`);
  need(c.index.ids.length === ids.size, 'index size mismatch');
  return errs;
}

if (process.argv[1] && process.argv[1].endsWith('validate-content.mjs')) {
  const errs = validate(buildContent());
  // الملف المبني يجب أن يطابق المصدر الحالي (لم يُنسَ إعادة البناء)
  try {
    const onDisk = readFileSync(new URL('../content/content.json', import.meta.url), 'utf8');
    if (onDisk !== JSON.stringify(buildContent())) errs.push('content/content.json is stale: run node tools/build-content.mjs');
  } catch { errs.push('content/content.json missing'); }
  if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  console.log('content OK');
}
