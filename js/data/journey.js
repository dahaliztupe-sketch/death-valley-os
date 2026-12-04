// V2 طور 3: رحلة المؤسس بسبع مراحل. المراحل تقرأ مؤشرات اللعبة الموجودة ولا تغيّر الاقتصاد (لا rng ولا دلتا).
// المفاهيم من مصادر (docs/SOURCES.md، قسم V2)؛ الأرقام الفاصلة افتراض تصميمي موسوم، وتُضبط بالقياس (tools/journey-reach.mjs).
export const JOURNEY = [
  { id: 'idea', name: 'تأسيس الشركة', goal: 'تأكد أن المشكلة حقيقية، واكتب الورق قبل أن تحرق مالك.',
    gate: (s) => s.decisionsLog.length >= 3 && s.pmf >= 30, need: 'ثلاثة قرارات وملاءمة سوق 30% على الأقل',
    prog: (s) => Math.min(1, (Math.min(3, s.decisionsLog.length) / 3 + Math.min(1, s.pmf / 30)) / 2) },
  { id: 'mvp', name: 'إطلاق المنتج', goal: 'أخرج شيئًا يستخدمه الناس، ولو ناقصًا.',
    gate: (s) => s.features.length >= 1, need: 'أنجز ميزة واحدة على الأقل',
    prog: (s) => Math.min(1, s.features.length / 1) },
  { id: 'revenue', name: 'أول إيراد', goal: 'عميل يدفع حقًا هو الدليل الوحيد.',
    gate: (s) => s.mrr >= 1000, need: 'إيراد شهري $1,000',
    prog: (s) => Math.min(1, s.mrr / 1000) },
  { id: 'team', name: 'الفريق', goal: 'ناس غيرك يحملون العمل، وقواعد تحميهم منك.',
    gate: (s) => s.employees.length >= 2 || s.mrr >= 15000, need: 'موظفان على الأقل (أو إيراد $15,000 لمن يعمل منفردًا)',
    prog: (s) => Math.min(1, Math.max(s.employees.length / 2, s.mrr / 15000)) },
  { id: 'fit', name: 'ملاءمة السوق', goal: 'سوق يريدك فعلًا لا مجاملة.',
    gate: (s) => s.pmf >= 55 && s.mrr >= 8000, need: 'ملاءمة 55% وإيراد $8,000',
    prog: (s) => Math.min(1, (Math.min(1, s.pmf / 55) + Math.min(1, s.mrr / 8000)) / 2) },
  { id: 'runway', name: 'الاستدامة أو التمويل', goal: 'أمان مالي: إيراد يغطيك أو سيولة تكفي سنة.',
    gate: (s) => s.mrr >= 30000 && (s.cash >= 12 * Math.max(0, (s.lastBurn || 0) - s.mrr) || s.mrr >= (s.lastBurn || 1e9)), need: 'إيراد $30,000 وسيولة تغطي 12 شهرًا من العجز',
    prog: (s) => Math.min(1, s.mrr / 30000) },
  { id: 'scale', name: 'التوسع والتشغيل', goal: 'ما نجح بخمسة يجب أن ينجح بخمسين دون أن ينهار.',
    gate: (s) => s.mrr >= 80000 && s.employees.length >= 4, need: 'إيراد $80,000 وأربعة موظفين',
    prog: (s) => Math.min(1, (Math.min(1, s.mrr / 80000) + Math.min(1, s.employees.length / 4)) / 2) },
  { id: 'exit', name: 'الحوكمة والخروج', goal: 'اختر: بيع، أو استدامة، أو تسليم الشركة.',
    gate: (s) => (s.highestValuation || 0) >= 5000000 && s.month >= 48, need: 'تقييم $5M وبلوغ الشهر 48',
    prog: (s) => Math.min(1, ((s.highestValuation || 0) / 5000000 + Math.min(1, s.month / 48)) / 2) },
];

// المرحلة الحالية = أول مرحلة لم تُنجز بوابتها. التقدم أحادي: ما أُنجز لا يتراجع.
export function updateJourney(state) {
  const j = state.journey && typeof state.journey === 'object' ? state.journey : { done: [], at: {} };
  if (!Array.isArray(j.done)) j.done = [];
  if (!j.at || typeof j.at !== 'object') j.at = {};
  const fresh = [];
  // حفظ قديم من قبل إضافة مرحلة جديدة: ما قبل آخر مرحلة منجزة يُعدّ منجزًا (الأحادية)
  const last = Math.max(-1, ...j.done.map(id => JOURNEY.findIndex(x => x.id === id)));
  for (let i = 0; i < last; i++) if (j.done.indexOf(JOURNEY[i].id) < 0) { j.done.push(JOURNEY[i].id); j.at[JOURNEY[i].id] = j.at[JOURNEY[last].id] || 0; }
  for (const st of JOURNEY) {
    if (j.done.indexOf(st.id) >= 0) continue;
    if (!st.gate(state)) break; // المراحل تتسلسل: لا نقفز فوق بوابة غير منجزة
    j.done.push(st.id); j.at[st.id] = state.month; fresh.push(st);
  }
  state.journey = j;
  return fresh;
}

export function journeyPosition(state) {
  const done = (state.journey && state.journey.done) || [];
  const idx = JOURNEY.findIndex(st => done.indexOf(st.id) < 0);
  return idx < 0 ? { index: JOURNEY.length, current: null, done } : { index: idx, current: JOURNEY[idx], done };
}
