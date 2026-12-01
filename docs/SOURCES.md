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
