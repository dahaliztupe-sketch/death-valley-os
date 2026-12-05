// افتتاحيات الخلفيات: بطاقة واحدة مبكرة (الشهر 2-9) تخص خلفية المؤسس، لتختلف البدايات حقًا عند إعادة اللعب.
// كل بطاقة بثلاثة خيارات متوازنة (لا خيار صحيح). لا تمس لوحة الصدارة. قابلة للعكس: احذف OPENING_EVENTS من events.js.
const E = (id, bg, headline, narrative, choices) => ({
  id, minMonth: 2, weight: 6, headline, narrative, choices, opening: true,
  when: (s) => s.founder && s.founder.background === bg && s.month <= 9 && !s.flags['done:' + id],
});
const done = (s, id) => { s.flags['done:' + id] = 1; };

export const OPENING_EVENTS = [
  E('open-dropout', 'dropout', 'زميل قديم يعرض عليك وظيفة آمنة',
    'زميلك في الجامعة صار مهندسًا في شركة معروفة. يعرض أن يرشّحك لوظيفة براتب ثابت، ويقول بصراحة إنك تكفي نفسك بالكود وتضيّع نفسك بالمشروع. أنت تعرف أن جيبك فارغ.',
    [
      { label: 'ارفض وأكمل: المشروع أولًا', tags: 'mental↑ cash±', result: 'شكرته وأغلقت الهاتف. الشهر ثقيل، لكن القرار صار واضحًا في رأسك.', apply: (s) => { done(s, 'open-dropout'); return { mental: 4, pmf: 1, cash: -1500 }; } },
      { label: 'خذ عقد استشارة قصيرًا بجانب المشروع', tags: 'cash↑ health↓', result: 'دخل المال لكن الأيام ضاقت. تنام أقل وتدفع الإيجار أسهل.', apply: (s) => { done(s, 'open-dropout'); return { cash: 6000, health: -4, mental: -2 }; } },
      { label: 'اطلب منه مراجعة كودك مقابل عشاء', tags: 'pmf↑ techDebt↓', result: 'قضى ساعتين يقرأ كودك وخرج بخمس ملاحظات موجعة وصحيحة.', apply: (s) => { done(s, 'open-dropout'); return { techDebt: -4, pmf: 1, cash: -300 }; } },
    ]),
  E('open-corporate', 'corporate', 'مديرك السابق يتصل بعرض عمل مشترك',
    'مديرك السابق يعرض عليك عقدًا بحجم لا تحلم به في شهورك الأولى، بشرط أن تبني له نسخة خاصة من منتجك وتؤجل ما يخصك. المال حقيقي والعلاقة قديمة.',
    [
      { label: 'اقبل العقد كاملًا', tags: 'cash↑↑ pmf↓ risk!', result: 'وصل المال وبدأ المشروع الأصلي يتأخر. الفريق يلاحظ أن الاتجاه صار له مالكان.', apply: (s) => { done(s, 'open-corporate'); return { cash: 18000, pmf: -3, mental: -3 }; } },
      { label: 'اقبل جزءًا صغيرًا بشروط مكتوبة', tags: 'cash↑ reputation↑', result: 'تفاوضت على حدود واضحة. أخذت أقل، وبقي المنتج منتجك.', apply: (s) => { done(s, 'open-corporate'); return { cash: 7000, reputation: 2 }; } },
      { label: 'اعتذر واطلب تعريفًا بعميل بدل العقد', tags: 'pmf↑ cash±', result: 'عرّفك بعميل محتمل. لا مال اليوم، لكن بابًا فُتح.', apply: (s) => { done(s, 'open-corporate'); return { pmf: 3, reputation: 1, cash: -500 }; } },
    ]),
  E('open-rich-kid', 'rich-kid', 'العائلة تعرض دعمًا بشروطها',
    'والدك يعرض أن يغطي رواتب الأشهر القادمة. يقول إنه يؤمن بك، لكنه يريد مقعدًا في كل قرار كبير، وأن توظف ابن عمك. المال يسهّل كل شيء، والاستقلال هو الثمن.',
    [
      { label: 'اقبل الدعم بشروطه', tags: 'cash↑ morale↓ risk!', result: 'تنفست الشركة. وأول اجتماع بحضور ابن عمك فهم الفريق من يملك القرار فعلًا.', apply: (s) => { done(s, 'open-rich-kid'); return { cash: 14000, morale: -4, mental: -2 }; } },
      { label: 'اقبل مبلغًا أقل بلا شروط', tags: 'cash↑ mental↑', result: 'قبل بعد جدال. المبلغ أقل والكرامة كاملة.', apply: (s) => { done(s, 'open-rich-kid'); return { cash: 5000, mental: 3, reputation: 1 }; } },
      { label: 'ارفض وأثبت أنك تقدر وحدك', tags: 'mental↑ cash↓', result: 'قلت له شكرًا. صمت قليلًا ثم قال: أتمنى أن تكون محقًا.', apply: (s) => { done(s, 'open-rich-kid'); return { mental: 4, pmf: 1, cash: -1000 }; } },
    ]),
];
