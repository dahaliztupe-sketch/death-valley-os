// بحث نصي عربي خفيف: تطبيع + فهرس مقلوب. يعمل في المتصفح وفي node بلا اعتماديات.

export function normalizeAr(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')   // تشكيل وتطويل
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .toLowerCase();
}

export function tokenize(s) {
  const out = [];
  for (let w of normalizeAr(s).split(/\s+/)) {
    if (w.length < 2) continue;
    if (w.length > 3 && w.startsWith('ال')) w = w.slice(2);
    else if (w.length > 3 && /^[وبلفك]ال/.test(w)) w = w.slice(3);
    if (w.length >= 2) out.push(w);
  }
  return out;
}

// docs: [{id, text}] → فهرس {terms:{token:[docIndex,...]}, ids:[...]}
export function buildIndex(docs) {
  const terms = {};
  docs.forEach((d, i) => {
    for (const t of new Set(tokenize(d.text))) (terms[t] = terms[t] || []).push(i);
  });
  return { ids: docs.map(d => d.id), terms };
}

// بحث AND على كل الكلمات مع مطابقة بادئة (كلمة البحث تطابق بداية الكلمة المفهرسة)
export function searchIndex(index, query) {
  const qs = tokenize(query);
  if (!qs.length) return [];
  let result = null;
  for (const q of qs) {
    const hit = new Set();
    for (const [t, list] of Object.entries(index.terms)) {
      if (t === q || t.startsWith(q)) for (const i of list) hit.add(i);
    }
    result = result ? new Set([...result].filter(i => hit.has(i))) : hit;
    if (!result.size) return [];
  }
  return [...result].map(i => index.ids[i]);
}
