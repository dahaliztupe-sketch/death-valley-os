// عواقب تمتد بين الأشهر: ما يحدث في قرار مظلم يظل في الخلفية شهورًا (ندوب وعلاجات وابتزاز مستمر).
// قابل للعكس: احذف استدعاء carryMonthly من sim.js.
const L = (s, m, t) => (s.month % m === 0 ? [t] : []);
export function carryMonthly(s) {
  const f = s.flags || {}; const d = {}; const lines = [];
  const add = (k, v) => { d[k] = (d[k] || 0) + v; };
  if (f.therapy && !f.therapyDone) {
    f.therapyMonths = (f.therapyMonths || 0) + 1; add('mental', 1.2);
    lines.push(...L(s, 4, 'جلسة العلاج الأسبوعية صارت موعدًا لا يُلغى. أنت أهدأ، وقراراتك أوضح.'));
    if (f.therapyMonths >= 10) f.therapyDone = 1;
  }
  if (f.shady && !f.dueThreatEnd) { add('mental', -1); lines.push(...L(s, 3, 'رقم غريب يرنّ مرة أخرى. صار هاتفك مصدر قلق لا أداة عمل.')); }
  if (f.blackmailPaid && (f.blackmailMonths || 0) < 6) { f.blackmailMonths = (f.blackmailMonths || 0) + 1; add('cash', -1500); add('mental', -1.5); lines.push('حوالة الصمت الشهرية خرجت. لا أحد يسمّيها ابتزازًا في الدفاتر.'); }
  if (f.familyNeglect && !f['done:dark-family-hospital']) { add('mental', -0.6); lines.push(...L(s, 3, 'ما زلت تؤجل زيارة أهلك. الشعور لا يغيب، يغيّر شكله فقط.')); }
  if (f.darkFatigue && s.health < 50) { add('health', -0.6); lines.push(...L(s, 3, 'التعب صار مقيمًا. جسدك لم يعد يعتبر النوم حقًا مكتسبًا.')); }
  // ثمار القرارات الصحيحة: تبقى أيضًا شهورًا
  if (f.therapyDone) { add('mental', 0.4); lines.push(...L(s, 6, 'ما تعلمته في العلاج ما زال يعمل. تسمع نفسك قبل أن تنفجر.')); }
  if (f['done:dark-family-hospital'] && (f.familyMonths || 0) < 12) { f.familyMonths = (f.familyMonths || 0) + 1; add('mental', 0.5); lines.push(...L(s, 4, 'عشاء الجمعة عند أهلك صار ثابتًا. هناك مكان واحد لا أحد يسألك فيه عن الأرقام.')); }
  if (f.shady && f.blackmailPaid) { add('cash', -800); lines.push(...L(s, 5, 'الشبكة التي دخلتها لا تنسى. طلبات «خدمات صغيرة» تصل بلا توقيع.')); }
  // تكلفة رأس المال الخامل: بعد الشهر 30 المستثمرون يطالبون بنمو يبرر خزينة ضخمة (1% شهريًا فوق 2M)
  if (s.month > 30 && s.cash > 2_000_000) { add('cash', -Math.round((s.cash - 2_000_000) * (s.cash > 3_500_000 ? 0.07 : s.cash > 2_500_000 ? 0.04 : 0.025))); lines.push(...L(s, 6, 'مجلسك يسأل: لماذا كل هذا المال جالس؟ الخزينة الخاملة تُكلّف وعودًا بنمو أسرع.')); }
  return { deltas: d, lines };
}
