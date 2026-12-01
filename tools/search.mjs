// بحث سريع في قاعدة المحتوى من الطرفية: node tools/search.mjs "كلمة"
import { readFileSync } from 'node:fs';
import { searchIndex } from '../js/lib/search.js';
const c = JSON.parse(readFileSync(new URL('../content/content.json', import.meta.url), 'utf8'));
const q = process.argv.slice(2).join(' ');
const hits = searchIndex(c.index, q);
console.log(`${hits.length} نتيجة لـ «${q}»`);
for (const id of hits) console.log(' -', id);
