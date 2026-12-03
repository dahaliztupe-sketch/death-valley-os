# تغليف أندرويد (Capacitor) — دليل التنفيذ

الموقع يبقى بلا بناء. هذا الدليل للغلاف فقط: يحوّل نفس الملفات إلى تطبيق أندرويد قابل للنشر.

## 1. ما هو جاهز الآن
- `capacitor.config.json` في الجذر: appId `com.dahaliztupe.deathvalleyos`، appName `Death Valley OS`، webDir `www`.
- `tools/build-web.mjs`: يبني `www/` من ملفات الموقع (430 ملفًا، 73.1MB). يستثني `assets/store` (لقطات المتجر، 11MB) لأنها لا تدخل التطبيق. `www/` و`android/` في `.gitignore`.
- تحقق: نسخة `www/` شُغّلت على متصفح حقيقي — صفحة البداية ثم قرار في اللعب (الشهر 7 ← 8)، صفر أخطاء JS وصفر طلبات فاشلة.

## 2. ما يحتاج بيئة بناء (مجانية، لا إنفاق)
1. JDK 17: الموجود في بيئتنا حاليًا Java 11 (openjdk 11.0.30)، وCapacitor 6 يحتاج JDK 17 — يلزم تثبيته قبل البناء.
2. Android SDK (command-line tools + platform 34 + build-tools). غير موجود هنا؛ تنزيله مجاني لكن حجمه كبير.
3. بعد توفّرهما:
   ```
   npm i            # الحزم موجودة أصلًا في package.json
   node tools/build-web.mjs
   npx cap add android
   npx cap sync
   cd android && ./gradlew bundleRelease   # ينتج AAB
   ```

## 3. قرارات تقنية اتُّخذت (قابلة للعكس)
- appId: `com.dahaliztupe.deathvalleyos`. قابل للتغيير بحرية **قبل أول رفع للمتجر**؛ بعده يصبح هوية التطبيق ولا يتغيّر.
- `androidScheme: https` حتى تعمل وحدات ES وservice worker كما في الويب.
- `allowMixedContent: false`: لا موارد غير مشفّرة.
- لون خلفية `#04080a` يمنع وميضًا أبيض عند الإقلاع.

## 4. ما لا يمكن لأحد غير المستخدم فعله
1. حساب Google Play (25 دولارًا مرة واحدة) — إنفاق يحتاج موافقته.
2. مفتاح التوقيع (keystore) وكلماته — يُنشأ ويُحفظ عنده، ولا يُخزَّن عندنا.
3. استبيان تصنيف المحتوى وData safety — يجيبه هو بصدق.
4. اختبار على هاتف أندرويد حقيقي.

## 5. ملاحظات حجم وأداء
- 56MB منها `assets/models` (نماذج 3D). حجم التنزيل على Play مهم؛ إن أردنا تصغيرًا فالتوجه ضغط النماذج (Draco/meshopt) أو تنزيلها عند أول تشغيل.
- service worker داخل WebView غير ضروري (الأصول محلية). يمكن تعطيله في الغلاف لاحقًا لتجنّب نسخة قديمة عالقة.
