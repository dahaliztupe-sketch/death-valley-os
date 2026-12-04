// حماية عالم الشخصيات (بند ML 3): معدل الاستقالة الفردية عند اللاعب الحذر يبقى قرب نطاق JOLTS،
// والعلاقات والذاكرة لا تنقلب إلى قوة مهيمنة. بذور ثابتة. المصدر: BLS JOLTS جداول 20 و22 (2023-2025).
import { measure } from '../tools/npc-measure.mjs';
let failures = 0;
const check = (n, c, d = '') => { if (c) console.log('PASS ' + n); else { console.error('FAIL ' + n + ' ' + d); failures++; } };
const on = measure('prudent', 250, false), off = measure('prudent', 250, true);
// واقع JOLTS (نسبة شهرية): استقالات المعلومات 1.3-1.5، الخدمات المهنية 2.3-2.6؛ مجمل الانفصالات المهنية 4.4-4.6
check('prudent: الاستقالة/موظف-شهر ضمن [1.5, 4.5]', on.quitPctPerEmpMonth >= 1.5 && on.quitPctPerEmpMonth <= 4.5, JSON.stringify(on));
check('العلاقات لا تضاعف الاستقالات (≤ ضعف التجريد)', on.quitPctPerEmpMonth <= off.quitPctPerEmpMonth * 2, JSON.stringify([on, off]));
check('العلاقات لا تكسر قيد البقاء (فرق ≤ 8 نقاط)', Math.abs(on.survival60 - off.survival60) <= 8, JSON.stringify([on, off]));
if (failures) { console.error(failures + ' FAILURES'); process.exit(1); } else console.log('ALL PASS');
