// خلفيات المؤسس عند التأسيس — بدايات مختلفة وأساليب لعب مختلفة.

export const BACKGROUNDS = [
  {
    id: 'dropout',
    name: 'المتسرب الجامعي',
    desc: 'تركت الجامعة لتبني حلمك. كودك ممتاز، لكن جيبك فارغ ولا يعرفك أحد.',
    cash: 12000, pmf: 25, reputation: 5,
    skills: { dev: 8, design: 5, marketing: 3, sales: 3 },
    health: 90, mental: 85,
    candidateCostMult: 1.1,
    stressTakenMult: 1.0,
  },
  {
    id: 'corporate',
    name: 'الموظف السابق',
    desc: 'سنوات في شركة كبرى علمتك اللعبة وتركت لك مدخرات وعلاقات. لكنك لم تذق الجوع الحقيقي بعد.',
    cash: 22000, pmf: 20, reputation: 12,
    skills: { dev: 5, design: 4, marketing: 6, sales: 6 },
    health: 85, mental: 80,
    candidateCostMult: 1.0,
    stressTakenMult: 1.0,
  },
  {
    id: 'rich-kid',
    name: 'ابن العائلة الميسورة',
    desc: 'شبكة أمان عائلية سمحت لك بالمخاطرة. المال ليس مشكلتك؛ إثبات أنك لست ابن أبوك هو المشكلة.',
    cash: 38000, pmf: 18, reputation: 8,
    skills: { dev: 3, design: 4, marketing: 5, sales: 5 },
    health: 88, mental: 92,
    candidateCostMult: 0.95,
    stressTakenMult: 1.3,
  },
];

export function backgroundById(id) {
  return BACKGROUNDS.find(b => b.id === id) || BACKGROUNDS[0];
}
