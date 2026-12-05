// المقاعد الوظيفية الثمانية + مقعد المستشار المدفوع.
// الوحدة تُعيد عنصرًا جاهزًا ولا تلمس DOM بنفسها: من يستدعيها يقرّر أين يُلحق.
// تقرأ فقط: state.seats (كائن seatId → employeeId) و state.advisor {name, cost, effect}.
// غياب أي منهما يعني كل المقاعد فارغة وبلا مستشار — لا نُنشئ الحقلين هنا.

import { el, fmtMoney } from '../lib/dom.js';
import { roleName, LEVELS } from '../data/employees.js';
import { functionOf } from '../engine/power.js';
import { sfx } from '../lib/sfx.js';

// ثمانية مقاعد وظيفية. المقعد ليس دورًا جديدًا: كل مقعد يسمّي دوره في js/data/employees.js
// ويربطه بثمن غيابه على الأنظمة القائمة (دين تقني، ملاءمة، إيراد، حرق، وقت المؤسس).
export const SEATS = [
  { id: 'tech', label: 'التقنية', role: 'dev',
    vacant: 'بلا أحد هنا: المهام التقنية تتأخر، والدين التقني يتراكم بلا من يراجعه.' },
  { id: 'product', label: 'المنتج', role: 'product',
    vacant: 'بلا أحد هنا: الميزات تُبنى بترتيب من يتكلم أعلى، والملاءمة تتحرك أبطأ.' },
  { id: 'design', label: 'التصميم', role: 'design',
    vacant: 'بلا أحد هنا: الواجهة تُشحن كما اتفق عليها في المكالمة، ومن يجرّبها أول مرة يدفع الثمن.' },
  { id: 'growth', label: 'النمو', role: 'growth',
    vacant: 'بلا أحد هنا: لا أحد يطارد القمع، والإيراد يبقى حيث تركه الشهر الماضي.' },
  { id: 'sales', label: 'المبيعات', role: 'sales',
    vacant: 'بلا أحد هنا: لا أحد يُغلق، والصفقات تبرد في البريد.' },
  { id: 'data', label: 'البيانات', role: 'data',
    vacant: 'بلا أحد هنا: القرارات تُبنى على حدس، والأرقام تُقرأ بعد فوات الأوان.' },
  { id: 'ops', label: 'العمليات', role: 'ops',
    vacant: 'بلا أحد هنا: كل شيء يمر بك أنت، ووقتك يصبح عنق الزجاجة.' },
  { id: 'finance', label: 'المالية', role: 'accounting',
    vacant: 'بلا أحد هنا: المصروف يخرج بلا مراجعة، والحرق يُكتشف متأخرًا.' },
];

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

// مستوى المقعد من رتبة الموظف الحقيقية (emp.level) على خمس درجات:
// intern→I، junior→II، senior→III، lead→IV، manager→V. الرتبة غير المعروفة أو الغائبة ⇒ I.
// الترتيب يُقرأ من LEVELS في js/data/employees.js، فإضافة رتبة هناك لا تكسر الخريطة.
// المهارة (emp.skill) لا تدخل الحساب: مدير بمهارة 2 يبقى V.
export function seatLevelRoman(employee) {
  const id = employee ? employee.level : null;
  if (!id) return ROMAN[0];
  const i = LEVELS.findIndex((l) => l.id === id);
  if (i < 0) return ROMAN[0];
  return ROMAN[Math.max(0, Math.min(ROMAN.length - 1, i))];
}

// الحرق الشهري الذي يضيفه المستشار: صفر بلا مستشار، وإلا تكلفته المعلنة.
export function advisorBurn(state) {
  const adv = state ? state.advisor : null;
  if (!adv) return 0;
  const cost = Number(adv.cost);
  return Number.isFinite(cost) ? cost : 0;
}

export function seatLabel(id) {
  for (const seat of SEATS) if (seat.id === id) return seat.label;
  return '';
}

function seatMap(state) {
  const seats = state ? state.seats : null;
  return seats && typeof seats === 'object' ? seats : {};
}

function employeesOf(state) {
  const list = state ? state.employees : null;
  return Array.isArray(list) ? list : [];
}

function employeeById(state, id) {
  if (!id) return null;
  for (const emp of employeesOf(state)) if (emp && emp.id === id) return emp;
  return null;
}

function seatOfEmployee(seats, empId) {
  for (const seat of SEATS) if (seats[seat.id] === empId) return seat.id;
  return '';
}

function advisorEffectLine(adv) {
  const eff = adv.effect;
  if (eff === null || eff === undefined) return 'أثره الرقمي غير محدد.';
  if (typeof eff === 'number') {
    return Number.isFinite(eff) ? `الأثر: ${eff > 0 ? '+' : ''}${eff} شهريًا.` : 'أثره الرقمي غير محدد.';
  }
  const text = String(eff).trim();
  return text ? `الأثر: ${text}` : 'أثره الرقمي غير محدد.';
}

// من على الرواتب وبلا مقعد: التوظيف لا يشغل مقعدًا بذاته، والفرق يجب أن يُقال
// بدل أن تقول البطاقة «بلا أحد هنا» وعندك ثلاثة على الرواتب.
export function unseatedEmployees(state) {
  const seats = seatMap(state);
  const seated = new Set(Object.values(seats).filter(Boolean));
  return ((state && state.employees) || []).filter((e) => e && e.id && !seated.has(e.id));
}

// سطر ملخّص المقاعد كنص واحد قابل للاختبار بلا DOM.
export function seatSummaryText(state) {
  const seats = seatMap(state);
  let filled = 0;
  for (const seat of SEATS) if (employeeById(state, seats[seat.id])) filled += 1;
  const adv = state ? state.advisor : null;
  const unseated = unseatedEmployees(state).length;
  return `${filled} من ${SEATS.length} مشغولة · ${SEATS.length - filled} فارغة · المستشار ${adv ? fmtMoney(advisorBurn(state)) + '/شهر' : 'غير موجود'}`
    + (unseated ? ` · ${unseated} على الرواتب بلا مقعد` : '');
}

// الإسناد التلقائي عند التوظيف: أول مقعد فاضي وظيفته تطابق وظيفة الدور.
// لا يمنع التوظيف إن لم يوجد مقعد: يعيد null ويبقى الموظف «بلا مقعد».
// لا يُستدعى عند التحميل — الحفظ القديم يبقى كما هو (قرار المستخدم 17:50).
export function autoSeatFor(state, emp) {
  if (!state || !emp || !emp.role) return null;
  const seats = seatMap(state);
  const fn = functionOf(emp.role);
  for (const seat of SEATS) {
    if (seats[seat.id]) continue;
    if (functionOf(seat.role) === fn) { seats[seat.id] = emp.id; return seat.id; }
  }
  return null;
}

// التسريح يفرّغ المقعد: أي مقعد يحمل معرّف الموظف يُحذف.
export function freeSeatOf(state, empId) {
  if (!state || !empId) return null;
  const seats = seatMap(state);
  let freed = null;
  for (const seat of SEATS) {
    if (seats[seat.id] === empId) { delete seats[seat.id]; freed = seat.id; }
  }
  return freed;
}

export function renderSeats(state, handlers) {
  const h = handlers || {};
  const seats = seatMap(state);
  const adv = state ? state.advisor : null;
  const readOnly = !!(state && state.gameOver);

  const root = el('div', 'seats-panel');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'المقاعد الوظيفية');

  root.appendChild(el('h2', 'section-title', 'المقاعد'));
  root.appendChild(el('p', 'seat-summary', seatSummaryText(state)));
  const unseated = unseatedEmployees(state);
  if (unseated.length) {
    root.appendChild(el('p', 'seat-unseated',
      `${unseated.length} من فريقك على الرواتب وبلا مقعد (${unseated.map((e) => e.name).slice(0, 3).join('، ')}). اضغط «عيّن موظفًا» في المقعد الذي يناسب دوره.`));
  }
  if (readOnly) root.appendChild(el('p', 'empty-note', 'انتهت الشركة. هذه اللوحة للقراءة فقط.'));

  const grid = el('div', 'cards-grid seats-grid');
  for (const seat of SEATS) grid.appendChild(seatCard(state, seat, h, readOnly));
  root.appendChild(grid);
  root.appendChild(advisorCard(state, h, readOnly));
  return root;
}

function seatCard(state, seat, h, readOnly) {
  const seats = seatMap(state);
  const emp = employeeById(state, seats[seat.id]);
  const card = el('div', emp ? 'panel seat' : 'panel seat seat-empty');
  card.setAttribute('data-seat', seat.id);
  card.appendChild(el('div', 'seat-label', seat.label));

  const actions = el('div', 'emp-actions');
  if (emp) {
    card.appendChild(el('div', 'seat-holder', emp.name ? String(emp.name) : 'بلا اسم'));
    card.appendChild(el('div', 'emp-role', `${roleName(emp.role)} · المستوى ${seatLevelRoman(emp)}`));
    card.appendChild(el('div', 'emp-salary', `${fmtMoney(emp.salary)}/شهر`));
    if (!readOnly) {
      const out = el('button', 'mini-btn danger', 'أفرغ المقعد');
      out.type = 'button';
      out.addEventListener('click', () => {
        sfx.click();
        if (typeof h.onVacate === 'function') h.onVacate(seat.id);
      });
      actions.appendChild(out);
    }
  } else {
    card.appendChild(el('div', 'seat-holder seat-none', 'فارغ'));
    card.appendChild(el('p', 'seat-cost', seat.vacant));
    if (!readOnly) {
      const pick = el('button', 'mini-btn', 'عيّن موظفًا');
      pick.type = 'button';
      let open = false;
      let sheet = null;
      const close = () => { open = false; if (sheet) sheet.remove(); };
      pick.addEventListener('click', () => {
        sfx.click();
        if (open) return;
        open = true;
        sheet = assignSheet(state, seat, h, close);
        card.appendChild(sheet);
      });
      actions.appendChild(pick);
    }
  }
  if (actions.children.length) card.appendChild(actions);
  return card;
}

function assignSheet(state, seat, h, close) {
  const sheet = el('div', 'seat-sheet');
  sheet.setAttribute('role', 'group');
  sheet.setAttribute('aria-label', `من يشغل مقعد ${seat.label}؟`);
  const seats = seatMap(state);
  const list = employeesOf(state);

  if (!list.length) {
    sheet.appendChild(el('p', 'empty-note', 'لا أحد في الشركة بعد. وظّف من سوق العمل، ثم عُد لتسكينه.'));
  } else {
    for (const emp of list) {
      if (!emp) continue;
      const here = seats[seat.id] === emp.id;
      const row = el('button', here ? 'seat-pick seat-pick-here' : 'seat-pick');
      row.type = 'button';
      row.appendChild(el('span', 'seat-pick-name', emp.name ? String(emp.name) : 'بلا اسم'));
      row.appendChild(el('span', 'seat-pick-meta', `${roleName(emp.role)} · ${seatLevelRoman(emp)} · ${fmtMoney(emp.salary)}/شهر`));
      if (here) {
        row.appendChild(el('span', 'seat-pick-note', 'هو هنا بالفعل'));
        row.disabled = true;
      } else {
        const from = seatOfEmployee(seats, emp.id);
        if (from) row.appendChild(el('span', 'seat-pick-note', `منقول من مقعد ${seatLabel(from)}`));
        else if (seat.role === emp.role) row.appendChild(el('span', 'seat-pick-note', 'دوره هنا'));
        row.addEventListener('click', () => {
          sfx.click();
          close();
          if (typeof h.onAssign === 'function') h.onAssign(seat.id, emp.id);
        });
      }
      sheet.appendChild(row);
    }
  }

  const cancel = el('button', 'mini-btn', 'إلغاء');
  cancel.type = 'button';
  cancel.addEventListener('click', () => { sfx.click(); close(); });
  sheet.appendChild(cancel);
  return sheet;
}

function advisorCard(state, h, readOnly) {
  const adv = state ? state.advisor : null;
  const card = el('div', adv ? 'panel seat advisor-seat' : 'panel seat seat-empty advisor-seat');
  card.setAttribute('data-seat', 'advisor');
  card.appendChild(el('div', 'seat-label', 'المستشار'));

  const actions = el('div', 'emp-actions');
  if (adv) {
    card.appendChild(el('div', 'seat-holder', adv.name ? String(adv.name) : 'مستشار بلا اسم'));
    card.appendChild(el('div', 'emp-salary', `${fmtMoney(advisorBurn(state))}/شهر`));
    card.appendChild(el('p', 'seat-cost', advisorEffectLine(adv)));
    if (!readOnly) {
      const out = el('button', 'mini-btn danger', 'أنهِ الاستعانة');
      out.type = 'button';
      out.addEventListener('click', () => {
        sfx.click();
        if (typeof h.onDismissAdvisor === 'function') h.onDismissAdvisor();
      });
      actions.appendChild(out);
    }
  } else {
    card.appendChild(el('div', 'seat-holder seat-none', 'فارغ'));
    card.appendChild(el('p', 'seat-cost', 'مقعد مدفوع: تكلفته الشهرية تُضاف على الحرق، ومقابله أثر رقمي واحد. لا أحد يجلس فيه مجانًا.'));
    if (!readOnly) {
      const hire = el('button', 'mini-btn', 'استعن بمستشار');
      hire.type = 'button';
      hire.addEventListener('click', () => {
        sfx.click();
        if (typeof h.onHireAdvisor === 'function') h.onHireAdvisor();
      });
      actions.appendChild(hire);
    }
  }
  if (actions.children.length) card.appendChild(actions);
  return card;
}
