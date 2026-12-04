#!/bin/sh
# يشغّل لعب الجهاز مرة، ويعيده مرة واحدة فقط إن خرج برمز التجمّد 75 (WebView لا يستجيب).
# أي فشل آخر (حقيقي) أو تجاوز الميزانية (76) لا يُعاد: لا نخفي عيبًا حقيقيًا بإعادة المحاولة.
APP=com.dahaliztupe.deathvalleyos
for attempt in 1 2; do
  echo "== محاولة $attempt =="
  SHOTS_DIR="e2e-shots/attempt$attempt" node test/device-playthrough.mjs
  rc=$?
  mkdir -p e2e-shots
  cp "e2e-shots/attempt$attempt/summary.txt" "e2e-shots/summary-attempt$attempt.txt" 2>/dev/null
  if [ "$rc" -ne 75 ]; then exit "$rc"; fi
  echo "تجمّد WebView في المحاولة $attempt: إعادة نظيفة"
  adb shell am force-stop "$APP"; adb shell pm clear "$APP"; sleep 5
done
echo "تجمّد WebView في المحاولتين"
exit 75
