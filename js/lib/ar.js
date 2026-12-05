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
export function countNoun(n, one, two, few, many) {
  const v = Math.max(0, Math.round(Number(n) || 0));
  if (v === 0) return `لا ${many}`;
  if (v === 1) return one;
  if (v === 2) return two;
  if (v <= 10) return `${v} ${few}`;
  return `${v} ${many}`;
}
