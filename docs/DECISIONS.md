# سجل القرارات المستقلة (قابلة للعكس)
| التاريخ | القرار | السبب | كيف تعكسه |
|---|---|---|---|
| 2026-12-01 | خلفية الهبوط = صورة FLUX «صحراء الملح» بدل keyart | أقرب لسقف جودته الفوتوريالي | css/landing.css سطر الخلفية |
| 2026-12-01 | خلفية البطاقات = وادي الليل FLUX بدل مشهد 3D | 3D رفضه سابقًا، وبلا كلفة أداء | احذف قاعدة body.card-mode::before في css/cards.css |
| 2026-12-01 | وجه المؤسس في البطاقات = بورتريه FLUX | أقوى من founder.jpg القديم | js/ui/cards.js سطر founder-flux |
| 2026-12-01 | العواقب المؤجلة (ميزة 2) حتمية بلا عشوائية، تأخير 2-3 أشهر | تعالج وهم الاختيار | احذف استدعاء scheduleEcho في js/engine/sim.js |
| 2026-12-01 | أثر الأصداء على التوازن: بقاء 12 شهرًا للتهور 57%→38%، للعشوائي 75%→67%، للحذر بلا تغيير | القرار السيئ يجب أن يؤلم متأخرًا | عدّل الأرقام في js/data/echoes.js |
| 2026-12-01 | FTUE: بطاقة التهيئة من 5 نقاط إلى 3، وتلميح داخل أول بطاقة قرار بزر «تخطّ»، وتقصير شاشة الإقلاع (110ms للسطر وتخطٍّ باللمس) | الجدار النصي كان يسبق أول قرار | game.html وjs/ui/cards.js (ftueTip) وjs/game.js (boot) |
| 2026-12-01 | توقف توليد FLUX عند حد ZeroGPU اليومي للحساب المجاني ("daily ZeroGPU limit"). لم أشترك في PRO (مدفوع) | لا إنفاق دون موافقته | يتجدد يوميا. التعبيرات المتعددة للشخصية تحتاج مرجع وجه (Kontext/Kling) أو حصة الغد |
| 2026-12-01 | 6 أحداث جديدة (شريك يريد الخروج، تجميد بوابة الدفع، ذكر مؤثر، إرهاق مهندس، عرض قرض بنكي، مراجعة غاضبة) (content.json: 55 → 61 حدثًا مبنيًا) | الوثيقة تستهدف 120 بطاقة، وما زلنا بعيدين | احذف الكتل من js/data/events.js وسطورها في CRISIS_CHOICE_TONES ثم npm run build:content |
| 2026-12-02 | 6 أحداث إضافية (نسخ المنافس، خطاب قانوني، تحوّل، اصطياد مطور، تغطية صحفية، تدقيق أمني) = 67 حدثًا مبنيًا | الاقتراب من 120 | احذف كتل الأحداث وسطور CRISIS_CHOICE_TONES ثم npm run build:content |
| 2026-12-02 | docs/VIDEO-PROMPTS.md: أوامر اللقطات الست والتعابير، لم تُنفَّذ بعد على أي أداة | بانتظار قراره بشأن Flow/Kling | لا شيء |
- 2026-12-02: أُضيفت 12 أزمة جديدة (79 حدثًا إجمالًا). التوازن بعد الإضافة: prudent 90% / random 71% / reckless 43% صمود 12 شهرًا. قابل للتراجع بحذف المعرّفات من events.js وreactions.js.
- 2026-12-02: مقاطع Flow (Veo 3.1 Lite) للنموذج الأولي الخاص فقط، بلا علامة مرئية (SynthID غير مرئي). تُحمَّل اختياريًا كخلفية الهبوط وشاشة التشريح، وتُتخطى عند saveData/2G/reduced-motion. أحجام WebM أقل من 700KB. لا نشر عام دون «ننشر» وقراءة شروط الاستخدام التجاري.
- 2026-12-02: 10 أزمات إضافية (89 حدثًا). التوازن ثابت: حذر 90% / عشوائي 70% / متهور 43.5% صمود 12 شهرًا.
- 2026-12-02: وصول: حلقة تركيز عامة، تقليل الحركة عامًا، تسمية منطقة التشريح.
- 2026-12-02 تدقيق الميزات الـ15: (1 وسوم العواقب) موجود. (2 العواقب المؤجلة) موجود. (3 شخصيات بتعابير) ناقص: ينتظر صور التعابير. (4 سبب النتيجة) موجود. (5 FTUE) موجود. (6 مسار النهاية على البطاقات) موجود، بلا اختبار على هاتف حقيقي. (7 playtest بشري) غير منجز، ويحتاج لاعبين. (8 محتوى) 89 من 120. (9 juice) عدّ تصاعدي واهتزاز وتقليل حركة موجودة. (10 ميتا-تقدم) جزئي. (11 تحليلات) سجل جلسة محلي فقط ينسخه اللاعب، بلا إرسال. (12 فيديو) 4 من 6 مدمجة. (13 3D) معطلة. (14 مشاركة) موجودة. (15 إنجليزية) غير منجزة، حسب الوثيقة بعد إثبات الاحتفاظ.
- 2026-12-02: 12 أزمة إضافية (101 حدثًا). التوازن ثابت: حذر 90% / عشوائي 71% / متهور 44%.
- 2026-12-02: 10 أزمات إضافية (111 حدثًا). حذر 90% / عشوائي 71% / متهور 45%.
- 2026-12-02: أداة tools/audit-events.mjs: تكشف الخيار المهيمن والتفاوت الكبير ومدى ظهور الأحداث. عُدّلت 5 أزمات كان أحد خياراتها بلا كلفة (tax-surprise, viral-bug, intern-idea, onboarding-fix) وخُفّض حد ظهور حدثين نادرين. أحداث لا تظهر في 300 لعبة عشوائية: data-leak-scare, own-data-breach, star-engineer, key-client-threat وقوسا العبقري والعائلة (3). تحتاج مراجعة شروطها.
- 2026-12-02: ميزة إضافية «تحدي اليوم»: زر يملأ كود العالم بـD+التاريخ (yymmdd) فيحصل كل اللاعبين في اليوم نفسه على العالم نفسه. هوك إعادة لعب بلا خادم ولا كلفة. للتراجع: احذف #btn-daily وكتلة landing.js الأخيرة. الحكم النهائي: playtest.
- 2026-12-02 (2:37): لقطتا الحريق والخيمة من Flow (بعد تجديد الرصيد). الخيمة تتبادل مع غرفة الحرب في الهبوط. نهاية الإفلاس تعرض الحريق، والانسحاب غرفة الحرب، والحرق/العيادة المؤسس، والنجاة الفجر. 6 من 6 لقطات.
- 2026-12-02 (2:40): تعابير المؤسس الست (neutral, stressed, determined, relieved, broken, proud) من Nano Banana 2.1 داخل Flow بتعليمة «ورقة اتصال» واحدة لضمان ثبات الوجه، ثم قُصّت إلى assets/expr/. تُعرض على بطاقة المؤسس: سيئ=متوتر (منهار إن العقل<25)، جيد=مرتاح (فخور إن الإيراد≥5000$)، عادي=محايد (حازم عند الخطر). الوجه مختلف عن بورتريه FLUX القديم والاحتياط يعود إليه. للاستخدام النموذجي الخاص فقط. لم يُجرَّب Create character، ولم تُنتج تعابير للموظفين.
- 2026-12-02: 122 حدثًا بعد 11 أزمة جديدة. التوازن: حذر 90% / عشوائي 71% / متهور 46%. الفيديو يتوقف خارج الشاشة وعند إخفاء الصفحة لتوفير البطارية.
- 2026-12-02 (11:17): 6 وجوه موظفين متناسقة الإضاءة من Flow (ورقة اتصال واحدة) أُضيفت لمجموعات بورتريه الموظفين (assets/team). التوتر يُعبَّر عنه بمرشحات اللون كالسابق، لا بتغيير الملامح. للنموذج الخاص فقط. لم أجرب Create character.
- 2026-12-02: إخفاء زر البث (cast) من فيديو التشريح عبر disableRemotePlayback.

## الأفق الطويل: 60 شهرًا في أربعة فصول (قابل للعكس)
- الطلب: إطالة القصة إلى سنوات. القرار: HORIZON=60 في js/data/endings.js، أربعة فصول (1-12 المرآب، 13-24 الوادي، 25-42 الصحراء المفتوحة، 43-60 الإرث). الفصل الأول يبقى المدخل كما هو.
- التوفيق مع وثيقة البناء: هدف الـ24 شهرًا وخارطة M صارا علامة نهاية الفصل الثاني داخل أفق 60 شهرًا، لا نهاية اللعبة.
- التغييرات: نهاية الناجي عند month>HORIZON ("الإرث"); الاستحواذ التلقائي بالتقييم ملغى في الأفق الطويل (العروض أحداث يقرر فيها اللاعب); تشبّع السوق في نمو الإيراد؛ تآكل ملاءمة -0.4/شهر بعد الشهر 24; بطاقات انتقال فصول (+80 خبرة، +4 عقل); 3 إنجازات (24/36/48); 10 أحداث متأخرة في js/data/late.js.
- لوحة المتصدرين: تبقى مقيدة عند 24 شهرًا (قواعد Firestore خارج الكود، تغييرها يحتاج موافقة).
- محاكاة (300 تشغيلًا/سياسة): الحذر يبلغ الشهر 60 في ~58%، العشوائي ~1%، المتهور 0%. ضبط بالمحاكاة فقط، بلا لاعب بشري.
- العكس: HORIZON=24 يعيد الاستحواذ التلقائي والنهاية القديمة؛ استبعد late.js من events.js.
- ضبط لاحق: تأثير «العبقري السام» على ولاء الزملاء -2.5 بدل -4 بعد الشهر 24 (الاستقالات الجماعية في محاكاة الحذر 27% → ~15%). ترابط أقدمية +0.8 ولاء/شهر بعد السنة الأولى. العكس: أعد القيمتين.
- ضبط الإرهاق: تعافٍ طبيعي بطيء بعد السنة الأولى (صحة +0.7، عقل +0.5 شهريًا). نتيجة 300 تشغيل: العشوائي يبلغ الشهر 60 في 8% (كان 1%)، الحذر 70%، المتهور 0%. العكس: احذف السطر في sim.js (month > 12).
- تكلفة النمو: بعد الشهر 24 يُضاف للحرق دعم ومبيعات وامتثال = 20%→55% من الإيراد الشهري (تتصاعد 1% شهريًا). السيولة المتوسطة للحذر عند الشهر 60 انخفضت من 15.8M إلى 9.3M، والبقاء لم يتغير (70%). العكس: احذف growthOverhead في state.js.
- إصلاح خطأ حقيقي: زرّا «قلص التكاليف» و«أسبوع راحة» في بطاقات القرار كانا يرسلان نصًا لا يفهمه المحلل («لم يفهم النظام قرارك»)، وزر الانعطاف كان يُصنَّف توسعًا. صُحّحت نصوص الاقتراحات الثلاثة وأُضيف اختبار يضمن أن كل اقتراح مفهوم. أثر جانبي: المحاكاة الآلية كانت تتجاهل هذين القرارين، والآن تستخدمهما (العشوائي 11% بدل 8% عند الشهر 60).
- تدقيق الأزرار: الاقتراحات الـ15 كلها مفهومة الآن؛ المحلل وُسّع بنحو 150 تعبيرًا عربيًا (عطلة، أنام، اقترض، افصل، اتصل بالعملاء…) مع اختبار test/parser.test.js (33 عبارة كانت مجهولة، الآن 0). نقر آلي على أزرار لوحات الجوال الستة: 0 أخطاء.
- أرقام النهاية السخية: مضاعف التقييم يهبط من 18× إلى 11× بين الشهرين 12 و60، تضخم أجور حتى +40%، وسقف السوق القابل للخدمة 150K×(1+شهر/30) بدل 250K×(1+شهر/24). متوسط أعلى تقييم للحذر 24M → 10.7M؛ البقاء حتى 60 لم يتغير (70%).
- ضعف معروف: الموت المتأخر بالنقد نادر في المحاكاة؛ التوتر المتأخر يأتي من الصحة والعقل والولاء لا من السيولة. يحتاج ضبطًا ثانيًا بعد لاعب بشري.

## الجانب المظلم (js/data/dark.js) - 2 ديسمبر
- 14 حدثًا في 4 سلاسل: الإرهاق القاتل، الفراغ الداخلي، المال المشبوه والتهديد، العائلة المؤجَّلة؛ إضافة إلى تسريب الشريك والفساد والابتزاز وانهيار زميل.
- العدالة: لا نهاية مأساوية قبل بشارتين على الأقل؛ كل خيار يعرض أسهمًا صادقة (وسم «خطر جسيم» للمخاطر القاتلة)؛ في كل تصعيد مخرج آمن. اختبار test/dark.test.js يتحقق: لا موت بلا بشارة، ولا فقدان عائلي بلا إهمال سابق.
- نهايات جديدة: death، family، threat. الأفكار المظلمة تُعالَج بمسار مساعدة بلا أي وصف لإيذاء النفس، ومع سطر توجيه لطلب المساعدة؛ تجاهلها مرتين ينتهي بالعلاج الإلزامي (النهاية النفسية الموجودة).
- العكس: احذف DARK_EVENTS من events.js وشرط darkEnding من endings.js.
- عواقب ممتدة (js/data/carry.js): العلاج +1.2 ذهن شهريًا لعشرة أشهر؛ المال المشبوه -1 ذهن؛ ابتزاز مدفوع -1500 نقد شهريًا ستة أشهر؛ إهمال العائلة وإرهاق مقيم يضغطان على الذهن والصحة. أربعة أحداث «ما بعد» تذكر اختيارك السابق (علاج، عائلة، تهديد، اعتراف). العكس: احذف carryMonthly من sim.js.
- أربعة أحداث سيولة متأخرة تتناسب مع حجم الخزينة (دعوى جماعية، عميل محوري يرحل، تسوية ضريبية، توسع ينزف). أثرها في المحاكاة صغير (متوسط الكاش 5.07M): التوتر المالي المتأخر ما زال ضعيفًا ويحتاج معايرة بعد اختبار بشري.
- النهايات المأساوية (death/family/threat) لا يظهر لها زر الصدارة (جهة العميل فقط، بلا تغيير قواعد Firestore). بطاقات الجانب المظلم لها معالجة بصرية هادئة (card-dark): تشبّع أقل، نص 17px وسطر 2.
- تكلفة رأس المال الخامل (carry.js): بعد الشهر 30، 1% شهريًا من الكاش فوق 2M. أثرها: متوسط الكاش للحذر 5.07M→4.52M، بلا تغيير في معدل النجاة. التوتر المالي المتأخر لم يُحل جذريًا.
- الخط: مقارنة 6 خطوط عربية مفتوحة (Plex، Readex Pro، Tajawal، Vazirmatn، Noto Naskh، Almarai). اختير Vazirmatn (SIL OFL 1.1) للنص الأساسي لوضوح الأرقام والحروف ووزنه الخفيف؛ العناوين بقيت Noto Kufi، وPlex احتياطي. الكلفة: 46KB عربي + 35KB لاتيني (woff2 متغير، font-display:swap، مخزّن في SW). العكس: أعد سطر --font في css/main.css.

## 2026-12-02 (مساء): ضغط السيولة والعواقب المتراكمة
- تكلفة رأس المال الخامل بعد الشهر 30: 2.5% فوق 2M و4% فوق 4M شهريًا (كانت 1%). أثرها: متوسط نقد "الحذر" 4.52M إلى 3.53M. قابل للعكس في js/data/carry.js.
- ثمار طويلة المدى للقرارات الجيدة (العلاج، عشاء العائلة) ونزيف شبكة "الخدمات الصغيرة" بعد الابتزاز.
- ثلاثة أحداث متأخرة: مستثمر ناشط على الخزينة، صدمة العملة، حرب المواهب. نسبة بقاء "الحذر" للشهر 60: 71% إلى 67% (300 جولة).
- الدرج: صفوف مدمجة للفريق، وشرائح مكافآت في خارطة المنتج.

- تكلفة رأس المال الخامل صارت 2.5% فوق 2M و4% فوق 2.5M و7% فوق 3.5M شهريًا بعد الشهر 30. وسيط نقد الناجين عند الشهر 60: من 4.32M إلى 3.49M، والبقاء 72% كما هو.

## 2026-12-02 21:10 Dark chain follow-ups no longer get lost
Finding: a forced-choice run (tools/chain-forced.mjs, 200 seeds per path) showed shady-call reached only 9 of 80 shady-money runs, because due follow-ups competed with about 100 other events. Fix: events tagged chain:true get a 45% priority roll when due (rollChaos). Result: shady-call 68/81, threat 60, threat-end 51, and the close-the-company ending fired 49 times on the forced path. Free-play rates barely change (random 13%, prudent 71% survival at month 60). Reversible: remove the chainPool block in rollChaos.
Also: headless playRun accepts crisisPick and tick hooks for scripted runs.

## 2026-12-02 21:20 A1/A2 polish (plan: docs/PLAN-POLISH-AND-CAMPAIGN.md)
Card motion in CSS only (staggered reveal, tone pulse, portrait push-in, reduced-motion safe). Music stays generative Web Audio (0 bytes): added dark mood (slower, darker, sparse), chapter layers (third voice from chapter 2, slightly faster), and ending stingers (ok / sad / dark). No CC0 audio file added: the generated score costs no weight and no license risk. Unverified by ear: only a smoke test (tools/audio-smoke.mjs) runs it against a fake AudioContext. Reversible per file.

## 2026-12-02 21:33 Campaign B2/B3/B4 first slice
Cast: salma, tariq, rania, amin (fictional; portraits already in assets/portraits). Chapter 1: 4 meeting cards. Chapter 2: 4 callback cards whose text and payoff depend on the run state first, then the legacy. Legacy is device-only (localStorage dvos_legacy_v1, 5 states + 2 counters), kept out of the save file and cloud sync, with a reset button in the drawer. Chapter 1 cards skip characters the legacy already knows. Pacing: 22% monthly roll when a campaign card is due. Survival cost measured: prudent 71% to 70%, random 13% to 12% at month 60. Tests are in npm test (legacy-test, campaign-test, audio-smoke). Chapters 3 and 4 are not written yet.

## 2026-12-02 21:38 Campaign chapters 3 and 4
Added camp-collide-1 (tariq + salma), camp-collide-2 (rania + amin), camp-epilogue (a closing card that names how each of the four remembers you). Campaign roll lowered to 16% per month after a measured survival dip at 22% (random 13% to 10%). At 16%: random 12%, prudent 74% at month 60. In 200 prudent 60-month runs: epilogue 30, collide-1 22, collide-2 15. Collisions need both characters known (this run or legacy), so they are rare by design.

## 2026-12-02 21:45 Weight watch (A4)
mp4 fallbacks re-encoded (h264, 960 wide, crf 30, no audio): five clips 13.5 MB to 1.8 MB, visually identical in a side-by-side frame check. webm primary clips untouched. assets/store (11 MB of store screenshots) is excluded from hosting by firebase.json already. Deployed asset weight is now about 66 MB (models 56 MB the bulk, loaded lazily by the 3D scene). Next lever if needed: 1k model textures to 512.

## Audio waveform test, music gain, collision reachability, touch check
- tools/audio-wave.mjs renders the generative music offline in headless Chrome and checks clipping, silence, DC offset, mood centroid. Found music at about -41 dBFS RMS; master gain 0.5 -> 0.75 (reversible, one constant in js/lib/music.js). Still needs a human ear.
- Campaign collision cards now fire when EITHER character of the pair is known (neutral text). Per 200 runs of 60 months: 63 / 64 / epilogue 71 (was ~45 / 24). Prudent survival 69% (baseline 70-74), inside the 2-point noise band.
- tools/touch-check.mjs (not in npm test, ~75s): at 320x640 and 390x844, long crisis cards have every choice uncovered, at least 44px tall, in view after scroll, and a real touch tap resolves the card.

## الإعدادات والحسابات (2026-12-02 22:2x)
- إعدادات اللاعب في js/lib/settings.js + js/ui/settings-ui.js (زر ⚙). كلها محلية. قابلة للعكس.
- حسابات البريد خلف علم مطفأ (js/engine/accounts.js). السبب في docs/AUTH-DESIGN.md: رابط البريد محدود بـ5 رسائل يوميًا على Spark.
- docs/GAP-LIST-GAME-FEATURES.md: قائمة الفجوات والمصادر.

## حسابات البريد مفعّلة (2026-12-02 22:3x)
- بإذن المستخدم (22:30): فُعّل Email/Password في Firebase (مشروع new-project-96549، Spark، دون لمس Google/Anonymous/القواعد). الربط عبر accounts:signUp مع idToken (accounts:update رُفض: يتطلب تحققًا من البريد). اختُبر حيًا بحساب تجريبي حُذف (tools/accounts-ui-live.mjs). مفتاح التراجع: ACCOUNTS_ENABLED في js/engine/accounts.js.
- فحص عمى الألوان: tools/colorblind-check.mjs: كل رقاقات التأثير فيها سهم/رمز، ولقطات المحاكاة للمراجعة البشرية.
- وضع الأداء: لا يُضاف مفتاح لأن وضع البطاقات يستخدم الصورة الثابتة أصلًا (لا 3D)؛ تقليل الحركة اليدوي يغطي الباقي.
- أثر القرار: صف رقاقات (سهم + رقم) على أول بطاقة بعد كل قرار (js/ui/cards.js impactOf). tools/impact-check.mjs.
- «الحظ جزء من المهارة» (طلبه المستخدم 23:08): الرقاقات تعرض صفين: «قرارك» و«الحظ والأحداث (جزء من اللعبة)» للقراءة فقط، دون أي تغيير في العشوائية. تلميح لمرة واحدة يؤطر المهارة بالصمود أمام الحظ (سيولة، تحوط، قراءة الخطر). النجاة بلا تغيير (عشوائي 14%، حذر 69%).
- أصداء النمط: بعد تكرار القرار نفسه 3 مرات في آخر 6 قرارات يظهر سطر قراءة مرة لكل نية في التشغيل (ECHO_LINES/echoFor في reactions.js). نص فقط، بلا أثر على الأرقام. tools/echo-test.mjs.

## Background openings (3 بطاقات افتتاحية حسب الخلفية)
- كل خلفية (dropout / corporate / rich-kid) لها بطاقة افتتاحية واحدة بثلاثة خيارات متوازنة.
- تظهر في الأشهر 2-9، مرة واحدة لكل جولة (flag `done:<id>`)، بسحب افتتاحي 30% قبل فرصة الفوضى الأساسية.
- الهدف: الخلفية المختارة تصير محسوسة في اللعب، ليست مجرد نص في البداية.
- قابلة للعكس بحذف استيراد OPENING_EVENTS من events.js.
- البقاء مقاس بعد الإضافة: عشوائي 60:12%، حذر 60:70% (ضمن خط الأساس ±2).

## شاشات قصيرة (≤700px ارتفاعًا): إصلاح زر المتابعة تحت الطيّة
- عند 320×640 كان صف «الحظ والأحداث» مقصوصًا وزر «التالي» تحت شريط التنقل (يُقاس 879px من أصل 640).
- الإصلاح: على ارتفاع ≤700px تُصغَّر نصوص البطاقة والرقائق والتلميح الأول (ftue) ويُخفى شريط الأخبار ويُضغط الـHUD؛ وعلى ارتفاع ≤660px تُخفى الصورة الشخصية للبطاقة.
- بعد الإصلاح: الزر عند 589px مرئي فوق الشريط حتى في أطول بطاقة سردية مع التلميح الأول، والتمرير متاح دومًا كاحتياط (padding-bottom للتخطيط).
- قابل للعكس بحذف قواعد الوسائط المضافة في cards.css وgame.css.
