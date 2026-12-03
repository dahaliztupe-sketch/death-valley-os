// أحداث العالم الحي لمنتصف اللعبة (الأشهر 10-20): تُفتح بها شبكة العلاقات والذاكرة
// عتبات أخف من أحداث الأشهر المتأخرة حتى يراها اللاعب فعلًا. كلها ديناميكية (buildChoices).
import { pairKey, relationOf, founderRelation, tagOf, remember, rememberFounder, onFireWitness, onQuitEcho, FOUNDER_ID } from '../engine/relations.js';
import { computeRunway } from '../engine/state.js';
import { rivalIdentity } from './rivals.js';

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
  {
    id: 'living-side-project', weight: 2, minMonth: 12, needsStaff: true,
    headline: 'أحدهم يبني شيئًا بعد الدوام',
    when: (s) => (s.employees || []).some(e => hasMem(e, 'big-win') || (e.skill || 0) >= 7),
    buildChoices(state) {
      const emps = state.employees || [];
      const emp = emps.filter(e => hasMem(e, 'big-win')).sort((a, b) => (b.skill || 0) - (a.skill || 0))[0]
        || [...emps].sort((a, b) => (b.skill || 0) - (a.skill || 0))[0];
      if (!emp) return null;
      const k = pairKey(emp.id, FOUNDER_ID);
      const bump = (st, d) => { st.relations = st.relations || {}; st.relations[k] = Math.max(-100, Math.min(100, (st.relations[k] || 0) + d)); };
      return {
        narrative: `لاحظت أن ${emp.name} يغلق نافذة كلما اقتربت من شاشته. لم تسأل، لكن الشائعة وصلتك: يبني أداة صغيرة بعد الدوام، شيء يخص سوقكم نفسه. ليس سرًا يُخفى بعناية؛ هو اختبار صامت: هل تكون هذه الشركة مكانًا يكبر فيه أم مكانًا يكبر خارجه؟`,
        actors: [emp.id],
        choices: [
          { label: 'دعه يبنيها وقل له ذلك علنًا', result: `قلت أمام الفريق إن ${emp.name} يبني شيئًا خاصًا به وإن هذا لا يزعجك ما دام شغله هنا باقيًا شغلًا يفتخر به. ارتخت ملامحه. بعد أسبوع عرض عليك الأداة قبل أحد: ليست منافسة، بل إضافة صغيرة كان منتجك ينقصها.`, apply: (st) => { bump(st, 8); remember(emp, 'trusted-with-freedom', st.month); rememberFounder(st, 'backed-initiative'); return { morale: 2, pmf: 1 }; } },
          { label: 'تبنَّها تجربة رسمية بـ20% من وقته', result: `حولت الهمس إلى مشروع باسم مؤقت وميزانية رمزية. ${emp.name} عمل عليها بحماس من يبني شركته، لكن داخل شركتك. التجربة قد تفشل، وقد تكون النسخة القادمة من منتجك؛ في الحالتين تعلّمت بأرخص ثمن ممكن.`, apply: (st) => { bump(st, 5); remember(emp, 'idea-adopted', st.month); rememberFounder(st, 'backed-initiative'); return { cash: -800, pmf: 2, techDebt: 1 }; } },
          { label: 'أغلق الموضوع: العقد عقد كامل', result: `قلتها واضحة: من يعمل هنا يعمل هنا فقط. أغلق ${emp.name} النافذة ولم يفتحها مجددًا، لا بعد الدوام ولا في رأسه. المشروع مات في مهده، ومعه جزء من الشيء الذي جعله يستحق التوظيف أصلًا.`, apply: (st) => { bump(st, -10); remember(emp, 'idea-killed', st.month); rememberFounder(st, 'killed-initiative'); return { morale: -2, pmf: -1 }; } },
        ],
      };
    },
  },
  {
    id: 'living-mentor-ask', weight: 2, minMonth: 12, needsStaff: true,
    headline: 'الأحدث في الفريق يطلب مرشدًا',
    when: (s) => (s.employees || []).length >= 2,
    buildChoices(state) {
      const emps = state.employees || [];
      if (emps.length < 2) return null;
      const senior = [...emps].sort((a, b) => founderRelation(state, b) - founderRelation(state, a))[0];
      const junior = [...emps].filter(e => e.id !== senior.id).sort((a, b) => (a.months || 0) - (b.months || 0))[0];
      if (!senior || !junior) return null;
      const jk = pairKey(junior.id, FOUNDER_ID), pk = pairKey(junior.id, senior.id);
      const bump = (st, key, d) => { st.relations = st.relations || {}; st.relations[key] = Math.max(-100, Math.min(100, (st.relations[key] || 0) + d)); };
      return {
        narrative: `طرق ${junior.name} باب مكتبك بسؤال لم يتدرب عليه: «هل يمكن أن يكون ${senior.name} مرشدي؟ أسألك أولًا لأني لا أريد أن أضعه في حرج». سؤال صغير في ظاهره، وفي باطنه يقرر هل تصبح شركتك مكانًا تنقل فيه الخبرة يدًا بيد، أم مكانًا يتعلم فيه كل وحده ويرحل بما تعلم.`,
        actors: [junior.id, senior.id],
        choices: [
          { label: 'شجّعها بلا رسميات ولا أوراق', result: `قلت ل${junior.name} أن السؤال نفسه علامة نضج، وقلت ل${senior.name} إن اختياره له شرف. بلا برنامج ولا مكافآت: قهوة أسبوعية بينهما صارت عادة، والأسئلة التي كانت تضيع في الخوف صارت تُسأل.`, apply: (st) => { bump(st, pk, 8); bump(st, jk, 5); remember(junior, 'was-mentored', st.month); remember(senior, 'mentored-someone', st.month); return { morale: 1 }; } },
          { label: 'رسمّها: برنامج إرشاد بمكافأة رمزية', result: `كتبت صفحة واحدة: ساعتان أسبوعيًا، أهداف واضحة، ومكافأة صغيرة للمرشد. ${senior.name} شعر أن وقته مُقدَّر بصدق، و${junior.name} بدأ يكبر بسرعة تفاجئك. الترتيب الصغير حوّل نية طيبة إلى مؤسسة.`, apply: (st) => { bump(st, pk, 6); bump(st, jk, 6); remember(junior, 'was-mentored', st.month); remember(senior, 'mentored-someone', st.month); junior.skill = Math.min(9, (junior.skill || 1) + 1); return { cash: -600, morale: 2 }; } },
          { label: 'كلهم يتعلمون وحدهم هنا', result: `قلت إن الشركة الناشئة ليست مدرسة وإن من يريد النمو يفتح التوثيق. أغلق ${junior.name} الباب كما طرقه، وتوقف عن طرح الأسئلة التي لا يعرف ثمنها. ${senior.name} سمع بالقصة وسجلها في دفتر الحسابات الصامت.`, apply: (st) => { bump(st, jk, -8); bump(st, pk, -3); return { morale: -2 }; } },
        ],
      };
    },
  },
  {
    id: 'living-exit-whisper', weight: 1, minMonth: 16, needsStaff: true,
    headline: 'همسة: أحدهم يقابل شركات أخرى',
    when: (s) => (s.employees || []).some(e => founderRelation(s, e) <= 15),
    buildChoices(state) {
      const emps = state.employees || [];
      const emp = [...emps].sort((a, b) => founderRelation(state, a) - founderRelation(state, b))[0];
      if (!emp || founderRelation(state, emp) > 15) return null;
      const k = pairKey(emp.id, FOUNDER_ID);
      const bump = (st, d) => { st.relations = st.relations || {}; st.relations[k] = Math.max(-100, Math.min(100, (st.relations[k] || 0) + d)); };
      return {
        narrative: `وصلتك الهمسة من صديق مشترك: ${emp.name} حدّث ملفه وقابل شركة أخرى مرتين. لم يقل لك شيئًا. أنت تعرف أن الولاء هنا لم يُبنَ كما يجب، وهو يعرف أنك لو كنت مكانه لفكرت مثله. السؤال ليس هل يرحل؛ السؤال هل تفعل شيئًا قبل أن يصلك الخبر رسميًا.`,
        actors: [emp.id],
        choices: [
          { label: 'واجهه بصدق: اسأله ما الذي فقده هنا', result: `جلستما ساعة كاملة. قلت إنك سمعت ولم تأتِ لتعاتب بل لتفهم. تكلم عن وعدٍ قديم لم يتحقق ودور صار أضيق منه. لم تَعِد بشيء لا تستطيعه، لكنك غيّرت ما يمكن تغييره هذا الشهر. بقي، والحديث فعل ما لم تفعله زيادة راتب.`, apply: (st) => { bump(st, 14); emp.loyalty = Math.min(100, (emp.loyalty || 50) + 10); remember(emp, 'heard-and-stayed', st.month); return { mental: -1 }; } },
          { label: 'جهّز بديلًا بهدوء ولا تواجهه', result: `بدأت تدوين ما يعرفه وحده وتوسيع مهام من حوله بلا إعلان. إن بقي كسبت فريقًا أوسع، وإن رحل لن يكون الرحيل زلزالًا. لكن ${emp.name} لاحظ التحركات الصغيرة، وفهم أنك تعرف، وصار بينكما صمتٌ يعرف كلٌّ منكما سببه.`, apply: (st) => { bump(st, -2); return { mental: -1, morale: 1 }; } },
          { label: 'سرّحه اليوم قبل أن يستقيل على مزاجه', result: `أنهيت العقد قبل أن ينهيه هو. برّرتها لنفسك: لا مكان لنصف قلب في فريق صغير. الفريق سمع الخبر صامتًا، وكل واحد فيهم سأل نفسه السؤال نفسه: هل يُطرد من يبحث عن مستقبله هنا؟`, apply: (st) => { st.employees = st.employees.filter(x => x.id !== emp.id); onFireWitness(st); return { morale: -3, reputation: -1 }; } },
        ],
      };
    },
  },
  {
    id: 'living-rival-echo', weight: 2, minMonth: 16,
    headline: 'المنافس الذي كلمته يرد الخطوة',
    when: (s) => (s.rivals || []).some(r => (r.relation || 0) >= 35),
    buildChoices(state) {
      const warm = [...(state.rivals || [])].filter(r => (r.relation || 0) >= 35).sort((a, b) => (b.relation || 0) - (a.relation || 0))[0];
      if (!warm) return null;
      const back = (fn) => (st) => { const r = (st.rivals || []).find(x => x.id === warm.id); if (r) fn(r); };
      const fnd = rivalIdentity(warm).founder || 'مؤسس';
      // المنافس العنيد الذي لم يعمق العلاقة بعد قد يرد بفخ: العدائية المرتفعة + دفء سطحي = كمين
      const trap = (warm.aggression || 0.5) >= 0.75 && (warm.relation || 0) < 50;
      if (trap) {
        return {
          rivalId: warm.id,
          narrative: `ردّ ${fnd}، مؤسس «${warm.name}»، على انفتاحك بعرض يلمع: ظهور مشترك في أكبر بودكاست تقني في المنطقة، «لنريهم أن المنافسة عندنا نظيفة». الكلام جميل والتوقيت مثالي. لكن مصدرًا قريبًا من فريقه همس لك أنهم جهزوا أسئلة عن أرقامك تحديدًا. العرض قد يكون جسرًا، وقد يكون منصة لاستجوابك أمام الجمهور.`,
          choices: [
            { label: 'اقبل الظهور المشترك', result: `قبلت. في الحلقة انقلب الحديث: أسئلة مفصلة عن خسائرك ورواتب فريقك، ومونتاج اقتطع إجاباتك من سياقها. خرجت أضعف مما دخلت، و«${warm.name}» خرج بطل الحلقة. القهوة التي جمعتكما كانت جزءًا من الإعداد، لا من المصالحة.`, apply: (st) => { back(r => { r.relation = Math.max(-100, (r.relation || 0) - 20); r.truceMonths = 0; })(st); return { reputation: -4, mental: -3 }; } },
            { label: 'اشترط قائمة المحاور مسبقًا', result: `طلبت قائمة الأسئلة قبل التصوير. جاءك رد طويل عن «العفوية الصحفية»، ثم صمت تام. لم يُعد الكرة. عرفت أن حدسك كان صحيحًا، وعرف هو أنك لست صيدًا سهلًا.`, apply: (st) => { back(r => { r.relation = Math.max(-100, (r.relation || 0) - 5); })(st); return { mental: -1 }; } },
          ],
        };
      }
      return {
        rivalId: warm.id,
        narrative: `ردّ ${fnd}، مؤسس «${warm.name}»، على انفتاحك بما لم تتوقعه: اقتراح ظهور مشترك في بودكاست تقني مشهور، «لنريهم أن المنافسة عندنا نظيفة». لا فخاخ ظاهرة؛ نفس النبرة التي سمعتها على القهوة. السوق كله سيسمعكما معًا، والمشهد وحده خبر.`,
        choices: [
          { label: 'اقبل وقدّم نفسك كما أنت', result: `سجلتما الحلقة بلا أقنعة: اعترفت بخطأين كبيرين وضحكت على نفسك قبل أن يضحك أحد. الحلقة انتشرت، والناس أحبت مؤسسًا لا يمثل القوة. «${warm.name}» ودّعك بمصافحة أطول من المعتاد.`, apply: (st) => { back(r => { r.relation = Math.min(100, (r.relation || 0) + 10); })(st); return { reputation: 4, mental: 1 }; } },
          { label: 'اقترح بدلًا منه تبادل إحالات العملاء', result: `قلت إن الأضواء لا تناسبك الآن، وعرضت الأنفع: عملاؤك الصغار الذين لا تخدمهم يذهبون إليه، وعملاؤه خارج تخصصه يأتون إليك. اتفاق هادئ بلا كاميرات، والأرقام بدأت تتحرك من الشهر الأول.`, apply: (st) => { back(r => { r.relation = Math.min(100, (r.relation || 0) + 6); })(st); return { mrr: 220, reputation: 1 }; } },
          { label: 'اعتذر بلباقة وأبقِ المسافة', result: `شكرته وقلت إن الوقت غير مناسب للأضواء. تقبّلها بروح طيبة، لكن الباب الذي فتحه ظل مواربًا لا مفتوحًا.`, apply: (st) => { back(r => { r.relation = Math.max(-100, (r.relation || 0) - 3); })(st); return {}; } },
        ],
      };
    },
  },
  {
    id: 'living-defector', weight: 3, minMonth: 6,
    headline: 'وجه مألوف في معسكر المنافس',
    when: (s) => (s.defectors || []).some(d => !d.faced && (s.month - d.month) >= 3 && (s.rivals || []).some(r => r.id === d.rivalId)),
    buildChoices(state) {
      const d = (state.defectors || []).filter(x => !x.faced).sort((a, b) => a.month - b.month)[0];
      if (!d) return null;
      const rv = (state.rivals || []).find(r => r.id === d.rivalId);
      if (!rv) return null;
      const markFaced = (st) => { const dd = (st.defectors || []).find(x => x.id === d.id); if (dd) dd.faced = 1; };
      const tfem = !!(d.face && d.face.female);
      return {
        rivalId: rv.id,
        defector: { name: d.name, face: d.face },
        narrative: `في مؤتمر المطورين ${tfem ? 'صعدت' : 'صعد'} ${d.name} إلى المنصة ${tfem ? 'مقدِّمةً' : 'مقدِّمًا'} ميزة «${rv.name}» الجديدة — وقلبك سبقك إلى التعرف عليها: بنيتك نفسها، وأولوياتك نفسها، بيدٍ تعرف أين توجعك لأنها هي من رقّع تلك الجروح عندك. بعد العرض ${tfem ? 'اقتربت منك وقالت' : 'اقترب منك وقال'}: «لا ضغينة. هنا فقط يُدفع مقابل ما كنت أقدمه لك شبه مجانًا.»`,
        choices: [
          { label: `${tfem ? 'هنّئها' : 'هنّئه'} بصدق وامضِ لطريقك`, result: `${tfem ? 'صافحتها' : 'صافحته'} بلا تكلف: «النجاح لك أينما كنت». ارتاح صدرك من خصومة لم تكن لتنفعك، ووصل الخبر لفريقك فارتاحوا هم أيضًا: رحيل الناس عن شركتك لا يعني الحرب.`, apply: (st) => { markFaced(st); rememberFounder(st, 'faced-defector'); return { reputation: 2, mental: 1 }; } },
          { label: `اطمئن: ${tfem ? 'معرفتها' : 'معرفته'} بك صارت قديمة`, result: `عدت لأرشيفك: كل ما ${tfem ? 'تعرفه' : 'يعرفه'} ${d.name} عن منتجك تجاوزته بإصدارين كاملين. «${rv.name}» تبني سلاحًا لحرب الأمس، وأنت في حرب أخرى. طمأنت فريقك بالأرقام لا بالكلام.`, apply: (st) => { markFaced(st); rememberFounder(st, 'faced-defector'); return { pmf: 2, morale: 1 }; } },
          { label: `${tfem ? 'حذّرها' : 'حذّره'} قانونيًا من أسرارك المهنية`, result: `بعث محاميك رسالة تذكير ببند السرية. تأخر إطلاقهم أسابيع وأنت تعدّل ما ${tfem ? 'تعرفه' : 'يعرفه'} أصلًا، لكن القصة تسربت: مؤسس يطارد موظفًا سابقًا بالمحامين. ${d.name} ${tfem ? 'صارت بطلة' : 'صار بطل'} رواية «${rv.name}»، وأنت شرطيها.`, apply: (st) => { markFaced(st); const r = (st.rivals || []).find(x => x.id === d.rivalId); if (r) { r.pmf = Math.max(0, r.pmf - 3); r.relation = Math.max(-100, (r.relation || 0) - 10); } rememberFounder(st, 'faced-defector'); return { reputation: -2, mental: -2 }; } },
        ],
      };
    },
  },
  {
    id: 'living-defector-poach', weight: 3, minMonth: 10, needsStaff: true,
    headline: 'المنشق يتصل بأحد فريقك',
    when: (s) => (s.employees || []).length >= 2 && (s.defectors || []).some(d => d.faced && (s.month - d.month) >= 3 && (s.rivals || []).some(r => r.id === d.rivalId)),
    buildChoices(state) {
      const d = (state.defectors || []).filter(x => x.faced && (state.month - x.month) >= 3 && (state.rivals || []).some(r => r.id === x.rivalId)).sort((a, b) => a.month - b.month)[0];
      if (!d) return null;
      const rv = (state.rivals || []).find(r => r.id === d.rivalId);
      const emp = [...(state.employees || [])].sort((a, b) => (a.loyalty || 50) - (b.loyalty || 50))[0];
      if (!rv || !emp) return null;
      const dfem = !!(d.face && d.face.female); const efem = !!(emp.face && emp.face.female);
      const k = pairKey(emp.id, FOUNDER_ID);
      const bump = (st, dd) => { st.relations = st.relations || {}; st.relations[k] = Math.max(-100, Math.min(100, (st.relations[k] || 0) + dd)); };
      const willStay = (emp.loyalty || 50) >= 55;
      const leave = (st) => {
        st.employees = (st.employees || []).filter(x => x.id !== emp.id);
        st.defectors = (Array.isArray(st.defectors) ? st.defectors : []).concat({ id: emp.id, name: emp.name, face: emp.face, role: emp.role, female: efem, salary: emp.salary, skill: emp.skill, trait: emp.trait, rivalId: rv.id, month: st.month, faced: 0 }).slice(-5);
        const r = (st.rivals || []).find(x => x.id === rv.id); if (r) r.pmf = Math.min(95, r.pmf + 2);
        onQuitEcho(st, emp);
      };
      return {
        rivalId: rv.id,
        defector: { name: d.name, face: d.face },
        narrative: `${emp.name} ${efem ? 'طرقت' : 'طرق'} باب مكتبك آخر اليوم و${efem ? 'أغلقت' : 'أغلق'} الباب خلف${efem ? 'ها' : 'ه'} بحرص، ثم ${efem ? 'قالت' : 'قال'} بلا مقدمات: «${d.name} ${dfem ? 'اتصلت' : 'اتصل'} بي من «${rv.name}» و${dfem ? 'عرضت' : 'عرض'} عليّ راتبًا ونصفه ودورًا أكبر. لم أقبل ولم أرفض؛ أردت أن تسمعها مني لا من الشريط الإخباري.» ثم ${efem ? 'جلست' : 'جلس'} صامت${efem ? 'ة' : ''} ينتظر ما ستقوله.`,
        choices: [
          willStay
            ? { label: `احكِ ${efem ? 'لها' : 'له'} الحقيقة كاملة ودع${efem ? 'ها' : 'ه'} يختار`, result: `قلت ما عندك كله: أين تقف الشركة، وما الذي تستطيع أن تعد به بصدق، وما الذي لن تعد به أبدًا. استمع ${emp.name} طويلًا ثم ${efem ? 'قالت' : 'قال'}: «راتب ونصف لا يشتري أن أبني شيئًا أعرف اسمه.» بقي، وعرف فريقك أن الصراحة هنا ليست ضعفًا.`, apply: (st) => { bump(st, 10); remember(emp, 'chose-you-over-money', st.month); return { morale: 2, mental: -1 }; } }
            : { label: `احكِ ${efem ? 'لها' : 'له'} الحقيقة كاملة ودع${efem ? 'ها' : 'ه'} يختار`, result: `قلت ما عندك كله: أين تقف الشركة، وما الذي تستطيع أن تعد به بصدق. لكن الأرقام كانت أقسى من الكلام. بعد يومين سلّمك ${emp.name} حاسوب${efem ? 'ها' : 'ه'} وشكرك بلا مرارة. خسرت${efem ? 'ها' : 'ه'} إلى «${rv.name}»، ومع${efem ? 'ها' : 'ه'} صفحة أخرى من دفترك، لكن${efem ? 'ها' : 'ه'} ${efem ? 'خرجت' : 'خرج'} وه${efem ? 'ي' : 'و'} يحترمك — وهذا وحده ما بقي لك من${efem ? 'ها' : 'ه'}.`, apply: (st) => { leave(st); return { morale: -1, reputation: -1, pmf: -2 }; } },
          { label: 'طابق العرض: علاوة وترقية فورية', result: `كتبت العرض الجديد على ورقة واحدة: راتب يطابق عرضهم، ولقب جديد، ومشروع ${efem ? 'تقوده' : 'يقوده'} ${emp.name}. ابتسم ابتسامة من حصل على ما أراد دون أن يغادر. التكلفة ستظهر في كشف الرواتب كل شهر، لكن البديل كان أغلى: أن يبني عليك بما ${efem ? 'تعرفه' : 'يعرفه'} عنك.`, apply: (st) => { bump(st, 6); emp.loyalty = Math.min(100, (emp.loyalty || 50) + 12); remember(emp, 'worth-matched', st.month); return { cash: -4500, morale: 1 }; } },
          { label: 'أغلق الباب: من يفاوض برحيله لا يُشترى', result: `قلتها باردة: لا تفاوض تحت سقف التهديد. بقي ${emp.name} — لم ${efem ? 'تكن' : 'يكن'} ${efem ? 'قررت' : 'قرر'} أصلًا — لكن شيئًا في طريقة عمل${efem ? 'ها' : 'ه'} تغيّر: صار يحسب خطواته ويحفظ رأيه. وفريقك قرأ الرسالة كلها: الصراحة هنا يُدفع ثمنها.`, apply: (st) => { bump(st, -8); emp.loyalty = Math.max(0, (emp.loyalty || 50) - 6); remember(emp, 'honesty-punished', st.month); return { morale: -2, mental: -1 }; } },
        ],
      };
    },
  },
  {
    id: 'living-defector-return', weight: 2, minMonth: 12,
    headline: 'المنشق يطرق بابك من جديد',
    when: (s) => (s.defectors || []).some(d => d.faced && !d.returned && (s.month - d.month) >= 8 && (s.rivals || []).some(r => r.id === d.rivalId)),
    buildChoices(state) {
      const d = (state.defectors || []).filter(x => x.faced && !x.returned && (state.month - x.month) >= 8 && (state.rivals || []).some(r => r.id === x.rivalId)).sort((a, b) => a.month - b.month)[0];
      if (!d) return null;
      const rv = (state.rivals || []).find(r => r.id === d.rivalId);
      if (!rv) return null;
      const dfem = !!(d.face && d.face.female);
      const markReturned = (st, v) => { const dd = (st.defectors || []).find(x => x.id === d.id); if (dd) dd.returned = v; };
      return {
        rivalId: rv.id,
        defector: { name: d.name, face: d.face },
        narrative: `${d.name} ${dfem ? 'وقفت' : 'وقف'} أمام مكتبك بلا موعد. الشهور في «${rv.name}» ${dfem ? 'علّمتها' : 'علّمته'} أن الراتب الأعلى لا يعني بالضرورة عملًا أصدق: مشروعان أُلغيا تحته، ووعود الترقية تبخرت مع أول جولة تقشف. ${dfem ? 'قالت' : 'قال'} وه${dfem ? 'ي' : 'و'} ${dfem ? 'تنظر' : 'ينظر'} إلى الأرض: «أعرف أن لا حق لي في الطلب. إن كان لي مكان هنا، فسأعود بشروطك أنت، كلها.»`,
        choices: [
          { label: `${dfem ? 'أعدها' : 'أعده'} بشروط واضحة وعقد جديد`, result: `كتبت الشروط بصوت عالٍ أمامه: راتب أقل من راتبه القديم لستة أشهر، ولا وعود استثنائية. وافق وهو يعرف أن الثقة تُبنى من الصفر. عودته علّمت الفريق درسين دفعة واحدة: الخروج ممكن، والعودة ممكنة، والمكان الذي يستحق البقاء لا يخاف من أيهما.`, apply: (st) => {
            markReturned(st, 1);
            st.defectors = (st.defectors || []).filter(x => x.id !== d.id);
            const emp = { id: d.id, name: d.name, female: dfem, role: d.role || 'engineer', trait: d.trait || 'team-glue', salary: Math.round((d.salary || 1500) * 0.85), skill: d.skill || 5, loyalty: 45, stress: 30, ego: 40, months: 0, face: d.face, memory: [] };
            remember(emp, 'returned-defector', st.month);
            st.employees = (st.employees || []).concat(emp);
            const r = (st.rivals || []).find(x => x.id === d.rivalId); if (r) r.pmf = Math.max(0, r.pmf - 2);
            return { morale: 2 };
          } },
          { label: 'اشكره واعتذر: الباب أُغلق بهدوء', result: `قلت ${dfem ? 'لها' : 'له'} إنك لا تحمل ضغينة، لكن الفريق الذي بقي دفع ثمن الرحيل مرة، ولن تطلب منهم دفعه مرة أخرى. تصافحتما كمحترفين. ${dfem ? 'خرجت' : 'خرج'} من مكتبك باحترام، و${dfem ? 'ستروي' : 'سيروي'} في السوق أنك قاسٍ لكن عادل — وهي سمعة لا تُشترى.`, apply: (st) => { markReturned(st, 2); return { reputation: 1, mental: 1 }; } },
          { label: 'أجب ببرود: العاصفة كشفت الجميع', result: `قلتها بلا التفاف: من ترك السفينة في العاصفة لا يعود عندما يصفو البحر. ${dfem ? 'خرجت' : 'خرج'} صامت${dfem ? 'ة' : ''}، والخبر وصل إلى «${rv.name}» قبل مساء اليوم نفسه، ووصل معه انطباع واحد عنك: مؤسس لا ينسى. قسوتك ردعت مترددين آخرين كانوا يفكرون في القفز، وأغلقت بابًا ربما احتجته يومًا.`, apply: (st) => { markReturned(st, 2); const r = (st.rivals || []).find(x => x.id === d.rivalId); if (r) r.relation = Math.max(-100, (r.relation || 0) - 5); return { reputation: -1, morale: -1 }; } },
        ],
      };
    },
  },
  {
    id: 'living-defector-shield', weight: 2, minMonth: 13, needsStaff: true,
    headline: 'العائد يفتح دفتر الاصطياد',
    when: (s) => (s.employees || []).some(e => hasMem(e, 'returned-defector')) && !((s.flags || {}).poachShieldMonths > 0),
    buildChoices(state) {
      const emp = (state.employees || []).filter(e => hasMem(e, 'returned-defector'))[0];
      if (!emp) return null;
      const efem = !!(emp.face && emp.face.female);
      const empNow = (st) => (st.employees || []).find(x => x.id === emp.id);
      return {
        actors: [{ id: emp.id }],
        narrative: `طلب ${emp.name} ساعة مع الفريق كله، بلا حضورك. ${efem ? 'روت' : 'روى'} لهم من الداخل كيف تُصاغ عروض الاصطياد: راتب مضخم في السنة الأولى، منصب بلا صلاحيات، ثم تهميش بطيء حتى تستقيل وحدك. خرج الفريق من الاجتماع وقد صار العرض القادم من أي منافس مقروءًا قبل أن يصل.`,
        choices: [
          { label: 'اشكره أمام الجميع على شجاعته', result: `قلتها في اجتماع الفريق: من عاد ليحذّركم من طريق مشى فيه بنفسه يستحق التقدير لا الحذر. ${efem ? 'ابتسمت' : 'ابتسم'} للمرة الأولى منذ عودته بلا اعتذار في عينيه. درسه سيحمي الفريق شهورًا.`, apply: (st) => { st.flags.poachShieldMonths = 6; const e = empNow(st); if (e) e.loyalty = Math.min(100, e.loyalty + 10); return { morale: 2 }; } },
          { label: 'حوّل كلامه إلى دليل مكتوب لكل موظف جديد', result: `دفعت ثمن أسبوع عمل كي يكتب ${emp.name} ما قاله: صفحات قليلة بلا أسماء، تُقرأ في اليوم الأول لكل منضم. الورق أثقل من الكلمة؛ حتى لو خرج ${efem ? 'هي' : 'هو'} يومًا، سيبقى الدليل يحمي من لم يسمعه.`, apply: (st) => { st.flags.poachShieldMonths = 9; return { cash: -800, morale: 1 }; } },
          { label: 'لا تصنع منه قدوة؛ الولاء يُشترى بالرواتب لا القصص', result: `تركت الورشة تمضي لكنك لم تصفق لها. رسالتك للفريق كانت واضحة: من غادر مرة يبقى في نظرك غادرًا. الفريق تعلّم نصف الدرس، وتعلّم ${emp.name} الدرس الآخر: بعض الجروح لا يداويها الاعتذار ولا الوقت.`, apply: (st) => { st.flags.poachShieldMonths = 3; const e = empNow(st); if (e) e.loyalty = Math.max(0, e.loyalty - 10); return { morale: -1 }; } },
        ],
      };
    },
  },
  {
    id: 'living-rival-playbook', weight: 2, minMonth: 10,
    headline: 'المنافس يبيع بكلماتك',
    when: (s) => (s.defectors || []).some(d => (s.rivals || []).some(r => r.id === d.rivalId)) && s.pmf > 40,
    buildChoices(state) {
      const d = (state.defectors || []).filter(x => (state.rivals || []).some(r => r.id === x.rivalId)).sort((a, b) => b.month - a.month)[0];
      if (!d) return null;
      const rv = (state.rivals || []).find(r => r.id === d.rivalId);
      if (!rv) return null;
      const dfem = !!(d.face && d.face.female);
      return {
        rivalId: rv.id,
        defector: { name: d.name, face: d.face },
        narrative: `أطلقت «${rv.name}» حملتها الجديدة، والسوق كله رأى ما رأيتَه أنت: عرضهم يبيع بالتسلسل نفسه الذي علّمتَ به السوق أن تسمعك، حتى الأمثلة. ${d.name} لم ${dfem ? 'تسرق' : 'يسرق'} كودًا؛ ${dfem ? 'أخذت' : 'أخذ'} مع${dfem ? 'ها' : 'ه'} شيئًا أثمن: دفتر حكايتك.`,
        choices: [
          { label: 'أصدر الجيل التالي واجعل نسختهم أثرًا', result: `أحرقت خارطة الطريق القديمة وكتبت واحدة أقصر وأقسى: الشيء الذي يجعل نسختهم قديمة قبل أن تكتمل. ثلاثة أسابيع من العمل المضغوط كلفتك مالًا وديونًا تقنية، لكنها أعادت السوق إلى سؤاله الصحيح: ماذا عندك أنت لا عندهم.`, apply: (st) => { return { cash: -3000, techDebt: 4, pmf: 3, morale: 1 }; } },
          { label: 'بِع الفئة لا الميزة: غيّر الحكاية', result: `لم تطارد النسخة ميزة بميزة؛ كتبت عن الفئة نفسها: لماذا وُجد هذا النوع من الأدوات، ومن يفهم مستخدميه حقًا. المقارنة صارت بين مؤسس يعيش المشكلة وشركة تنسخ واجهتها، وهي مقارنة لا تستطيع «${rv.name}» الفوز بها.`, apply: (st) => { return { cash: -1500, reputation: 2, pmf: 1 }; } },
          { label: 'سرّب للصحافة من أين أتوا بالفكرة', result: `قصة التسريب انتشرت يومين ثم ماتت، وما بقي هو الانطباع: مؤسس يشتكي بدل أن يبني. «${rv.name}» خسرت قليلًا من بريقها، وأنت خسرت أكثر: ثقة صحفيين كانوا يقرؤونك بإعجاب.`, apply: (st) => { st.flags.leakedToPress = st.month; const r = (st.rivals || []).find(x => x.id === rv.id); if (r) { r.relation = Math.max(-100, (r.relation || 0) - 15); r.pmf = Math.max(0, r.pmf - 2); } return { reputation: -3, mental: -1 }; } },
        ],
      };
    },
  },
  {
    id: 'living-board-growth', weight: 2, minMonth: 8, needsStaff: true,
    headline: 'المجلس يريد نموًا لا أرباحًا',
    actorTags: ['stress'],
    when: (s) => !!s.flags.funded,
    buildChoices(state) {
      return {
        narrative: 'في اجتماع المجلس ربع السنوي عرضت أرقامك: نمو ثابت، اقتصاد وحدة صحي، وفريق لا ينهار. صمت المستثمر ثم قال: «جميل. لكنني لم أستثمر في شركة جميلة؛ استثمرت في صاروخ. أين الرقم الذي يتضاعف كل ستة أشهر؟» على الطاولة ورقة واحدة: وظّف عشرة، احرق ضعف ما تحرق، ودع الربحية تلحق لاحقًا.',
        choices: [
          { label: 'ارفض الورقة: النمو بلا اقتصاد انتحار مؤجل', result: 'عرضت رقمًا واحدًا عليهم: كلفة اكتساب العميل مقابل عمره. الصاروخ الذي يحترق وقوده قبل المدار لا يصل. لم يصفق أحد، لكن أحدهم دوّن الملاحظة. وفريقك — الذي كان سيُحرق وقودًا لهذه الخطة — عرف أنك تحميه حتى وأنت وحدك في الغرفة.', apply: (st) => { rememberFounder(st, 'resisted-blitzscale'); return { reputation: -1, morale: 1, pmf: 1, mental: -1 }; } },
          { label: 'قدّم نموًا باقتصاد وحدة يحترم نفسه', result: 'عدت بخطة من صفحة: ضعف النمو بنصف الوقود. قناة مبيعات ثانية، وسعر أعلى للشرائح الكبرى، وتجربة واحدة محسوبة لا عشر. لم تكن الصاروخ الذي أرادوه، لكنها أول خطة تُعرض عليهم ولا تعتمد على الأمنيات.', apply: () => ({ mental: -2, pmf: 1, reputation: 1 }) },
          { label: 'وقّع الورقة: وظّف بسرعة وكبّر الرقم', result: 'في ستة أسابيع ضاعفت المقاعد تقريبًا. الرقم في لوحة المجلس صار يتضاعف، وصار المكتب مزدحمًا بوجوه لا تعرف أسماءها بعد. التوقعات ارتفعت درجة، والحبل حول عنقك شدد عقدة أخرى.', apply: (st) => ({ cash: -8000, mrr: Math.round(st.mrr * 0.08), reputation: 2, morale: -3, techDebt: 5 }) },
        ],
      };
    },
  },
  {
    id: 'living-investor-metrics', weight: 2, minMonth: 8,
    headline: 'تقرير ربع السنة: الرقم الذي يخفي الرقم',
    when: (s) => !!s.flags.funded,
    buildChoices(state) {
      return {
        narrative: 'موعد التقرير ربع السنوي بعد غد. الأرقام الصافية جيدة، لكن رقمًا واحدًا في الزاوية يرفض التجميل: معدل المغادرة عند أعلى مستوياته. تستطيع دفنه في التعريفات — «مغادرة نشطة»، «دورة حياة قصيرة» — أو تضعه في الصفحة الأولى وتتحمل الاجتماع الأصعب منذ دخول الشيك.',
        choices: [
          { label: 'ضع الرقم أولًا ومعه خطة الإصلاح', result: 'افتتحت التقرير بالرقم القبيح وثلاث خطوات علاج موقعة باسمك. اصفرّت وجوه حول الطاولة، ثم سأل أحدهم عن الخطة لا عن الرقم. قالها لك أكبرهم بعد الاجتماع: «الجميع يخفي؛ أنت الوحيد الذي نعرف ماذا نشتري معه بالضبط.»', apply: (st) => { rememberFounder(st, 'showed-ugly-number'); return { reputation: 2, mental: -2 }; } },
          { label: 'أعد تعريف القصة بمقياس أعمق', result: 'بنيت الرقم من جديد: المغادرة مقسمة بالشرائح والأسباب. ظهر أنها تتركز في شريحة لم تعد عميلك المثالي أصلًا. لم تُخفِ شيئًا؛ غيرت زاوية النظر إلى ما يهم القرار فعلًا، وخرج المجلس بسؤال أفضل من سؤاله الأول.', apply: () => ({ pmf: 1, reputation: 1, mental: -1 }) },
          { label: 'جمّل التقرير: «دورة حياة قصيرة» بلا تفاصيل', result: 'مرّ الاجتماع بسلام. التقرير نظيف، والرسوم خضراء، وأحد المستثمرين أثنى على «الانضباط في التقارير». في الطريق إلى السيارة كنت تعرف أنك ربحت اجتماعًا وخسرت عادة: أن ترى في أرقامك ما هي عليه.', apply: (st) => { rememberFounder(st, 'painted-numbers'); return { mental: -3, reputation: 1 }; } },
        ],
      };
    },
  },
  {
    id: 'living-bridge-offer', weight: 2, minMonth: 8,
    headline: 'المستثمر يعرض جسرًا بشروطه هو',
    when: (s) => !!s.flags.funded && computeRunway(s) < 3,
    buildChoices(state) {
      return {
        narrative: 'أرسل لك المستثمر رسالة قصيرة قبل نهاية الشهر: «أرى المدرج. أعرض جسرًا يغطيك أربعة أشهر — بخصم 30% على تقييم الجولة القادمة وكرسي مراقب في المجلس.» يعرف أنك لست في وضع تفاوض، وأنت تعرف أن المال في هذه اللحظة هو الفرق بين شركة وحكاية تُروى.',
        choices: [
          { label: 'ارفض وخفّف الحرق بيدك قبل أن يضيق أكثر', result: 'رددت بتهذيب: لا جسر بهذه الشروط. في الأسبوع نفسه أوقفت صنبورين ينزفان: اشتراكات أدوات لا تُفتح، ومقاعد تحجزها «للنمو». أصعب من أخذ المال أن تثبت لنفسك أنك لا تحتاجه.', apply: () => ({ morale: -2, mental: -1, reputation: 1 }) },
          { label: 'فاوض: خصم أقل وبلا كرسي مراقب', result: 'ثلاث مكالمات ورسائل بعد منتصف الليل. قبل بخصم 15% وبلا كرسي. المال وصل يوم الخميس، والمدرج تنفس. تعلمت درس الجسور: من يفاوض قبل العطش يفاوض بقوة، ومن يفاوض عطشان يدفع بالحصص.', apply: () => ({ cash: 5000, reputation: -1, mental: -2 }) },
          { label: 'خذ المال بشروطه: النجاة أولًا', result: 'وقّعت في اليوم نفسه. الحساب امتلأ، وصار للمجلس عين إضافية عليك، وصار تقييم الجولة القادمة يبدأ من حفرة حفرتها اليوم. النجاة أولًا، نعم — لكن فاتورتها لا تأتي في البريد؛ تأتي في الاجتماعات.', apply: () => ({ cash: 8000, reputation: -3, mental: -3, pmf: -1 }) },
        ],
      };
    },
  },
  {
    id: 'living-board-hire', weight: 1, minMonth: 10, needsStaff: true,
    headline: 'المجلس يرشّح لك «مدير عمليات» من عندهم',
    actorTags: ['early'],
    when: (s) => !!s.flags.funded && (s.employees || []).length >= 2,
    buildChoices(state) {
      return {
        narrative: 'بعد الاجتماع، عرض أحد أعضاء المجلس خدمة «مجانية»: مرشح جاهز من محفظتهم لمنصب مدير العمليات. «خبير، أدار ثلاث شركات في محفظتنا.» الفكرة ليست سيئة بالضرورة، لكنك تسمع ما لم يُقَل: عين ثانية لهم داخل شركتك، ورسالة لفريقك عن من يعيّن من هنا.',
        choices: [
          { label: 'ارفض بلطف: الفريق يُبنى من الداخل أولًا', result: 'قلت إن أول قيادة عليا لن تصل بالباراشوت ما دام في الفريق من يستحق أن يكبر. وصل الخبر لأقدم موظفيك بطريقة ما، وعمل الأسبوع التالي بطاقة من سمع أن مكانه لا يُباع في اجتماعات المجلس.', apply: (st) => { rememberFounder(st, 'kept-hiring-keys'); return { reputation: -2, morale: 2 }; } },
          { label: 'اقبله بعقد تجريبي وحدود مكتوبة', result: 'ستة أشهر تجريبية، مهام محددة بالورقة، وتقييم نهائي بيدك وحدك. أثبت المرشح كفاءة في ضبط العمليات، وأثبتت الحدود أن القرار قرارك. المجلس ربح عينًا، وربحت يدًا، والفريق لم يشعر بغزو.', apply: () => ({ cash: -2500, morale: -1, pmf: 1, reputation: 1 }) },
          { label: 'اقبل فورًا: لا تفتح جبهة مع مجلسك', result: 'بدأ الاثنين التالي. كفء فعلًا، لكن الفريق قرأ الرسالة الوحيدة التي فهموها: القرار الكبير هنا لم يعد يُتخذ في هذا المكتب. المقعد الجديد أدار العمليات، وأدار معها ظهر بعض ولاءات قديمة.', apply: () => ({ morale: -3, reputation: 2, mental: -1 }) },
        ],
      };
    },
  },
  {
    id: 'living-rival-confront', weight: 6, minMonth: 2,
    headline: 'المنافس الذي غدرت به يواجهك',
    when: (s) => (s.rivals || []).some(r => r.betrayed),
    buildChoices(state) {
      const rv = [...(state.rivals || [])].filter(r => r.betrayed).sort((a, b) => (b.aggression || 0) - (a.aggression || 0))[0];
      if (!rv) return null;
      const rid = rivalIdentity(rv); const fnd = rid.founder || 'مؤسس'; const fem = !!(rid.face && rid.face.female);
      const repeat = (state.flags.betrayalCount || 0) >= 2; // غدرة ثانية: كلمتك في السوق لم تعد تساوي شيئًا
      const back = (fn) => (st) => { const r = (st.rivals || []).find(x => x.id === rv.id); if (r) fn(r); };
      return {
        rivalId: rv.id,
        narrative: repeat
          ? `${fnd}، ${fem ? 'مؤسِّسة' : 'مؤسس'} «${rv.name}»، لم ${fem ? 'تكتب' : 'يكتب'} ولم ${fem ? 'تهدد' : 'يهدد'}. وجدك في المؤتمر وقال أمام من حولكما، بلا مصافحة هذه المرة: «هذه ليست ورقتك الأولى التي تتحول إلى لا شيء. السوق كله صار يعرف سعر توقيعك: صفر.» لم يسألك شيئًا؛ كان يخبر الناس بما يعرفونه أصلًا، وأنت واقف.`
          : `${fnd}، ${fem ? 'مؤسِّسة' : 'مؤسس'} «${rv.name}»، لم ${fem ? 'تكتب' : 'يكتب'} ولم ${fem ? 'تهدد' : 'يهدد'}. ظهر في مؤتمر تعرفان أنك ستحضره، وصافحك أمام الجميع، وقال بصوت يسمعه من حولكما: «ورقتنا الموقعة كانت في درج مكتبي. أخبرني أمام هؤلاء: هل كانت تعني لك شيئًا ولو للحظة؟» ثم سكت وانتظر إجابتك، والكاميرات قريبة.`,
        choices: [
          repeat
            ? { label: 'اعتذر واعرض تعويضًا يفوق الضرر', result: `اعتذرت علنًا وعرضت تعويضًا أكبر من الضرر، فالكلام وحده لم يعد يشتري شيء عندك. قبِل ${fnd} المال ببرود: «المال يُدفع، أما الكلمة فلا تُشترى مرتين.» خفّفت الضربة، لكنك سمعت ما قاله الجميع: اعتذاراتك صارت سلعة موسمية.`, apply: (st) => { back(r => { r.betrayed = 0; r.relation = Math.max((r.relation || 0), -20); r.retaliate = 1; })(st); rememberFounder(st, 'faced-betrayal'); return { cash: -6000, reputation: 0, mental: -2 }; } }
            : { label: 'اعتذر أمامهم واعرض تعويضًا مكتوبًا', result: `قلتها بلا التفاف: أخطأت، والورقة كانت تعني لي، وسأدفع ثمن كسرها. عرضت تعويضًا مكتوبًا عن الاصطياد. ${fnd} نظر إليك طويلًا ثم قال: «الاعتذار أمام الناس أغلى من المال. سأتذكر كليهما.» من سمع المشهد خرج بانطباع واحد: غلطتك، لكنك لست بلا ضمير.`, apply: (st) => { back(r => { r.betrayed = 0; r.relation = Math.max((r.relation || 0), -10); r.retaliate = 0; })(st); rememberFounder(st, 'faced-betrayal'); return { cash: -4000, reputation: 2, mental: -1 }; } },
          { label: 'قِف ثابتًا: السوق لا يعرف الأوراق', result: `قلت بوجه ثابت إن المنافسة لا تُلعب بالعواطف، وإن من يريد حماية فريقه يدفع له أكثر. صمتَ قاعةٌ طويل. خرج ${fnd} من الحديث ولم ${fem ? 'تصافحك' : 'يصافحك'} مرة أخرى، وفريقك قرأ عن ثباتك وارتاح له، وإن كان بعضهم قد سأل نفسه عمّا إذا كان عهدك لهم يساوي أكثر من عهدك له.`, apply: (st) => { back(r => { r.betrayed = 0; r.relation = Math.max(-100, (r.relation || 0) - 10); r.retaliate = Math.max(r.retaliate || 0, 2); })(st); rememberFounder(st, 'faced-betrayal'); return { morale: 2, mental: -2, reputation: -2 }; } },
          { label: 'اتهمه علنًا: كنتَ ستفعلها لو سبقتك', result: `رددت التهمة: «ورقتك حبستك، لا أخلاقك. لو وجدت ثغرتي أولًا لما ترددت.» الصحافة التقطت المشهد وانقسمت بينكما، لكن ${fnd} خرج من القاعة ولديه قصة واحدة يرويها عنك لكل من يسأل: قصة رجل لا يعرف معنى توقيعه.`, apply: (st) => { back(r => { r.betrayed = 0; r.relation = -100; r.retaliate = 3; r.aggression = 0.95; })(st); rememberFounder(st, 'faced-betrayal'); return { reputation: -4, pmf: 2, mental: -3 }; } },
        ],
      };
    },
  },
];
