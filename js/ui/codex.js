// أرشيف الوادي: بحث في الأزمات التي واجهتها والكتب التي جمعتها. غير المكتشف يظهر مقفلًا بلا حرق للمفاجآت.
import { el } from '../lib/dom.js';
import { searchIndex } from '../lib/search.js';

let content = null;
let loading = null;
function load() {
  if (content) return Promise.resolve(content);
  if (!loading) loading = fetch('content/content.json').then(r => r.json()).then(c => (content = c)).catch(() => null);
  return loading;
}

export function renderCodex(host, state) {
  host.appendChild(el('h2', 'section-title', 'أرشيف الوادي'));
  const box = el('div', 'panel codex');
  box.innerHTML = `<input class="codex-search" type="search" placeholder="ابحث في الأزمات والكتب التي مررت بها…" aria-label="بحث في الأرشيف"><div class="codex-meta"></div><div class="codex-list"></div>`;
  host.appendChild(box);
  const input = box.querySelector('.codex-search');
  const meta = box.querySelector('.codex-meta');
  const list = box.querySelector('.codex-list');
  const paint = async () => {
    const c = await load();
    if (!c) { meta.textContent = 'الأرشيف غير متاح دون اتصال بملف المحتوى.'; return; }
    const seenEv = c.events.filter(e => (state.flags[`seen:${e.id}`] || 0) > 0);
    const books = c.books.filter(b => (state.booksCollected || []).includes(b.id));
    const unlocked = new Set([...seenEv.map(e => 'event:' + e.id), ...books.map(b => 'book:' + b.id)]);
    const q = input.value.trim();
    let ids = q ? searchIndex(c.index, q).filter(id => unlocked.has(id)) : [...unlocked];
    meta.textContent = `واجهت ${seenEv.length} من ${c.events.length} حدثًا، وجمعت ${books.length} من ${c.books.length} كتابًا.` + (q ? ` النتائج: ${ids.length}` : '');
    list.innerHTML = '';
    if (!ids.length) { list.appendChild(el('p', 'empty-note', q ? 'لا شيء مطابق ضمن ما اختبرته.' : 'لم تواجه شيئًا يستحق الأرشفة بعد. الوادي سيتكفل بذلك.')); return; }
    for (const id of ids) {
      const [kind, key] = id.split(':');
      const item = el('div', 'codex-item');
      if (kind === 'event') {
        const e = c.events.find(x => x.id === key);
        item.innerHTML = `<b>${e.headline}</b><small>أزمة · تظهر من الشهر ${e.minMonth}</small>`;
      } else {
        const b = c.books.find(x => x.id === key);
        item.innerHTML = `<b>«${b.title}» — ${b.author}</b><small>${b.lesson}</small>`;
      }
      list.appendChild(item);
    }
  };
  input.addEventListener('input', paint);
  paint();
}
