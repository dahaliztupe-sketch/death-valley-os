// العواقب المؤجلة (ميزة 2): قرار اليوم يعود بعد شهرين أو ثلاثة بحدث يسمّي القرار.
// حتمية: لا تستهلك العشوائية. الشرط على حالة الشركة وقت العودة. قابلة للعكس: احذف الملف واستدعاءه من sim.js.
const E = {
  overwork: { delay: 2, make: () => ({ d: { health: -8, mental: -6 }, t: 'الإرهاق وصل متأخرًا كعادته. جسدك يدفع فاتورة السهر.' }) },
  rest: { delay: 2, make: () => ({ d: { health: 3, mental: 3 }, t: 'أثر الراحة ظهر: ذهن أصفى وقرارات أهدأ.' }) },
  dirty_trick: { delay: 3, make: () => ({ d: { reputation: -10 }, t: 'الإشاعة ارتدت. صحفي تتبّع المصدر ووصل إليك.' }) },
  layoff: { delay: 2, make: () => ({ d: { morale: -6 }, t: 'الناجون من التسريح لم ينسوا. الولاء يتآكل بصمت.' }) },
  raise_prices: { delay: 2, make: (s) => s.pmf >= 40
    ? { d: { mrr: Math.round(Math.max(150, s.mrr * 0.08)), reputation: 1 }, t: 'من بقي بعد رفع السعر يدفع بلا تردد. الإيراد ارتفع.' }
    : { d: { mrr: -Math.round(Math.max(100, s.mrr * 0.1)), pmf: -2 }, t: 'منتج بلا ملاءمة سوق يتحمل سعرًا أعلى؟ العملاء غادروا بهدوء.' } },
  marketing: { delay: 2, make: (s) => s.pmf >= 45
    ? { d: { mrr: Math.round(Math.max(200, s.mrr * 0.06)) }, t: 'الحملة أثمرت متأخرة: عملاء جدد من القناة نفسها.' }
    : { d: { reputation: -2 }, t: 'الحملة انتهت ولم تترك أثرًا. الناس جرّبوا ولم يجدوا سببًا للبقاء.' } },
  refactor: { delay: 3, make: () => ({ d: { techDebt: -5, pmf: 2 }, t: 'تنظيف الكود يدفع الآن: إصدارات أسرع وأخطاء أقل.' }) },
  launch_feature: { delay: 2, make: (s) => s.techDebt < 40
    ? { d: { pmf: 3 }, t: 'الميزة التي أطلقتها استقرت. العملاء بدأوا يستخدمونها فعلًا.' }
    : { d: { techDebt: 4, mental: -2 }, t: 'الإطلاق السريع ترك ثقوبًا. الدين التقني يطلب سداده.' } },
  fundraise: { delay: 3, make: (s) => s.mrr < 2000
    ? { d: { mental: -5 }, t: 'المستثمرون يتصلون كل أسبوع يسألون عن الأرقام. الضغط لا يرحم.' }
    : { d: { reputation: 3 }, t: 'اسمك تردد في أوساط التمويل. بابٌ فُتح.' } },
  partnership: { delay: 3, make: (s) => s.reputation >= 50
    ? { d: { reputation: 4, mrr: Math.round(Math.max(100, s.mrr * 0.04)) }, t: 'الشراكة بدأت تفتح أبوابًا عند الشريك.' }
    : { d: { pmf: -2 }, t: 'الشريك الأكبر يملي شروطه. أنت تابع لا شريك.' } },
  expand: { delay: 3, make: () => ({ d: { cash: -2500 }, t: 'تكاليف السوق الجديد وصلت: امتثال ومحاسبة وتسويق محلي.' }) },
  cut_costs: { delay: 2, make: () => ({ d: { morale: -4 }, t: 'التقشف يظهر على وجوه الفريق: لا قهوة، لا تدريب، لا أمان.' }) },
  focus_retention: { delay: 2, make: (s) => ({ d: { mrr: Math.round(Math.max(120, s.mrr * 0.05)), reputation: 2 }, t: 'العملاء الذين أصغيت لهم جلبوا آخرين.' }) },
};

export const ECHO_INTENTS = Object.keys(E);

// يجدول صدى لقرار هذا الشهر (مرة واحدة لكل قرار).
export function scheduleEcho(state) {
  state.echoes = state.echoes || [];
  const last = (state.decisionsLog || [])[state.decisionsLog.length - 1];
  if (!last || last.month !== state.month || last.echoed || !E[last.intent]) return;
  last.echoed = true;
  state.echoes.push({ due: state.month + E[last.intent].delay, intent: last.intent, from: last.month, text: last.text });
}

// يعيد الأصداء المستحقة هذا الشهر: [{ line, deltas }]. تُزال من الطابور.
export function dueEchoes(state) {
  const out = [], keep = [];
  for (const e of state.echoes || []) {
    if (e.due <= state.month) {
      const r = E[e.intent].make(state);
      out.push({ line: `صدى قرارك في الشهر ${e.from} («${String(e.text).slice(0, 36)}»): ${r.t}`, deltas: r.d, intent: e.intent });
    } else keep.push(e);
  }
  state.echoes = keep;
  return out;
}
