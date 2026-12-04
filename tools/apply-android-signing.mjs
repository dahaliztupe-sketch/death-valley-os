#!/usr/bin/env node
// توقيع ثابت لحزمة الأندرويد: يستخدم مفتاحًا واحدًا لكل الإصدارات حتى تُثبَّت التحديثات
// فوق النسخ السابقة ويبقى تقدّم اللاعب. المفتاح يصل من أسرار المستودع وقت البناء فقط،
// ولا يُخزَّن أي مفتاح أو كلمة مرور في المستودع.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// بصمة شهادة التوقيع المتوقعة (معلومة عامة، وليست سرًّا). تغيّرها يعني أن التحديثات
// لن تُثبَّت فوق النسخ السابقة، ولهذا يفشل البناء عند اختلافها.
export const EXPECTED_SHA256 =
  '46:C2:C2:6B:9A:7E:F8:4C:41:64:C2:9E:15:80:B1:97:98:25:C7:81:73:5C:0F:2A:7F:06:68:78:34:D1:47:94';

const appDir = process.argv[2] || join(process.cwd(), 'android', 'app');
const gradlePath = join(appDir, 'build.gradle');
const keystorePath = join(appDir, 'dvos.keystore');

const b64 = (process.env.DVOS_KEYSTORE_B64 || '').trim();
const storePass = process.env.DVOS_KEYSTORE_PASS || '';
const alias = process.env.DVOS_KEY_ALIAS || 'dvos';
const keyPass = process.env.DVOS_KEY_PASS || storePass;

if (!b64 || !storePass) {
  console.log('تنبيه: أسرار التوقيع الثابت غير مضبوطة (DVOS_KEYSTORE_B64 / DVOS_KEYSTORE_PASS).');
  console.log('سيُبنى الـAPK بمفتاح التصحيح العشوائي، وتوقيعه سيتغيّر في كل بناء.');
  process.exit(0);
}

if (!existsSync(gradlePath)) {
  console.error('لم أجد ' + gradlePath + ' — شغّل هذا بعد npx cap add android');
  process.exit(1);
}

writeFileSync(keystorePath, Buffer.from(b64, 'base64'));
console.log('كُتب المفتاح: ' + keystorePath + ' (' + readFileSync(keystorePath).length + ' بايت)');

let g = readFileSync(gradlePath, 'utf8');

if (!/signingConfigs\s*\{/.test(g)) {
  const block = [
    '    signingConfigs {',
    '        dvos {',
    "            storeFile file('dvos.keystore')",
    "            storePassword System.getenv('DVOS_KEYSTORE_PASS')",
    "            keyAlias System.getenv('DVOS_KEY_ALIAS') ?: 'dvos'",
    "            keyPassword System.getenv('DVOS_KEY_PASS') ?: System.getenv('DVOS_KEYSTORE_PASS')",
    '        }',
    '    }',
    '',
  ].join('\n');
  g = g.replace(/android\s*\{/, (m) => m + '\n' + block);
}

if (!/debug\s*\{\s*signingConfig\s+signingConfigs\.dvos/.test(g)) {
  if (/buildTypes\s*\{/.test(g)) {
    g = g.replace(/buildTypes\s*\{/, (m) => m + '\n        debug {\n            signingConfig signingConfigs.dvos\n        }');
  } else {
    g = g.replace(/android\s*\{/, (m) => m + '\n    buildTypes {\n        debug {\n            signingConfig signingConfigs.dvos\n        }\n    }\n');
  }
}

writeFileSync(gradlePath, g);
console.log('ضُبط توقيع debug على المفتاح الثابت (alias: ' + alias + ').');
