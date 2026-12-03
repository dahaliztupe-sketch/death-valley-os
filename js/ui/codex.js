// أرشيف الوادي: بحث في الأزمات التي واجهتها والكتب التي جمعتها. غير المكتشف يظهر مقفلًا بلا حرق للمفاجآت.
import { el } from '../lib/dom.js';
import { FOUNDERS } from '../data/founders.js';
import { ensureProg, levelOf, addXp } from '../data/skills.js';
import { searchIndex } from '../lib/search.js';

let content = null;
let loading = null;
function load() {
  if (content) return Promise.resolve(content);
  if (!loading) loading = fetch('content/content.json').then(r => r.json()).then(c => (content = c)).catch(() => null);
  return loading;
}


export function renderFounders(host, state, onChange) {
  const p = ensureProg(state); p.studied = p.studied || [];
  const lv = levelOf(p.xp);
  host.appendChild(el('h2', 'section-title', 'عشرة من الرواد'));
  const note = el('div', 'panel');
  note.innerHTML = '<div class="sk-sub">قصص مستوحاة من وقائع علنية موثقة، وليست ادعاءات عن حياتهم الخاصة. الروابط مسجلة في وثائق المشروع. ما قالوه عن أنفسهم موسوم «يقول». كل بطاقة تُفتح بمستوى معين، ودراسة القصة تمنحك 25 خبرة مرة واحدة.</div>';
  host.appendChild(note);
  for (const f of FOUNDERS) {
    const c = el('div', 'panel founder');
    if (lv < f.unlock) { c.innerHTML = `<b>🔒 مقفل</b> <span class="sk-sub">يُفتح عند المستوى ${f.unlock}</span>`; host.appendChild(c); continue; }
    c.innerHTML = `<div><b>${f.name}</b> <span class="sk-sub">${f.where}</span></div><div class="sk-sub">${f.why}</div><p class="task-desc">${f.facts}</p><p class="task-desc"><b>غير مؤكد:</b> ${f.uncertain}</p><p class="task-desc"><b>الدرس في اللعبة:</b> ${f.lesson}</p><a class="sk-sub" href="${f.src}" target="_blank" rel="noopener">المصدر</a>`;
    const done = p.studied.includes(f.id);
    const b = el('button', 'btn-3d sk-buy', done ? 'درست القصة' : 'ادرس القصة (+25 خبرة)');
    b.disabled = done;
    b.addEventListener('click', () => { p.studied.push(f.id); addXp(state, 25); if (onChange) onChange(`درست قصة ${f.name}: +25 خبرة.`); });
    c.appendChild(b); host.appendChild(c);
  }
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
