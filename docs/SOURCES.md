# المصادر والأرقام الواقعية

كل رقم قُرئ من صفحته مباشرة (1 ديسمبر 2026). تفاصيل ما يقيسه كل رقم في `js/data/realdata.js`.

1. BLS، «34.7 percent of business establishments born in 2013 were still operating in 2023» (12 يناير 2024). بقاء المنشآت: سنة 79.6%، سنتان 68.9%، ثلاث 61.4%، خمس 50.6%، عشر 34.7%. **منشآت القطاع الخاص الأمريكي كلها، لا الشركات الناشئة فقط.** https://www.bls.gov/opub/ted/2024/34-7-percent-of-business-establishments-born-in-2013-were-still-operating-in-2023.htm
2. CB Insights، «The top 9 reasons startups fail» (5 مارس 2026). 431 شركة مدعومة برأس مال جريء أغلقت منذ 2023: نفاد رأس المال 70%، ملاءمة المنتج للسوق 43%، سوء التوقيت 29%، اقتصاديات الوحدة 19% (أسباب متعددة للشركة الواحدة). https://www.cbinsights.com/research/startup-failure-reasons-top/
3. Ahram Online عن وزارة التخطيط (15 يناير 2026): 614 مليون دولار جذبتها الشركات الناشئة المصرية في 2025 (استثمار مباشر ودين)، +51%. https://english.ahram.org.eg/NewsContent/3/1239/560513/Business/Tech/Egyptian-startups-attract--mln-in-investments-in--.aspx
4. Enterprise عن MAGNiTT (13 يناير 2026): 304 ملايين دولار رأس مال جريء في 69 صفقة، -11% سنويًا. https://enterpriseam.com/egypt/2026/01/13/egypt-closed-69-vc-transactions-last-year-the-most-among-its-african-peers/

الرقمان 3 و4 يقيسان أشياء مختلفة ولا يُجمعان. لا يوجد هنا رقم عن بقاء الشركات الناشئة المصرية بالذات.
رقم «90% تفشل» الذي كان في الصفحة الرئيسية بلا مصدر، فأُزيل.

## النموذج
`content/risk-model.json`: انحدار لوجستي بـ13 سمة، مدرَّب بـ `npm run train` على لعب روبوتات محاكى داخل المحرك. لا يستخدم بيانات حقيقية ولا خدمات خارجية. الأرقام الواقعية لا تدخل التدريب، تُستخدم فقط كمرجع في `tools/balance-sim.mjs`.

## الرواد العشرة (مستوحى من، وليس ادعاءً عن حياتهم الخاصة)
كل المصادر صفحات ويكيبيديا جُلبت وقرئت يوم 1 ديسمبر 2026. هي مصادر ثانوية عامة وليست أولية، فاعتبر أي رقم تقريبيًا. ما قاله الشخص عن نفسه موسوم «يقول».
- جاك ما: https://en.wikipedia.org/wiki/Jack_Ma (رسوب الغاوكاو 1982 و1983، تمويل غولدمان وسوفت بنك 25 مليون دولار). ادعاءات الرفض الوظيفي ورفض هارفارد ذاتية.
- سارا بليكلي: https://en.wikipedia.org/wiki/Sara_Blakely (محامي البراءات 750 دولارًا، عرض نيمان ماركوس في 7 متاجر). مبلغ المدخرات وسعر الاسم من سردها الذاتي.
- لي كاشينغ: https://en.wikipedia.org/wiki/Li_Ka-shing (لجوء 1940، ترك المدرسة في 15، شركة بلاستيك 1950، شراء الأرض بعد 1967).
- تشونغ جو يونغ: https://en.wikipedia.org/wiki/Chung_Ju-yung (أسرة فقيرة، ميناء إنتشون 1933، هيونداي 1946 وبناء السفن 1972).
- مدام سي. جيه. ووكر: https://en.wikipedia.org/wiki/Madam_C._J._Walker (غسّالة، توزيع بالباب، إنديانابوليس 1910، لقب غينيس محل نقاش).
- يان كوم: https://en.wikipedia.org/wiki/Jan_Koum (هجرة 1992، رفض فيسبوك، واتساب 2009، استحواذ 2014 بنحو 19 مليار دولار).
- سويتشيرو هوندا: https://en.wikipedia.org/wiki/Soichiro_Honda (بيع بقايا شركة لتويوتا بـ450 ألف ين، فوجيساوا 1949).
- ستريف ماسيوا: https://en.wikipedia.org/wiki/Strive_Masiyiwa (رفض الترخيص، معركة خمس سنوات، أول مشترك 1998).
- فادي غندور: https://en.wikipedia.org/wiki/Fadi_Ghandour (أرامكس 1982، ناسداك 1997) و https://en.wikipedia.org/wiki/Maktoob (ياهو 2009). لم يبدأ من الصفر (أسرة معروفة).
- إيربنب: https://en.wikipedia.org/wiki/Airbnb (سرير هوائي 2007، حبوب الإفطار 30 ألف دولار، جائحة 2020).
- مستبعدان بعد البحث: هوارد شولتز (https://en.wikipedia.org/wiki/Howard_Schultz) لأن النص لا يوثق بداية من الصفر بالتفصيل الكافي للعبة، وإنغفار كامبراد (https://en.wikipedia.org/wiki/Ingvar_Kamprad) لوجود ارتباطات شبابية موثقة بجماعة نازية سويدية، فلم نجعله قدوة.

## أصول المشهد ثلاثي الأبعاد للمكتب (CC0)
نماذج Poly Haven بترخيص CC0 (مجال عام)، جُلبت بدقة 1k من واجهة api.polyhaven.com يوم 1 ديسمبر 2026، وتُحمَّل وقت التشغيل عند بلوغ مرحلة المكتب فقط (لا تدخل التخزين المسبق):
- Modern Arm Chair 01: https://polyhaven.com/a/modern_arm_chair_01
- Potted Plant 02: https://polyhaven.com/a/potted_plant_02
- Classic Laptop: https://polyhaven.com/a/classic_laptop
- Metal Office Desk (موجود سابقًا في المرآب): https://polyhaven.com/a/metal_office_desk
الأرضية: خامة PBR من ambientCG (CC0) موجودة سابقًا في assets/tex.

## الموسيقى
مولّدة إجرائيًا بالكامل داخل js/lib/music.js عبر Web Audio (أمواج جيبية ومثلثية ومنشارية). لا ملفات صوت ولا عينات خارجية، فلا ترخيص خارجي. زر «موسيقى» في الشريط العلوي يكتم ويحفظ الاختيار في localStorage.

## أصول مشهدي المساحة المشتركة والبرج (CC0، Poly Haven، دقة 1k، جُلبت 1 ديسمبر 2026)
wooden_table_02, plastic_monobloc_chair_01, sofa_02, sofa_03, mid_century_lounge_chair, modern_coffee_table_01, metal_stool_01.
الصفحة: https://polyhaven.com/a/<الاسم>. كلها تُحمَّل وقت التشغيل عند بلوغ المرحلة، خارج التخزين المسبق.

## الصور المولّدة بالذكاء الاصطناعي (بورتريهات الشخصيات assets/portraits وkeyart.jpg وغيرها)
وُلّدت بأداة توليد صور داخل بيئة العمل (ليست CC0 ولا من مكتبة مرخصة). الوضع القانوني: مكتب حقوق النشر الأمريكي (تقرير Copyright and AI، الجزء 2، يناير 2025) يرى أن مخرجات الذكاء الاصطناعي لا تُحمى بحق المؤلف إلا بقدر مساهمة بشرية إبداعية، وأن الموجِّهات (prompts) وحدها لا تكفي: https://copyright.gov/ai/Copyright-and-Artificial-Intelligence-Part-2-Copyrightability-Report.pdf . أي لا يمكن ادعاء ملكية حصرية لها، وشروط الاستخدام التجاري عند مزوّد أداة التوليد لم أتحقق منها. لا بأس بها لنموذج أولي ومشروع شخصي. قبل أي إطلاق تجاري أو متجر تطبيقات: تُراجع شروط الأداة، أو تُستبدل برسوم بشرية/أصول CC0 مثل Quaternius أو Kenney.

## AI art: FLUX.1 schnell (generated 2026-12-01)
- Model: black-forest-labs/FLUX.1-schnell, Apache-2.0 (github.com/black-forest-labs/flux/blob/main/model_cards/FLUX.1-schnell.md). Outputs may be used commercially.
- Generated through the free HF Space black-forest-labs/FLUX.1-schnell on the user's free Hugging Face account (ToS: huggingface.co/terms-of-service, read 2026-12-01). No personal data in prompts. Faces are synthetic, not real people.
- Files in assets/art/flux/: hero-salt-flat, portrait-founder, valley-night-camp, portrait-investor, war-room (bottom 8% cropped: the model drew a fake logo watermark).
- Prompts: desert salt flat founder with neon container office; tired founder portrait with desert sunset; starry valley with tent camp; cold investor portrait vs neon city; abandoned startup office with red dead monitors. All "no text".
- Status: art direction candidates, not yet wired into the game. Not human-reviewed for rights beyond the licence above.

## V2: مصادر مفاهيم المراحل (طور 3)
- ملاءمة السوق كمقياس: اختبار شون إيليس، نسبة «محبط جدًا» عند 40%+ كمؤشر. https://pmfsurvey.com/ (وتحفظ عليه: https://kromatic.com/blog/false-positives-and-product-market-fit/). الاستخدام: وصف مرحلة «ملاءمة السوق»، لا رقم بوابة اللعبة.
- النمو الأسبوعي كمقياس لمرحلة التحقق: 5-7% أسبوعيًا جيد، 1% علامة أنك لم تفهم بعد. Paul Graham، Startup = Growth. https://www.paulgraham.com/growth.html. الاستخدام: وصف فقط.
- التحدث إلى بعض المستخدمين قبل الـMVP وإطلاق شيء بسرعة: ملخصات Startup School (Michael Seibel). https://medium.com/@davegoldblatt/startup-school-reference-guide-for-lecture-3-how-to-plan-an-mvp-with-michael-seibel-578e672eae1 . ثانوي، يحتاج الرجوع للمحاضرة الأصلية.
- الزمن بين الجولات: وسيط الفاصل بين البذرة والسلسلة A كان نحو 607 يومًا (حوالي 20 شهرًا) في بيانات Carta القديمة المذكورة هناك، ويتغير. https://carta.com/data/vc-step-up-multiple-q2-2024/ . لم أستخدمه في أي بوابة بعد؛ مرشح للطور القادم (جولة التمويل).
- **كل أرقام بوابات اللعبة افتراضات تصميمية** (إيراد 1,000 / 8,000 / 30,000 / 80,000 دولار، 3 و4 موظفين، تقييم 5M، الشهر 48)، مضبوطة بقياس روبوتات (tools/journey-reach.mjs) لتتوزع المراحل على الشهور، وليست مأخوذة من مصدر واقعي.
