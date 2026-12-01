// أرقام واقعية موثقة من مصادر عامة، قُرئت من صفحاتها مباشرة. لا شيء هنا مخترع.
// تُستخدم في: تقرير النهاية (المقارنة بالواقع)، شريط الأخبار، ومعايرة التوازن (tools/balance-sim.mjs).
// كل رقم له رابط ووصف دقيق لما يقيسه (مجتمع العينة مهم: لا تعمم أبعد منه).

export const REAL = {
  bls: {
    url: 'https://www.bls.gov/opub/ted/2024/34-7-percent-of-business-establishments-born-in-2013-were-still-operating-in-2023.htm',
    publisher: 'مكتب إحصاءات العمل الأمريكي (BLS) — The Economics Daily، 12 يناير 2024',
    scope: 'كل المنشآت الخاصة في الولايات المتحدة التي وُلدت في مارس 2013 (وليست شركات تقنية فقط)',
    survival: { y1: 79.6, y2: 68.9, y3: 61.4, y5: 50.6, y10: 34.7 },
  },
  cbi: {
    url: 'https://www.cbinsights.com/research/startup-failure-reasons-top/',
    publisher: 'CB Insights — Why Startups Fail: Top 9 Reasons، 5 مارس 2026',
    scope: '431 شركة ناشئة مدعومة برأس مال جريء أغلقت منذ 2023 (385 منها أمكن تحديد أسبابها)؛ الأسباب متعددة فمجموعها يتجاوز 100%',
    reasons: { capital: 70, pmf: 43, timing: 29, unitEconomics: 19 },
    shrinkingHeadcountShare: 'ثلثا الشركات كان عدد موظفيها يتناقص في الأشهر الستة الأخيرة',
    smallAtDeath: 'قرابة ثلث الشركات أغلقت وفيها 10 موظفين أو أقل',
  },
  egypt: {
    ahram: {
      url: 'https://english.ahram.org.eg/NewsContent/3/1239/560513/Business/Tech/Egyptian-startups-attract--mln-in-investments-in--.aspx',
      publisher: 'Ahram Online عن بيان وزارة التخطيط، 15 يناير 2026',
      fact: 'جذبت الشركات الناشئة المصرية 614 مليون دولار في 2025 (استثمارات مباشرة وتمويل دين)، بزيادة 51% عن 2024.',
      usd: 614, growthPct: 51,
    },
    magnitt: {
      url: 'https://enterpriseam.com/egypt/2026/01/13/egypt-closed-69-vc-transactions-last-year-the-most-among-its-african-peers/',
      publisher: 'Enterprise عن تقرير MAGNiTT للأسواق الناشئة، 13 يناير 2026',
      fact: 'حصلت مصر على 304 ملايين دولار من رأس المال الجريء عبر 69 صفقة في 2025، بانخفاض 11% سنويًا، وهي الأعلى عددًا بين الدول الأفريقية.',
      usd: 304, deals: 69,
    },
    note: 'الرقمان يقيسان أشياء مختلفة (الأول يشمل الدين، والثاني رأس مال جريء فقط) فلا يُجمعان ولا يُقارنان مباشرة.',
  },
};

// سطور أخبار واقعية لشريط الأخبار (قالب + رقم موثق + مصدر)
export const REAL_TICKER = [
  `واقع: 79.6% فقط من المنشآت الأمريكية الجديدة بقيت بعد سنة، و68.9% بعد سنتين (BLS).`,
  `واقع: بعد خمس سنوات تبقى نصف المنشآت تقريبًا (50.6%)، وبعد عشر 34.7% (BLS).`,
  `واقع: «نفاد رأس المال» ذُكر في 70% من إغلاقات شركات الاستثمار الجريء منذ 2023، لكنه غالبًا النهاية لا السبب (CB Insights).`,
  `واقع: عدم ملاءمة المنتج للسوق في 43% من الإغلاقات، وسوء التوقيت 29%، واقتصاديات الوحدة 19% (CB Insights).`,
  `واقع: الشركات الناشئة المصرية جذبت 614 مليون دولار في 2025، بزيادة 51% (وزارة التخطيط عبر Ahram Online).`,
  `واقع: 69 صفقة رأس مال جريء في مصر في 2025 بإجمالي 304 ملايين دولار، الأعلى عددًا أفريقيًا (MAGNiTT عبر Enterprise).`,
];

// مقارنة نتيجة اللاعب بالواقع (نص يُضاف لتقرير النهاية)
export function realityComparison(months, victory) {
  const b = REAL.bls.survival;
  const lines = [];
  if (victory) lines.push(`بلغت ${months} شهرًا. في الواقع بقي ${b.y2}% فقط من المنشآت الأمريكية الجديدة بعد سنتين (BLS). أنت في الجانب الأقل ازدحامًا.`);
  else if (months <= 12) lines.push(`أغلقت خلال ${months} شهرًا. في الواقع ${(100 - b.y1).toFixed(1)}% من المنشآت الأمريكية الجديدة لا تتجاوز سنتها الأولى (BLS). لست وحدك.`);
  else lines.push(`أغلقت بعد ${months} شهرًا. في الواقع ${(100 - b.y2).toFixed(1)}% من المنشآت الأمريكية الجديدة لا تتجاوز سنتين (BLS).`);
  lines.push(`ومن أسباب الإغلاق عند شركات الاستثمار الجريء: ملاءمة السوق ${REAL.cbi.reasons.pmf}%، توقيت ${REAL.cbi.reasons.timing}%، اقتصاديات الوحدة ${REAL.cbi.reasons.unitEconomics}% (CB Insights).`);
  return lines;
}
