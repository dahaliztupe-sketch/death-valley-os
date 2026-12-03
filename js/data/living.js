// أحداث العالم الحي لمنتصف اللعبة (الأشهر 10-20): تُفتح بها شبكة العلاقات والذاكرة
// عتبات أخف من أحداث الأشهر المتأخرة حتى يراها اللاعب فعلًا. كلها ديناميكية (buildChoices).
import { pairKey, relationOf, founderRelation, tagOf, FOUNDER_ID } from '../engine/relations.js';

const hasMem = (e, tag) => Array.isArray(e.memory) && e.memory.some(x => tagOf(x) === tag);

export const LIVING_EVENTS = [
  {
    id: 'living-anniversary', weight: 3, minMonth: 10, needsStaff: true,
    headline: 'ذكرى سنوية لم يقلها أحد',
    when: (s) => (s.employees || []).some(e => hasMem(e, 'hired-early')),
    buildChoices(state) {
      const emp = (state.employees || []).filter(e => hasMem(e, 'hired-early')).sort((a, b) => (b.months || 0) - (a.months || 0))[0];
      if (!emp) return null;
      const k = pairKey(emp.id, FOUNDER_ID);
      return {
        narrative: `${emp.name} وضع فنجان قهوة على مكتبك بلا مناسبة معلنة، ثم قال وهو يغادر: «اليوم يمر ${emp.months} شهرًا على أول عقد وقّعته معك». لم يطلب شيئًا. من انضم والشركة فكرة في مرآب يرى السنوات وحدها، وينتظر ليرى إن كنت تراها معه.`,
        actors: [emp.id],
        choices: [
          { label: 'احتفل بالفريق كله على نفقتك', result: `عشاء بسيط وكلمة قصيرة عن اليوم الذي آمن فيه ${emp.name} بفكرة لم تكن تملك ما يثبت راتبها. الفريق وجد في القصة مكانه هو الآخر: كل من في الغرفة عرف متى يحين يومه ليُحتفى به.`, apply: (st) => { st.relations = st.relations || {}; st.relations[k] = Math.min(100, (st.relations[k] || 0) + 6); return { cash: -1200, morale: 4 }; } },
          { label: 'اشكره على انفراد بكلمتين صادقتين', result: `قلت له إن الشركة كانت ستموت في شهرها الرابع لولا أنه بقي. لم يعلق، لكنه في الأسبوع التالي علّم المتدرب الجديد أشياء لا يعلمها غيره. الكلمة الصادقة تعمل بلا ميزانية.`, apply: (st) => { st.relations = st.relations || {}; st.relations[k] = Math.min(100, (st.relations[k] || 0) + 10); return { mental: 1 }; } },
          { label: 'أومئ برأسك: الشغل أولًا', result: `أومأت وأنت تقرأ لوحة الأرقام. حمل ${emp.name} فنجانه وعاد لمكتبه. لم يغضب علنًا، لكنه توقف عن ذكر التواريخ، ومعها توقف جزء من شيء أثمن من الراتب.`, apply: (st) => { st.relations = st.relations || {}; st.relations[k] = Math.max(-100, (st.relations[k] || 0) - 8); return { morale: -2 }; } },
        ],
      };
    },
  },
  {
    id: 'living-feud', weight: 3, minMonth: 12, needsStaff: true,
    headline: 'خلاف بين اثنين خرج عن السيطرة',
    when: (s) => {
      const emps = s.employees || [];
      for (let i = 0; i < emps.length; i++) for (let j = i + 1; j < emps.length; j++) {
        if ((s.relations || {})[pairKey(emps[i].id, emps[j].id)] <= -20) return true;
      }
      return false;
    },
    buildChoices(state) {
      const emps = state.employees || [];
      let worst = null;
      for (let i = 0; i < emps.length; i++) for (let j = i + 1; j < emps.length; j++) {
        const r = relationOf(state, emps[i], emps[j]);
        if (r <= -20 && (!worst || r < worst.r)) worst = { a: emps[i], b: emps[j], r };
      }
      if (!worst) return null;
      const { a, b } = worst;
      const k = pairKey(a.id, b.id);
      const bump = (st, d) => { st.relations = st.relations || {}; st.relations[k] = Math.max(-100, Math.min(100, (st.relations[k] || 0) + d)); };
      return {
        narrative: `اجتماع عادي انفجر: ${a.name} و${b.name} توقفا عن الحديث عن المهمة وبدأ يتحدث كل منهما عن الآخر بصيغة الغائب وهو جالس في الغرفة نفسها. الخلاف قديم والفريق صمت كله يعرفه عنهما. عيناك تلتقيان بأعين الكل: ينتظرون هل تتدخل القيادة أم تتفرج.`,
        actors: [a.id, b.id],
        choices: [
          { label: 'اجمعهما واصرخ فيهما معًا', result: `صرخت في الاثنين أمام الجميع. سكتّا، وانتهى الاجتماع سريعًا. تحت الهدوء الجديد لم يتصالحا، لكنهما تعلما أن غرف الاجتماعات ليست حلبة. الفريق سجّل شيئًا آخر: الغضب لغة مسموعة هنا.`, apply: (st) => { bump(st, 6); return { morale: -2, mental: -2 }; } },
          { label: 'توسّط بجلسة قهوة طويلة خارج المكتب', result: `ساعة ونصف من الإنصات أكثر من الكلام. اتضح أن الخلاف بدأ بمهمة نُسبت لمن لم ينجزها قبل أشهر. لم يصيرا صديقين، لكنهما خرجا يتفقان على كيف يختلفان دون أن يوقفا الشغل.`, apply: (st) => { bump(st, 15); return { cash: -300, mental: -2, morale: 2 }; } },
          { label: 'أعد توزيع المهام ليفترقا هندسيًا', result: `رسمت خطًا على اللوحة: هذا لك وهذا لك، والتقاطع صفر. عملت الخطة، وصار الالتزام بدل المواجهة. لكن حل الخلاف بالعزل له ثمن: خريطتان للمنتج لا تلتقيان إلا عندك أنت.`, apply: (st) => { bump(st, 6); return { techDebt: 1, morale: 1 }; } },
        ],
      };
    },
  },
  {
    id: 'living-mirror', weight: 2, minMonth: 14, needsStaff: true,
    headline: 'أسلوبك يعود إليك من غيرك',
    when: (s) => {
      const f = s.founder && Array.isArray(s.founder.memory) ? s.founder.memory : [];
      return (s.employees || []).length >= 2 && (f.some(x => tagOf(x) === 'led-harsh') || f.some(x => tagOf(x) === 'led-honor'));
    },
    buildChoices(state) {
      const f = (state.founder && Array.isArray(state.founder.memory)) ? state.founder.memory : [];
      const harsh = f.some(x => tagOf(x) === 'led-harsh');
      const emps = state.employees || [];
      const senior = [...emps].sort((x, y) => founderRelation(state, y) - founderRelation(state, x))[0];
      if (!senior || emps.length < 2) return null;
      const junior = emps.find(e => e.id !== senior.id);
      const jk = pairKey(junior.id, FOUNDER_ID);
      if (harsh) {
        return {
          narrative: `سمعتها من الممر: ${senior.name} يعاتب ${junior.name} بنبرتك أنت، نفس العبارات التي استخدمتها يوم العاصفة، حرفيًا تقريبًا. ${junior.name} صامت ويحدق في الشاشة. الموظفون لا يقلدون ما تقوله في الخطب؛ يقلدون ما فعلته حين ضاقت الأمور.`,
          actors: [senior.id, junior.id],
          choices: [
            { label: 'صحّح المسار علنًا', result: `دخلت الغرفة وقلت أمام الجميع إن الطريقة التي اعتمدتها يومها كانت خطأك أنت لا درسًا يُستنسخ. نظر إليك ${senior.name} طويلًا ثم أومأ. ${junior.name} رفع رأسه أخيرًا عن الشاشة.`, apply: (st) => { st.relations = st.relations || {}; st.relations[jk] = Math.min(100, (st.relations[jk] || 0) + 10); return { morale: 2, mental: -1 }; } },
            { label: 'دعهم يتعلمون من بعضهم', result: `لم تتدخل. بعد أيام لاحظت ${senior.name} يعتذر ل${junior.name} بطريقته. أدركت أن الفريق يمتلك مناعة ذاتية حين لا تستعجل حمايته.`, apply: () => ({ morale: 1, mental: 1 }) },
            { label: 'أيّد الأسلوب: النتائج تبرر', result: `قلت ل${senior.name} على انفراد إن الحسم مطلوب ولا داعي للاعتذار عنه. من يومها صارت النبرة الجافة مسموعة في الممرات. ${junior.name} بدأ يراجع عمله سرًا قبل مشاركته، وبدأ الخوف يحل محل النقاش.`, apply: (st) => { st.relations = st.relations || {}; st.relations[jk] = Math.max(-100, (st.relations[jk] || 0) - 12); return { morale: -3, pmf: 1 }; } },
          ],
        };
      }
      return {
        narrative: `في أزمة المنتج الأخيرة لاحظت ${senior.name} يقف مع ${junior.name} ساعتين إضافيتين دون أن يطلب أحد، ثم سمعته يقول له: «هكذا يفعل المؤسس معنا». تقليدك الأفضل عاد إليك. يمكن أن يمر كأمر عادي، أو يتحول إلى ثقافة تُروى للجدد.`,
        actors: [senior.id, junior.id],
        choices: [
          { label: 'كافئه علنًا وسمِّ الفعل باسمه', result: `في اجتماع الجمعة قلت إن ما فعله ${senior.name} هو الشركة كما تحلم بها. صفّق الفريق، و${senior.name} ابتسم ابتسامة صغيرة، و${junior.name} كتب في يومياته جملة سيحملها معه إلى شركته الأولى يومًا.`, apply: (st) => { st.relations[pairKey(senior.id, FOUNDER_ID)] = Math.min(100, (st.relations[pairKey(senior.id, FOUNDER_ID)] || 0) + 8); return { cash: -500, morale: 3 }; } },
          { label: 'سجّلها سياسة معلنة للشركة', result: `أضفت سطرًا في وثيقة الثقافة: «نقف مع من يحتاج وقوفًا قبل أن يطلب». السياسات لا تصنع الثقافة، لكنها تمنعها من أن تموت موتًا هادئًا حين تنشغل.`, apply: () => ({ morale: 2, reputation: 1 }) },
          { label: 'لا ترفع سقف التوقعات', result: `تركته يمر. لاحظ ${senior.name} أنك لاحظت وأنك لم تعلق. لن يتوقف عن فعلها، لكنه سيفعلها بلا حماس التوثيق، وقد لا يذكرها لمن يأتي بعده.`, apply: () => ({ morale: -1, mental: 1 }) },
        ],
      };
    },
  },
];
