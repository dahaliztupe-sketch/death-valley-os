// أهداف الشهر، الإنجازات، سطر السبب والأثر، ورائد المسار الأقرب (مقارنة بالنبرة فقط، لا ادعاء تطابق).
import { actOf } from './endings.js';
import { ensureProg, addXp } from './skills.js';
import { computeBurn } from '../engine/state.js';
import { founderById } from './founders.js';

export function monthGoal(state) {
  const act = actOf(state.month);
  const g = baseGoal(state);
  return state.month > 12 ? `${act.name.split(':')[0]}: ${g.replace(/^هدف الشهر: /, '')}` : g;
}

function baseGoal(state) {
  const burn = Math.max(1, computeBurn(state));
  const runway = burn && state.mrr < burn ? state.cash / (burn - state.mrr) : 99;
  if (state.cash < 0) return 'هدف الشهر: أوقف النزيف فورًا، فالسيولة سالبة.';
  if (runway < 3) return 'هدف الشهر: أطل المدرج، اقطع كلفة أو ارفع الإيراد قبل أن تنفد السيولة.';
  if (state.mrr < 1000) return 'هدف الشهر: بلوغ إيراد شهري $1,000 (أول إنجاز كبير).';
  if (state.pmf < 40) return 'هدف الشهر: ارفع ملاءمة السوق فوق 40% قبل أي توسع.';
  if (state.mrr < 5000) return 'هدف الشهر: بلوغ إيراد شهري $5,000.';
  if (state.techDebt > 60) return 'هدف الشهر: خفف الدين التقني تحت 60 قبل أن يخنق الخادم والفريق.';
  return 'هدف الشهر: ثبّت النمو واحذر الأزمات الكبرى.';
}

export const ACHIEVEMENTS = [
  { id: 'first1k', name: 'أول ألف', desc: 'إيراد شهري 1,000$', xp: 30, ok: (s) => s.mrr >= 1000 },
  { id: 'first5k', name: 'خمسة آلاف', desc: 'إيراد شهري 5,000$', xp: 60, ok: (s) => s.mrr >= 5000 },
  { id: 'month6', name: 'نصف سنة', desc: 'بلغت الشهر 6 حيًا', xp: 30, ok: (s) => s.month >= 6 },
  { id: 'month12', name: 'سنة كاملة', desc: 'بلغت الشهر 12 حيًا', xp: 60, ok: (s) => s.month >= 12 },
  { id: 'month24', name: 'سنتان', desc: 'بلغت الشهر 24 حيًا', xp: 90, ok: (s) => s.month >= 24 },
  { id: 'month36', name: 'ثلاث سنوات', desc: 'بلغت الشهر 36 حيًا', xp: 120, ok: (s) => s.month >= 36 },
  { id: 'month48', name: 'أربع سنوات', desc: 'بلغت الشهر 48 حيًا', xp: 150, ok: (s) => s.month >= 48 },
  { id: 'team5', name: 'فريق من خمسة', desc: 'خمسة موظفين معًا', xp: 40, ok: (s) => s.employees.length >= 5 },
  { id: 'cowork', name: 'خرجت من المرآب', desc: 'انتقلت إلى مرحلة أعلى', xp: 30, ok: (s) => s.stage !== 'garage' },
  { id: 'cash50', name: 'خمسون ألفًا', desc: 'سيولة 50,000$', xp: 50, ok: (s) => s.cash >= 50000 },
];
export function checkAchievements(state, log) {
  const p = ensureProg(state); p.ach = p.ach || [];
  for (const a of ACHIEVEMENTS) {
    if (!p.ach.includes(a.id) && a.ok(state)) { p.ach.push(a.id); addXp(state, a.xp); if (log) log.push(`إنجاز: «${a.name}» (+${a.xp} خبرة).`); }
  }
}

// لماذا تغيرت السيولة هذا الشهر؟ سطر واحد يربط السبب بالأثر
export function causeLine(state, burn, salaries) {
  const net = state.mrr - burn;
  if (net >= 0) return `السبب: الإيراد ($${state.mrr.toLocaleString('en-US')}) غطى الحرق، فالسيولة ارتفعت.`;
  const share = burn ? Math.round(salaries / burn * 100) : 0;
  const big = share >= 50 ? `الرواتب ${share}% من الحرق` : state.techDebt > 70 ? 'الدين التقني ضاعف تكلفة الخادم' : 'الإيراد أقل من المصاريف الثابتة';
  return `السبب: ${big}، والعجز الشهري $${Math.abs(net).toLocaleString('en-US')}.`;
}

const TONE_FOUNDER = { honor: 'walker', cheap: 'li', bold: 'ma', cautious: 'honda', harsh: 'chung', smart: 'koum' };
export function closestFounder(state) {
  const t = (state.stats && state.stats.tones) || {};
  const top = Object.entries(t).sort((a, b) => b[1] - a[1])[0];
  if (!top || !top[1]) return null;
  const f = founderById(TONE_FOUNDER[top[0]]);
  return f ? `أكثر نبرة في قراراتك كانت «${({ honor: 'الشرف', cheap: 'التقشف', bold: 'الجرأة', cautious: 'الحذر', harsh: 'الصرامة', smart: 'الدهاء' })[top[0]]}». أقرب بطاقة لها في أرشيف الرواد: ${f.name}. هذه مقارنة بالنبرة فقط، لا ادعاء تشابه في حياة أحد (${f.src}).` : null;
}
