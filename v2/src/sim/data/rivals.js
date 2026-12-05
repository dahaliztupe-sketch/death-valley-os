// المنافسون المحاكاة: شركات مسماة بذاكرة، تتحرك كل شهر وتظهر في شريط الأخبار.

import { onQuitEcho } from '../engine/relations.js';

// لكل منافس مؤسس خيالي باسم ووجه ثابتين: هوية بصرية تظهر في بطاقات التفاوض والرد.
// الوجه يُرسم من مخزون البورتريهات نفسه مع شارة باسم الشركة لتمييزه عن الموظفين.
export function initRivals(rng) {
  return [
    { id: 'namou', name: 'نماء', aggression: 0.7, cash: 80000, pmf: 45, lastMove: 'توسعت في السوق الخليجي', steals: 0, relation: 0, founder: 'جاد', face: { seed: 6 } },
    { id: 'qafza', name: 'وثبة', aggression: 0.5, cash: 45000, pmf: 35, lastMove: 'أطلقت عروض أسعار مجانية', steals: 0, relation: 0, founder: 'ريم', face: { seed: 3, female: true } },
    { id: 'madar', name: 'مدار', aggression: 0.9, cash: 120000, pmf: 55, lastMove: 'عيّنت مدير منتجات من عملاق تقني', steals: 0, relation: 0, founder: 'سامر', face: { seed: 9 } },
  ];
}

// مؤسسو الوافدين الجدد: أسماء خيالية تُسند حتميًا من شهر الدخول (بلا سحب من مولد العشوائية)
const ENTRANT_FOUNDERS = [
  { founder: 'ليث', face: { seed: 2 } },
  { founder: 'هبة', face: { seed: 5, female: true } },
  { founder: 'باسل', face: { seed: 11 } },
  { founder: 'سلمى', face: { seed: 1, female: true, hijab: true } },
];

// هوية المنافس للعرض والسرد: تُقرأ من الكائن، وتُشتق حتميًا للحفظات القديمة التي سبقت الأسماء
export function rivalIdentity(r) {
  if (!r) return { founder: '', face: { seed: 1 } };
  if (r.founder && r.face) return { founder: r.founder, face: r.face };
  const known = { namou: ['جاد', { seed: 6 }], qafza: ['ريم', { seed: 3, female: true }], madar: ['سامر', { seed: 9 }] };
  if (known[r.id]) return { founder: known[r.id][0], face: known[r.id][1] };
  let h = 0; for (const ch of String(r.id || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const e = ENTRANT_FOUNDERS[h % ENTRANT_FOUNDERS.length];
  return { founder: e.founder, face: e.face };
}

const IDLE_MOVES = [
  r => `«${r.name}» وقّعت عقدًا حكوميًا كبيرًا.`,
  r => `«${r.name}» خفّضت أسعارها 20% لفترة محدودة.`,
  r => `${rivalIdentity(r).founder} من «${r.name}» في مقابلة: «نوظّف من يؤمن بالرحلة لا من يبحث عن راتب».`,
  r => `«${r.name}» حصلت على تغطية صحفية واسعة.`,
  r => `«${r.name}» أطلقت ميزة ذكاء اصطناعي تجريبية.`,
  r => `شائعات: «${r.name}» تفاوض على جولة تمويل جديدة، واسم ${rivalIdentity(r).founder} يتردد في الصحافة أكثر من المعتاد.`,
  r => `«${r.name}» أوقفت دعم العملاء الصغار وركّزت على الشركات.`,
];

// أسماء الشركات الناشئة البديلة عند سقوط منافس
const NEW_ENTRANTS = ['وثبة', 'سهم', 'رافد', 'منحى', 'زخم'];

// دور المنافسين: أخبار + ضغط حقيقي أحيانًا. يردون على قوتك وضعفك.
// المنافسون لاعبون حقيقيون: ينزفون، يفلسون، يثأرون إذا لعبت قذرًا، ويستفزهم نموك.
export function rivalsTurn(state, rng) {
  const ticker = [];
  // تحالف المنافسين: لمدة 3 أشهر يتحركون ضدك بتزامن أقسى
  const allied = (state.flags.allianceMonths || 0) > 0;
  if (allied) {
    state.flags.allianceMonths -= 1;
    if (rng.chance(0.5)) {
      const hit = Math.round(state.mrr * 0.06);
      state.mrr = Math.max(0, state.mrr - hit);
      ticker.push('التحالف يضغط: عروض منافسة متزامنة انتزعت جزءًا من عملائك هذا الشهر.');
    }
    if (state.flags.allianceMonths === 0) ticker.push('تحالف المنافسين تفكك؛ كل منهم عاد لحساباته الخاصة.');
  }
  // درع العائد يُحسب مرة في الشهر: ورشته تخفت مع الوقت
  if ((state.flags.poachShieldMonths || 0) > 0) {
    state.flags.poachShieldMonths -= 1;
    if (state.flags.poachShieldMonths === 0) ticker.push('أثر ورشة العائد يخفت؛ الفريق نسي التفاصيل وعروض الاصطياد عادت تقرأ كما كانت.');
  }
  for (const r of [...state.rivals]) {
    // هوية المؤسس المنافس: تُسمّيه الأسطر وتضبط تصريف الأفعال مع نوعه
    const rid = rivalIdentity(r); const f = rid.founder; const fem = !!(rid.face && rid.face.female);
    // إفلاس المنافس: سوقك يلتقط عملاءه
    if (r.cash <= 0) {
      state.rivals = state.rivals.filter(x => x.id !== r.id);
      state.pmf = Math.min(100, state.pmf + 3);
      state.mrr += Math.round(state.mrr * 0.05);
      ticker.push(`${f ? `${f} ${fem ? 'أعلنت' : 'أعلن'} إفلاس «${r.name}»` : `«${r.name}» أعلنت إفلاسها`}. عملاؤها يبحثون عن بديل، وبعضهم قرأ اسمك.`);
      // وافد جديد جائع يدخل السوق بعد شهر
      const name = rng.pick(NEW_ENTRANTS.filter(n => !state.rivals.some(x => x.name === n)));
      const idf = ENTRANT_FOUNDERS[state.month % ENTRANT_FOUNDERS.length];
      const efem = !!(idf.face && idf.face.female);
      state.rivals.push({ id: `entrant-${state.month}`, name, aggression: 0.8, cash: 25000, pmf: 25, lastMove: 'دخلت السوق بجولة ملاكية', steals: 0, hungry: 2, relation: 0, founder: idf.founder, face: { ...idf.face } });
      ticker.push(`${idf.founder} ${efem ? 'تدخل' : 'يدخل'} السوق بشركة «${name}» وجولة ملاكية، ${efem ? 'واعدةً' : 'واعدًا'} بـ«طريقة مختلفة تمامًا».`);
      continue;
    }
    // الثأر: منافس ضربته بحيلة قذرة يرد أعنف لشهرين
    if (r.retaliate > 0) {
      r.retaliate -= 1;
      if (rng.chance(0.6)) {
        const hit = Math.round(state.mrr * 0.08);
        state.mrr = Math.max(0, state.mrr - hit);
        state.reputation = Math.max(0, state.reputation - 3);
        ticker.push(`${f ? `${f} ${fem ? 'ترد' : 'يرد'}` : `«${r.name}» ترد`} على حملتك القذرة: عروض مجانية لعملائك وحديث سيئ عنك في المجالس المغلقة.`);
        continue;
      }
    }
    // علاقة الشركة بالمنافس تنجرف نحو الحياد ببطء: الضغائن تبرد والسوق ينشغل (حتمي بلا سحب عشوائي)
    r.relation = r.relation || 0;
    r.relation = r.relation > 0 ? Math.max(0, r.relation - 2) : Math.min(0, r.relation + 2);
    // حرب معلنة: عداء عميق يثبت العدائية على أقصاها حتى تبرد العلاقة
    if (r.relation <= -50 && !r.declaredWar) {
      r.declaredWar = true;
      ticker.push(`${f ? `${f}، ${fem ? 'مؤسِّسة' : 'مؤسس'} «${r.name}»، ${fem ? 'أعلنتها' : 'أعلنها'} حربًا مفتوحة عليك` : `«${r.name}» أعلنتها حربًا مفتوحة عليك`}: لم يعد الأمر سوقًا، صار شخصيًا.`);
    }
    if (r.declaredWar) {
      r.aggression = Math.max(r.aggression, 0.9);
      if (r.relation > -30) { r.declaredWar = false; ticker.push(`${f ? `جبهة ${f} هدأت` : `«${r.name}» هدأت جبهتها`}؛ الحرب المعلنة انتهت بهدوء.`); }
    }
    // علاقة طيبة تثمر: اسمك الطيب لديهم يجلب احترام السوق كل أربعة أشهر
    if (r.relation >= 20 && state.month % 4 === 0) {
      state.reputation = Math.min(100, (state.reputation || 0) + 2);
      ticker.push(`${f ? `علاقتك الطيبة بـ${f} وفريق «${r.name}»` : `علاقتك الطيبة بـ«${r.name}»`} تثمر: الناس تحب منافسين يحترمون بعضهم، وسمعتك تكبر.`);
    }
    // الوافد الجائع يهاجم بلا حساب
    if (r.hungry > 0) { r.hungry -= 1; r.aggression = 0.9; }
    r.pmf = Math.max(5, Math.min(95, r.pmf + rng.int(-3, 4)));
    r.cash += rng.int(-8000, 12000);
    // هدنة مكتوبة: لا تحركات عدائية طالما الورقة سارية، والشهور تُخصم حتى تنتهي
    if ((r.truceMonths || 0) > 0) {
      r.truceMonths -= 1;
      if (rng.chance(0.5)) { ticker.push(rng.pick(IDLE_MOVES)(r)); r.lastMove = 'ملتزم بالهدنة'; }
      if (r.truceMonths === 0) ticker.push(`انتهت هدنة الاصطياد بينك وبين ${f ? `${f} من «${r.name}»` : `«${r.name}»`}؛ السوق عاد لقواعده القديمة.`);
    } else if (rng.chance(r.aggression * (allied ? 0.6 : 0.45))) {
      // تحرك عدائي ضدك تحديدًا
      if (r.aggression > 0.6 && state.pmf > 40 && rng.chance(0.4)) {
        r.steals += 1;
        state.pmf = Math.max(0, state.pmf - 3);
        ticker.push(`${f ? `${f} ${fem ? 'نسخت' : 'نسخ'} أحدث ميزة لديك و${fem ? 'أطلقتها' : 'أطلقها'} أسرع منك` : `«${r.name}» نسخت أحدث ميزة لديك وأطلقتها أسرع منك`}.`);
      } else if (state.mrr > 800 && rng.chance(0.4)) {
        const hit = Math.round(state.mrr * 0.07);
        state.mrr -= hit;
        ticker.push(`حرب أسعار: ${f ? `${f} ${fem ? 'تستهدف' : 'يستهدف'} عملاءك بعروض أرخص` : `«${r.name}» تستهدف عملاءك بعروض أرخص`}.`);
      } else if (state.employees.length && rng.chance(0.3)) {
        const target = rng.pick(state.employees);
        // درع العائد: فريق تعلّم نص العرض مسبقًا يخسر ولاءً أقل ولا يُصطاد
        const shielded = (state.flags.poachShieldMonths || 0) > 0;
        target.loyalty = Math.max(0, target.loyalty - (shielded ? 3 : 8));
        if (target.loyalty <= 8 && !shielded) {
          // الاصطياد ينجح: الموظف المهزوز يعبر إلى المنافس ويُسجَّل لقوس مواجهة لاحق
          state.employees = state.employees.filter(e => e.id !== target.id);
          state.defectors = (Array.isArray(state.defectors) ? state.defectors : []).concat({ id: target.id, name: target.name, face: target.face, role: target.role, female: !!(target.face && target.face.female), salary: target.salary, skill: target.skill, trait: target.trait, rivalId: r.id, month: state.month, faced: 0 }).slice(-5);
          // يحمل معه ما تعلمه من دفترك: خطة «${r.name}» القادمة تشبه ما بيعت به، فتضعف فرادتك
          r.pmf = Math.min(95, r.pmf + 3);
          state.pmf = Math.max(0, state.pmf - 3);
          state.reputation = Math.max(0, (state.reputation || 0) - 1);
          onQuitEcho(state, target, ticker);
          const tfem = !!(target.face && target.face.female);
          ticker.push(`${target.name} ${tfem ? 'وافقت على عرض' : 'وافق على عرض'} ${f || `«${r.name}»`}: ${tfem ? 'خرجت' : 'خرج'} من مكتبك اليوم، ${tfem ? 'وتدخل' : 'ويدخل'} مكتب «${r.name}» غدًا.`);
        } else if (shielded) {
          ticker.push(`${f ? `${f} ${fem ? 'حاولت' : 'حاول'} اصطياد ${target.name}` : `«${r.name}» حاولت اصطياد ${target.name}`}، لكن الفريق عرف نص العرض من ورشة العائد وردّه بهدوء.`);
        } else {
          ticker.push(`${f ? `${f} ${fem ? 'تحاول' : 'يحاول'} اصطياد ${target.name} من فريقك` : `«${r.name}» تحاول اصطياد ${target.name} من فريقك`}.`);
        }
      } else {
        ticker.push(rng.pick(IDLE_MOVES)(r));
      }
      r.lastMove = 'تحرك عدائي';
    } else if (rng.chance(0.5)) {
      ticker.push(rng.pick(IDLE_MOVES)(r));
      r.lastMove = 'توسع هادئ';
    }
    // المنافس يشم تسارعك: لو نما إيرادك بقوة، يرفع عدائيته
    if (state.mrr > 3000 && r.aggression < 0.85) r.aggression = Math.min(0.85, r.aggression + 0.05);
  }
  return ticker;
}
