// ترقية ملفات الحفظ القديمة إلى المخطط الحالي. كل خطوة ترفع نسخة واحدة وتكون آمنة للتكرار.
import { rollStartSkill } from '../data/skills.js';
export const CURRENT_SCHEMA = 6;

const STEPS = {
  // 5 -> 6: الحفظ القديم قد يخلو من مصفوفات تقرأها الواجهة (.length) فينهار عند أول رسم.
  // نُكمل الشكل هنا مرة واحدة بدل مطاردة كل قارئ.
  5: (s) => {
    // employees ليست هنا: حفظ بلا قائمة فريق يبقى تالفًا ويُرفض كما كان (isPlayableState)
    for (const k of ['tasks', 'candidates', 'newsLog', 'features', 'rivals', 'booksCollected', 'decisionsLog', 'marketLog']) {
      if (!Array.isArray(s[k])) s[k] = [];
    }
    if (!s.stats || typeof s.stats !== 'object') s.stats = { hired: 0, fired: 0 };
    if (Array.isArray(s.employees)) for (const e of s.employees) if (e && typeof e === 'object' && !e.face) e.face = { seed: 0 };
    return s;
  },
  // 4 -> 5: خطة التوزيع الشهرية
  4: (s) => { if (s.plan === undefined) s.plan = null; return s; },
  // 3 -> 4: المقاعد الوظيفية، مقعد المستشار، وسجل السوق
  3: (s) => { s.seats = (s.seats && typeof s.seats === 'object' && !Array.isArray(s.seats)) ? s.seats : {}; if (s.advisor === undefined) s.advisor = null; if (!Array.isArray(s.marketLog)) s.marketLog = []; return s; },
  // 1 -> 2: نبرات القيادة، أعلام الأحداث، بيانات الأحداث المتكررة
  // 2 -> 3: المهارات والخبرة والأدوات (المهارة الابتدائية تُشتق من كود العالم)
  2: (s) => { s.prog = s.prog || { xp: Math.min(400, (s.month || 1) * 20), skills: [rollStartSkill(s.seedCode || 'AAAAAA')], tools: [], startSkill: null }; s.prog.startSkill = s.prog.startSkill || s.prog.skills[0]; return s; },
  1: (s) => {
    s.stats = s.stats || { hired: 0, fired: 0 };
    if (!s.stats.tones) s.stats.tones = {};
    if (!s.relations) s.relations = {};
    for (const e of (s.employees || [])) if (!Array.isArray(e.memory)) e.memory = [];
    s.flags = s.flags || {};
    s.booksCollected = s.booksCollected || [];
    s.decisionsLog = s.decisionsLog || [];
    return s;
  },
};

export function migrateState(s) {
  if (!s || typeof s !== 'object') return null;
  let v = Number.isInteger(s.schemaVersion) ? s.schemaVersion : 1;
  if (v > CURRENT_SCHEMA) return s; // حفظ من نسخة أحدث: لا نلمسه
  while (v < CURRENT_SCHEMA) {
    if (!STEPS[v]) return null;
    s = STEPS[v](s);
    v += 1;
    s.schemaVersion = v;
  }
  return s;
}

// فحص بنيوي أدنى: حفظ تالف الشكل (مصفوفة، حقول ناقصة أو من نوع خاطئ) لا يُحمَّل لأنه ينهار لاحقًا في الواجهة.
export function isPlayableState(s) {
  return !!s && typeof s === 'object' && !Array.isArray(s)
    && Number.isFinite(s.month) && Number.isFinite(s.cash)
    && Array.isArray(s.employees);
}
