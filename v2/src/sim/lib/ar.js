// قواعد العدد العربية: صفر «لا رؤوس»، واحد «رأس واحد»، اثنان «رأسان»، 3-10 «رؤوس»، 11+ «رأسًا».
export function countHeads(n) {
  const v = Math.max(0, Math.round(Number(n) || 0));
  if (v === 0) return 'لا رؤوس';
  if (v === 1) return 'رأس واحد';
  if (v === 2) return 'رأسان';
  if (v <= 10) return `${v} رؤوس`;
  return `${v} رأسًا`;
}

// نفس القاعدة لأي معدود مذكّر في اللوحة (موظف مثلًا).
// zero: صيغة الصفر حين يختلف جمعها عن صيغة 11+ («لا موظفين» لا «لا موظفًا»).
export function countNoun(n, one, two, few, many, zero) {
  const v = Math.max(0, Math.round(Number(n) || 0));
  if (v === 0) return zero || `لا ${many}`;
  if (v === 1) return one;
  if (v === 2) return two;
  if (v <= 10) return `${v} ${few}`;
  return `${v} ${many}`;
}
