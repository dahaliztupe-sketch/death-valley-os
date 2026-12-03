# أوامر اللقطات والتعابير (جاهزة لـ Google Flow أو Kling أو Dreamina)

الأوامر بالإنجليزية لأن الأدوات تفهمها أفضل. للاستخدام النموذجي/الخاص فقط، لا نشر تجاري قبل مراجعة شروط الأداة.
نمط ثابت لكل اللقطات: "photoreal cinematic, anamorphic 35mm, cold blue-teal night palette with sodium-orange practical lights, dry salt flat, subtle film grain, no text, no logos, no watermark".

## اللقطات الست (5-8 ثوان، 16:9 أو 9:16)
1. الوادي ليلاً: wide aerial drift over a cracked salt flat at night, tiny lit tent and a laptop glow in the distance, slow push-in.
2. المؤسس يقرأ البريد: handheld close shot of a tired 20s Arab founder, face lit only by a laptop, reads a message, jaw tightens, small exhale.
3. غرفة الاجتماع: cold war room with three people around a glass table, one stands and leaves, slow dolly, tense silence.
4. المستثمر: investor in a dark suit studies a pitch deck on a tablet, a long beat, slight smile that is not warm, shallow depth of field.
5. الحريق: server rack warning lights flicker red, then power cuts to black, the room falls silent, one fan spins down.
6. النجاة صباحاً: dawn over the salt flat, founder stands alone, sunlight hits the horizon, he picks up the laptop and walks toward it.

## تعابير الشخصية (ثبات الوجه: ارفع صورة portrait-founder-flux.jpg كمرجع وكرّر التعليمة)
نص ثابت: "same man as the reference image, same face, hairstyle and clothing, head-and-shoulders, neutral dark background, only the expression changes".
التعابير: neutral، stressed (brows pulled together, tight lips)، determined (eyes forward, small nod)، relieved (shoulders drop, soft exhale)، broken (eyes wet, looking away)، proud (slight smile, chin up).
القبول: يُقبل التعبير فقط إذا بقي الوجه هو نفسه عند التبديل بين ثلاث مولدات متتالية.

## الدمج
تحويل إلى WebM: ffmpeg -i in.mp4 -c:v libvpx-vp9 -b:v 0 -crf 34 -an -vf scale=720:-2 out.webm. الحجم المستهدف أقل من 1.5MB للقطة.

## تحديث: شخصية «Founder» في Flow (13:25، 2 ديسمبر)
- أُنشئت الشخصية من ورقة التعابير (Characters > Add from project) ثم بورتريه واحد نظيف بالوجه نفسه. توليد الفيديو بـ@Founder (Omni 1.2 Flash، 6 ثوان، 720p، 18 رصيدًا للمقطع) يثبّت الوجه فعلًا.
- shot-founder.mp4/webm أُعيد توليده بالشخصية. المطلوب لاحقًا بالشخصية نفسها: dawn، war (يغادر الاجتماع). الرصيد اليومي انتهى (4 متبقية)؛ يتجدد 2026-12-03 00:12 UTC (2:12 فجرًا بتوقيت القاهرة). لا شراء رصيد.

## تحديث: إعادة توليد dawn وwar وinvestor بالشخصية (02:35، 3 ديسمبر)
- أُعيد توليد shot-dawn وshot-war وshot-investor بـ@Founder (Omni 1.2 Flash، 720p، 16:9). التكلفة الفعلية 12 رصيدًا للمقطع وليست 18 كما ورد أعلاه.
- أنفقنا 48 رصيدًا من الرصيد اليومي المجاني: 4 توليدات، منها محاولة أولى للـwar أُهملت لأن النموذج أخرجها عسكرية (قادة جيش) بعيدًا عن المطلوب، ثم محاولة ثانية ناجحة بإضافة "startup office meeting room" للأمر.
- المدة الفعلية 4 ثوان لكل مقطع وليست 6 (قيود Omni 1.2 Flash الحالية). الوجه ثابت مع شخصية Founder في اللقطات الثلاث.
- الدمج تم: mp4 كما نُزّل + webm بـVP9 crf 34 (130-187KB، أقل بكثير من هدف 1.5MB). لا شراء رصيد؛ التوليدات القادمة تنتظر تجديد الرصيد اليومي.
