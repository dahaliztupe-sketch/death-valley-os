// المنافسون المحاكاة: شركات مسماة بذاكرة، تتحرك كل شهر وتظهر في شريط الأخبار.

export function initRivals(rng) {
  return [
    { id: 'namou', name: 'نمو', aggression: 0.7, cash: 80000, pmf: 45, lastMove: 'توسعت في السوق الخليجي', steals: 0 },
    { id: 'qafza', name: 'قفزة', aggression: 0.5, cash: 45000, pmf: 35, lastMove: 'أطلقت عروض أسعار مجانية', steals: 0 },
    { id: 'madar', name: 'مدار', aggression: 0.9, cash: 120000, pmf: 55, lastMove: 'عيّنت مدير منتجات من عملاق تقني', steals: 0 },
  ];
}

const IDLE_MOVES = [
  r => `«${r.name}» وقّعت عقدًا حكوميًا كبيرًا.`,
  r => `«${r.name}» خفّضت أسعارها 20% لفترة محدودة.`,
  r => `«${r.name}» توظّف 5 مطورين جدد.`,
  r => `«${r.name}» حصلت على تغطية صحفية واسعة.`,
  r => `«${r.name}» أطلقت ميزة ذكاء اصطناعي تجريبية.`,
  r => `شائعات: «${r.name}» تفاوض على جولة تمويل جديدة.`,
  r => `«${r.name}» أوقفت دعم العملاء الصغار وركّزت على الشركات.`,
];

// دور المنافسين: أخبار + ضغط حقيقي أحيانًا. يردون على قوتك وضعفك.
export function rivalsTurn(state, rng) {
  const ticker = [];
  for (const r of state.rivals) {
    r.pmf = Math.max(5, Math.min(95, r.pmf + rng.int(-3, 4)));
    r.cash += rng.int(-8000, 12000);
    if (rng.chance(r.aggression * 0.45)) {
      // تحرك عدائي ضدك تحديدًا
      if (r.aggression > 0.6 && state.pmf > 40 && rng.chance(0.4)) {
        r.steals += 1;
        state.pmf = Math.max(0, state.pmf - 3);
        ticker.push(`«${r.name}» نسخت أحدث ميزة لديك وأطلقتها أسرع منك.`);
      } else if (state.mrr > 800 && rng.chance(0.4)) {
        const hit = Math.round(state.mrr * 0.07);
        state.mrr -= hit;
        ticker.push(`حرب أسعار: «${r.name}» تستهدف عملاءك بعروض أرخص.`);
      } else if (state.employees.length && rng.chance(0.3)) {
        const target = rng.pick(state.employees);
        target.loyalty = Math.max(0, target.loyalty - 8);
        ticker.push(`«${r.name}» تحاول اصطياد ${target.name} من فريقك.`);
      } else {
        ticker.push(rng.pick(IDLE_MOVES)(r));
      }
      r.lastMove = 'تحرك عدائي';
    } else if (rng.chance(0.5)) {
      ticker.push(rng.pick(IDLE_MOVES)(r));
      r.lastMove = 'توسع هادئ';
    }
  }
  return ticker;
}
