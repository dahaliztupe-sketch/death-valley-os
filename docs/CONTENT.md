# قاعدة المحتوى والفهرس

`content/content.json` ملف مولَّد من `js/data/*` بواسطة `tools/build-content.mjs`. يحتوي:
- `events`: كل الأحداث (id, headline, narrative, minMonth, weight, kind, requires, choices[label,result,tone,gate]). `kind`: `crisis` خيارات ثابتة، `dynamic` خيارات تُبنى وقت التشغيل (مثل الاصطياد)، `direct` حدث بلا خيارات.
- `books`, `endings`.
- `index`: فهرس مقلوب `{ids, terms}` بتطبيع عربي (تشكيل، ألف/ياء/تاء مربوطة، «ال» التعريف) ومطابقة بادئة وAND بين الكلمات.

## سير العمل
1. عدّل ملف البيانات (مثلًا `js/data/events.js`).
2. `npm run build:content`
3. `npm test` — يفحص: معرفات فريدة، حقول إلزامية، نبرة لكل خيار، حد 2-4 خيارات، خيار مقيد واحد وأخير، تغطية الفهرس، وأن الملف المبني غير قديم.

## الاستعمال
- في اللعبة: «أرشيف الوادي» في تبويب الشركة يبحث فيما مررت به فقط (لا حرق للمفاجآت).
- من الطرفية: `npm run search -- ثغرة`.
