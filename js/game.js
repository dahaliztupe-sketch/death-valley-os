// متحكم شاشة اللعب الرئيسية.

import './lib/polyfill.js';
import './lib/vvh.js';
import { qs, qsa, el, fmtMoney, clamp } from './lib/dom.js';
import { restoreIfMissing } from './engine/storage.js';
import { showStorageNotice } from './ui/storage-notice.js';
import { mountShell } from './ui/shell.js';
import { initAudio, sfx, startAmbient, setAmbientPhase, getCtx } from './lib/sfx.js';
import { commitRun } from './engine/legacy.js';
import { evaluateAch } from './engine/achievements.js';
import { startMusic, toggleMusic, musicOn, setTension, setDark, setAct, stinger } from './lib/music.js';
import {
  newGame, loadGame, saveGame, pushSnapshot, getSnapshot, clearSave,
  rngFor, syncRng, computeValuation, computeBurn, computeRunway, avgLoyalty,
} from './engine/state.js';
import { classify } from './engine/parser.js';
import { STAGE_INTENT_BY_TEXT } from './data/stagedecisions.js';
import { autoAssignTasks } from './data/tasks.js';
import { applyMarketAction, marketSnapshot, compActionById } from './data/market.js';
import { OUTCOMES } from './data/decisions.js';
import { SETTLE_INTENT_BY_TEXT, SETTLE_OUTCOMES } from './data/settlements.js';
import { endMonth, applyDecisionDeltas } from './engine/sim.js';
import { bookForIntent } from './data/books.js';
import { buildPostmortem, endingByType, checkEndings } from './data/endings.js';
import { updateHUD, pushTicker, initHudHelp, wireTickerHistory } from './ui/hud.js';
import { renderGauges, renderRadar } from './ui/gauges.js';
import { initCards, render as renderCards, sinkLine, snap as snapImpact } from './ui/cards.js';
let midSnap = null; // لقطة بعد أثر القرار وقبل أحداث الشهر: لفصل «قرارك» عن «الحظ» في الرقاقات (للقراءة فقط)
import { setSink, initTerminal, print, printInstant, shakeTerminal, staticTransition, crisisFlash, showCrisisChoices } from './ui/terminal.js';
import { resolveCrisisChoice, mitigateWithBooks, CHAOS_EVENTS } from './data/events.js';
import { teamReaction, INTENT_TONES, CRISIS_CHOICE_TONES, PATTERN_LINES, echoFor } from './data/reactions.js';
import { bookById } from './data/books.js';
import { logoSvg } from './data/logo.js';
import { beginSession, touchSession, checkpointLine } from './engine/session.js';
import { capTable, founderStakeValue } from './data/funding.js';
import { JOURNEY, journeyPosition } from './data/journey.js';
import { renderScene } from './ui/scene.js';
import { renderCodex, renderFounders } from './ui/codex.js';
import { renderTeam, renderMarket, openChat } from './ui/team.js';
import { renderSeats, seatLabel, autoSeatFor, freeSeatOf } from './ui/seats.js';
import { pushMarketLog, renderMarketLog } from './ui/marketlog.js';
import { roleName } from './data/employees.js';
import { openDrawerTab } from './ui/cards.js';
import { renderDistribution } from './ui/distribution.js';
import { renderHarvest } from './ui/harvest.js';
import { setPlan, startCampaign, CAMPAIGN } from './engine/power.js';
import { renderRivalMenu } from './ui/rivalmenu.js';
import { mountBackdrop, refreshBackdrop, setBackdropPaused } from './ui/backdrop.js';
import { renderTasks } from './ui/tasksui.js';
import { autoSave, fetchCloudSave, cloudAvailable, syncOn, setSync, lastSyncAt } from './engine/cloudsync.js';
import { createAccounts } from './engine/accounts.js';
import { renderSkills } from './ui/skillshop.js';
import { SKILLS, TIERS, skillById, ensureProg } from './data/skills.js';
import { showPostmortem } from './ui/postmortem.js';
import { renderFunding } from './ui/funding.js';
import { showPitch } from './ui/pitch.js';
import { renderBoard } from './ui/board.js';
import { renderLife } from './ui/life.js';
import { renderSeed } from './ui/seed.js';
import { renderExpansion } from './ui/expansion.js';
import { showGallery } from './ui/gallery.js';
import { renderHostile } from './ui/hostile.js';
import { renderExit } from './ui/exit.js';
import { renderAdMarket } from './ui/admarket.js';
import { takeAcquisition, fileIpo } from './engine/exit.js';
import { defendHostile } from './engine/hostile.js';
import { openMarket } from './engine/expansion.js';
import { takeLifeMove } from './engine/life.js';
import { boardVote, applyMotion } from './engine/board.js';
import { acceptOffer } from './engine/funding.js';
import { logEvent } from './lib/sessionlog.js';
import { loadRiskModel } from './engine/director.js';
import { installStyleDirector } from './engine/style.js';
import { onHire, onFireWitness } from './engine/relations.js';
import { REAL_TICKER, realityComparison } from './data/realdata.js';
import { closestFounder } from './data/progress.js';

let state = null;

// تقرير النهاية: يُفتح فور حدوث النهاية، ويُعاد فتحه عند تحميل حفظ انتهى صاحبه.
function openPostmortem(endingType, endingObj) {
  if (!state) return;
  const ending = endingObj || endingByType(endingType) || checkEndings(state);
  if (!ending) return;
  const report = buildPostmortem(state, ending, fmtMoney(state.highestValuation));
  report.endingType = ending.type || endingType;
  try { const ct = capTable(state); if (ct.investors) report.stake = { founder: ct.founder, value: founderStakeValue(state, state.highestValuation) }; } catch { /* بلا حصص لا سطر حصة */ }
  report.reality = realityComparison(report.months, report.victory);
  try { const cf = closestFounder(state); if (cf && report.reality) report.reality.push(cf); } catch { /* المقارنة إضافة لا شرط */ }
  setTimeout(() => showPostmortem(state, report, {
    onWhatIf() {
      const snap = getSnapshot(3);
      if (!snap) { window.location.href = 'start.html'; return; }
      snap.state.gameOver = false;
      snap.state.endingType = null;
      snap.state.health = Math.max(snap.state.health, 30);
      snap.state.mental = Math.max(snap.state.mental, 30);
      snap.state.cash = Math.max(snap.state.cash, 2000);
      state = snap.state;
      saveGame(state);
      qs('#postmortem').classList.add('hidden');
      printInstant('عدت ثلاثة أشهر إلى الوراء. هذه المرة، طبّق الدرس.', 'term-good');
      renderAll();
    },
    onNewGame() {
      clearSave();
      window.location.href = 'start.html';
    },
  }), 1200);
}

// ---------- تهيئة ----------

async function boot() {
  const bootScreen = qs('#boot-screen');
  const log = qs('#boot-log');
  const lines = [
    'DEATH VALLEY OS v0.1 — GARAGE BUILD',
    'loading market chaos engine ........ OK',
    'loading founder despair module ..... OK',
    'loading rival intelligence ......... OK',
    'calibrating runway calculator ...... OK',
    'تذكير أخير: تسع من كل عشر شركات تموت هنا. بالتوفيق.',
  ];
  let skipBoot = false;
  bootScreen.addEventListener('pointerdown', () => { skipBoot = true; }, { once: true });
  for (const l of lines) {
    log.textContent += l + '\n';
    if (!skipBoot) await new Promise(r => setTimeout(r, 110));
  }
  if (!skipBoot) await new Promise(r => setTimeout(r, 150));
  bootScreen.classList.add('done');
  setTimeout(() => bootScreen.remove(), 800);
}

showStorageNotice();

function loadOrRedirect() {
  const saved = loadGame();
  if (saved && !saved.gameOver) return saved;
  let setupRaw = null;
  try { setupRaw = localStorage.getItem('dvos_setup'); } catch { /* تخزين محظور: لا إعداد مرحّل */ }
  if (setupRaw) {
    try { localStorage.removeItem('dvos_setup'); } catch { /* تجاهل */ }
    const setup = JSON.parse(setupRaw);
    return newGame(setup);
  }
  if (saved && saved.gameOver) return saved;
  window.location.href = 'start.html';
  return null;
}

// ---------- عرض ----------

function renderFounderPanel() {
  const host = qs('#founder-panel');
  const f = state.founder;
  const burn = computeBurn(state);
  host.innerHTML = `
    <div class="fp-logo">${logoSvg(f.logo, 44)}</div>
    <div class="fp-name">${f.name}</div>
    <div class="fp-company">${f.company} // ${f.backgroundName}</div>
    <div class="fp-row"><span>المرحلة</span><b>${{ garage: 'المرآب', cowork: 'مساحة مشتركة', office: 'مكتب خاص', tower: 'البرج' }[state.stage]}</b></div>
    <div class="fp-row"><span>الحرق الشهري</span><b>${fmtMoney(burn)}</b></div>
    <div class="fp-row"><span>السمعة</span><b>${Math.round(state.reputation)}/100</b></div>
    <div class="fp-row"><span>ولاء الفريق</span><b>${Math.round(avgLoyalty(state))}%</b></div>
    <div class="fp-row"><span>التقييم التقديري</span><b>${fmtMoney(computeValuation(state))}</b></div>
    <div class="fp-row"><span>حصتك</span><b>100%</b></div>`;
}

function renderLibrary() {
  const host = qs('#library-panel');
  host.innerHTML = '<div class="radar-title">مكتبة المؤسس</div>';
  if (!state.booksCollected.length) {
    host.appendChild(el('p', 'empty-note', 'كل درس قاسٍ سيجلب كتابًا إلى هنا.'));
    return;
  }
  import('./data/books.js').then(({ bookById }) => {
    for (const id of state.booksCollected) {
      const b = bookById(id);
      if (!b) continue;
      const card = el('div', 'book-card');
      card.innerHTML = `<h4>«${b.title}» — ${b.author}</h4><p>${b.lesson}</p>`;
      host.appendChild(card);
    }
  });
}

// شرح «شركتك»: ماذا تنتج، أين يذهب المال، وماذا يغيّر قرارك. الأرقام حية من الحالة.
function renderCompanyBrief(host) {
  const burn = computeBurn(state);
  const box = el('div', 'panel co-brief');
  const head = el('div', 'co-brief-head');
  head.innerHTML = logoSvg(state.founder.logo, 56);
  const t = el('div', 'co-brief-title');
  const nm = el('b'); nm.textContent = state.founder.company;
  const sub = el('span', 'co-brief-sub', 'شعارك هوية فقط. ما يهم هو ما تُنتجه الشركة:');
  t.append(nm, sub); head.appendChild(t); box.appendChild(head);
  const rows = [
    ['ما تنتجه', 'منتج يشتريه عملاء. كل ميزة تنجزها ترفع ملاءمة السوق (' + Math.round(state.pmf) + '%) وتجلب إيرادًا شهريًا. الآن: ' + fmtMoney(state.mrr) + ' في الشهر.'],
    ['أين يذهب المال', 'الحرق الشهري ' + fmtMoney(burn) + ' (رواتب، خوادم، معيشتك). إن زاد عن الإيراد تنقص السيولة (' + fmtMoney(state.cash) + ') حتى تنتهي الشركة.'],
    ['ماذا يغيّر قرارك', 'كل شهر قرار واحد يحرك هذه الأرقام وصحتك وولاء فريقك. بعده يأتي الحظ: خبر أو أزمة. لا قرار بلا ثمن.'],
  ];
  for (const r of rows) {
    const row = el('div', 'co-brief-row');
    row.append(el('b', '', r[0]), el('p', '', r[1]));
    box.appendChild(row);
  }
  host.appendChild(box);
}

function renderJourney(host) {
  const pos = journeyPosition(state);
  const box = el('div', 'panel journey');
  box.appendChild(el('h3', '', 'رحلتك كمؤسس'));
  JOURNEY.forEach((st, i) => {
    const done = pos.done.indexOf(st.id) >= 0;
    const cur = !done && i === pos.index;
    const row = el('div', 'jr-row' + (done ? ' done' : cur ? ' cur' : ''));
    row.appendChild(el('b', '', (done ? '✓ ' : cur ? '◂ ' : '· ') + st.name));
    if (cur) {
      row.appendChild(el('p', '', st.goal));
      row.appendChild(el('p', 'jr-need', 'البوابة: ' + st.need + ' (التقدم ' + Math.round(st.prog(state) * 100) + '%)'));
    }
    box.appendChild(row);
  });
  host.appendChild(box);
}

function renderCompany() {
  const host = qs('#tab-company');
  const valuation = computeValuation(state);
  const runway = computeRunway(state);
  // الشريط الجانبي للشركة يسكن هذا التبويب: نخرجه قبل التفريغ ونعيده في النهاية.
  const sideSlot = host.querySelector('.company-side-slot');
  if (sideSlot) sideSlot.remove();
  host.innerHTML = '';
  renderCompanyBrief(host);
  // لوحة الحصاد مكانها تبويب الشركة: ثلاثة مسارات من 100 وأربعة ترتيبات
  try { host.appendChild(renderHarvest(state, {})); } catch (e) { console.warn('harvest', e); }
  try { host.appendChild(renderFunding(state, handlers)); } catch (e) { console.warn('funding', e); }
  try { host.appendChild(renderBoard(state, handlers)); } catch (e) { console.warn('board', e); }
  try { host.appendChild(renderLife(state, handlers)); } catch (e) { console.warn('life', e); }
  try { host.appendChild(renderSeed(state, handlers)); } catch (e) { console.warn('seed', e); }
  try { host.appendChild(renderExpansion(state, handlers)); } catch (e) { console.warn('expand', e); }
  try { host.appendChild(renderHostile(state, handlers)); } catch (e) { console.warn('hostile', e); }
  try { host.appendChild(renderExit(state, handlers)); } catch (e) { console.warn('exit', e); }
  try { host.appendChild(renderAdMarket(state, { shared: cloudAvailable() })); } catch (e) { console.warn('admarket', e); }
  renderJourney(host);
  host.appendChild(el('h2', 'section-title', 'سجل الشركة'));
  const grid = el('div', 'cards-grid');
  const items = [
    ['التقييم التقديري', fmtMoney(valuation)],
    ['أعلى تقييم تاريخي', fmtMoney(state.highestValuation)],
    ['جدول الحصص', `المؤسس ${capTable(state).founder}%` + (capTable(state).investors ? ` · مستثمرون ${capTable(state).investors}%` : '')],
    ['الأشهر المتبقية', runway === Infinity ? 'مكتفية ذاتيًا' : `${runway.toFixed(1)} شهر`],
    ['ميزات منجزة', String(state.features.length)],
    ['وظّفت / طردت', `${state.stats.hired} / ${state.stats.fired}`],
    ['قرارات مصيرية', String(state.decisionsLog.length)],
    ['كود العالم', state.seedCode],
  ];
  for (const [k, v] of items) {
    const c = el('div', 'panel pm-stat');
    c.innerHTML = `<div class="v">${v}</div><div class="k">${k}</div>`;
    grid.appendChild(c);
  }
  host.appendChild(grid);
  const rivalsTitle = el('h2', 'section-title', 'المنافسون');
  host.appendChild(rivalsTitle);
  for (const r of state.rivals) {
    const rel = r.relation || 0;
    const [relCls, relLine] = r.declaredWar ? ['war', 'حرب معلنة بينكما']
      : rel <= -30 ? ['cold', 'عداء مكتوم — يتحيّن الفرصة']
      : rel >= 20 ? ['warm', 'علاقة طيبة — قد يقبل الهدنة أو الحديث']
      : ['neutral', 'حياد حذر'];
    const c = el('div', 'panel task-card');
    c.innerHTML = `<div class="task-head"><span class="task-name">«${r.name}»</span><span class="task-type">PMF ${Math.round(r.pmf)}</span></div>
      <p class="task-desc">آخر تحرك: ${r.lastMove}. نسخ منك: ${r.steals}.</p>
      <div class="rival-rel ${relCls}">${relLine}</div>`;
    host.appendChild(c);
  }
  renderCodex(host, state);
  if (sideSlot) host.appendChild(sideSlot);
}

function renderCloudPanel() {
  const host = qs('#tab-company');
  if (!host || !cloudAvailable()) return;
  let box = qs('#cloud-panel');
  if (!box) { box = el('div', 'panel'); box.id = 'cloud-panel'; host.appendChild(box); }
  const last = lastSyncAt();
  const linkedEmail = createAccounts().email();
  const how = linkedEmail ? '\u2066' + linkedEmail + '\u2069 حفظ مربوط بحسابك' : 'حفظ مجهول بلا بريد ولا هاتف';
  box.innerHTML = `<h3>الحفظ السحابي</h3>
    <p class="sk-sub">${how}، مرة كل شهر لعبة. ${last ? 'آخر مزامنة: ' + new Date(last).toLocaleTimeString('ar-EG') : 'لم يحدث بعد.'}</p>`;
  const t = el('button', 'btn-3d', syncOn() ? 'المزامنة: مفعلة (اضغط للإيقاف)' : 'المزامنة: متوقفة (اضغط للتفعيل)');
  t.addEventListener('click', () => { setSync(!syncOn()); renderCloudPanel(); });
  const r = el('button', 'btn-3d', 'استرجع آخر حفظ سحابي');
  r.addEventListener('click', async () => {
    r.textContent = 'جارٍ الجلب...';
    const s = await fetchCloudSave();
    if (!s) { r.textContent = 'لا يوجد حفظ سحابي'; return; }
    if (!window.confirm(`استبدال حفظك الحالي بالسحابي (الشهر ${s.month})؟`)) { r.textContent = 'استرجع آخر حفظ سحابي'; return; }
    saveGame(s); location.reload();
  });
  box.append(t, r);
}

// لوحة الحساب في الإعدادات تغيّر حالة المزامنة أو بريد الحساب: أعد رسم لوحة الحفظ السحابي فورًا بدل نص قديم.
document.addEventListener('dvos-cloud-changed', () => { try { renderCloudPanel(); } catch { /* تجاهل */ } });

function renderAll() {
  setAmbientPhase(state.month);
  updateHUD(state);
  initHudHelp();
  wireTickerHistory(() => state);
  renderGauges(state);
  renderRadar(state);
  renderScene(state);
  renderFounderPanel();
  renderLibrary();
  renderCompany();
  renderTeam(state, handlers);
  mountSeats();
  mountDistribution();
  try { refreshBackdrop(); } catch { /* الخريطة ليست حرجة */ }
  syncBackdropPause();
  renderMarket(state, handlers);
  renderTasks(state, handlers);
  mountMarketLog(); // بعد renderMarket: هو من يفرّغ تبويب السوق
  renderCloudPanel();
  renderSkills(state, (msg) => { saveGame(state); printInstant(msg, 'term-sys'); renderAll(); });
  renderCards();
}

// ---------- المقاعد: معالجات منفصلة عن معالجات المهام ----------
const ADVISOR = { name: 'مستشار خارجي', cost: 900, effect: '+2 ملاءمة سوق شهريًا مقابل كلفته' };

const seatHandlers = {
  onAssign(seatId, empId) {
    const emp = state.employees.find((e) => e.id === empId);
    if (!emp) return;
    state.seats = state.seats || {};
    state.seats[seatId] = emp.id;
    printInstant(`${emp.name} جلس في مقعد ${seatLabel(seatId)}.`, 'term-sys');
    persistAndRender();
  },
  onVacate(seatId) {
    if (!state.seats || !state.seats[seatId]) return;
    delete state.seats[seatId];
    printInstant(`مقعد ${seatLabel(seatId)} صار فارغًا. الفراغ يعود إلى الأنظمة التي كان يسدّها.`, 'term-sys');
    persistAndRender();
  },
  onHireAdvisor() {
    if (state.advisor) return;
    if (state.cash < ADVISOR.cost) {
      printInstant(`المستشار يطلب ${fmtMoney(ADVISOR.cost)} شهريًا وسيولتك ${fmtMoney(state.cash)}. لا.`, 'term-bad');
      return;
    }
    state.advisor = { ...ADVISOR };
    printInstant(`استعنت بمستشار بـ${fmtMoney(ADVISOR.cost)}/شهر. ${ADVISOR.effect}.`, 'term-good');
    persistAndRender();
  },
  onDismissAdvisor() {
    if (!state.advisor) return;
    state.advisor = null;
    printInstant('أنهيت الاستعانة بالمستشار. الحرق نزل، والملاءمة ستتوقف عن الدعم الشهري.', 'term-sys');
    persistAndRender();
  },
};

// الكرة تُوقف الرسم فقط حين يغطيها شيء بالكامل (إعدادات، شاشة العالم، تقرير النهاية).
// الورقة 72% تُبقي 28% ظاهرة، فالكرة تبقى تدور — وهي الحركة المطلوبة.
function syncBackdropPause() {
  const full = document.querySelector('#world-screen, .set-back, .postmortem-ov, #game-over');
  setBackdropPaused(!!full);
}

// لوحة التوزيع: تبويب مستقل، وكل أرقامها من المحرك
// قائمة المنافس: تُفتح من لمس علامة على الكرة، وتُغلق بزر أو بعد الفعل
function closeRivalSheet() {
  const old = qs('#rival-wrap');
  if (old) old.remove();
}

function openRivalSheet(node) {
  if (!node || node.me) return;
  closeRivalSheet();
  const wrap = el('div', 'rival-wrap');
  wrap.id = 'rival-wrap';
  const panel = renderRivalMenu(state, node, {
    onClose: closeRivalSheet,
    onAction: (compId, actionId) => { marketAction(compId, actionId); closeRivalSheet(); },
  });
  if (!panel) return;
  wrap.append(panel);
  document.body.append(wrap);
}

function mountMarketLog() {
  const page = qs('#tab-market');
  if (!page) return;
  const old = page.querySelector('.marketlog');
  if (old) old.remove();
  try { page.prepend(renderMarketLog(state, {})); } catch (e) { console.warn('marketlog', e); }
}

function mountDistribution() {
  const page = qs('#tab-distribution');
  if (!page) return;
  const old = page.querySelector('.dist-panel');
  if (old) old.remove();
  const distHandlers = {
    onPlan(id) {
      const r = setPlan(state, id);
      if (!r.ok) { printInstant(`لم تُنفَّذ الخطة: ${r.reason}.`, 'term-bad'); persistAndRender(); return; }
      printInstant(`خطة «${r.plan.name}» بـ${fmtMoney(r.plan.cost)}. أثرها يُطبَّق عند حسم الشهر.`, 'term-good');
      persistAndRender();
    },
    onCampaign() {
      const r = startCampaign(state);
      if (!r.ok) { printInstant(`لم تُطلق الحملة: ${r.reason}.`, 'term-bad'); persistAndRender(); return; }
      printInstant(`أطلقت «${CAMPAIGN.name}» بـ${fmtMoney(r.campaign.cost)}: قوة النمو +${r.campaign.power} حتى الشهر ${r.campaign.until}.`, 'term-good');
      persistAndRender();
    },
  };
  try { page.prepend(renderDistribution(state, distHandlers)); } catch (e) { console.warn('distribution', e); }
}

function mountSeats() {
  const page = qs('#tab-team');
  if (!page) return;
  const old = page.querySelector('.seats-panel');
  if (old) old.remove();
  try { page.prepend(renderSeats(state, seatHandlers)); } catch (e) { console.warn('seats', e); }
}

// ---------- إجراءات الإدارة ----------

const handlers = {
  onHostileMove(id) {
    const res = defendHostile(state, id);
    if (!res.ok) { printInstant(res.reason, 'term-bad'); return; }
    sfx.click();
    printInstant(`${res.move.name}: الضغط من ${res.before} إلى ${res.after}.`, id === 'ignore' ? 'term-bad' : 'term-good');
    persistAndRender();
  },
  onExit(kind) {
    const res = kind === 'buy' ? takeAcquisition(state) : fileIpo(state);
    if (!res.ok) { printInstant(res.reason, 'term-bad'); return; }
    if (kind === 'buy') printInstant(`بعت الشركة لـ«${res.offer.buyer}» بـ${res.offer.price}$. الجولة تنتهي مع الشهر القادم.`, 'term-good');
    else printInstant(`فتحت ملف الاكتتاب بتقييم ${res.gate.price}$. السوق العام يفتح أبوابه.`, 'term-good');
    persistAndRender();
  },
  onGallery() {
    sfx.click();
    showGallery(state, handlers);
  },
  onOpenMarket(id) {
    const res = openMarket(state, id);
    if (!res.ok) { printInstant(res.reason, 'term-bad'); return; }
    sfx.click();
    printInstant(`فتحت سوق ${res.market.name} بكلفة ${fmtMoney(res.market.cost)}: الإيراد من ${fmtMoney(res.mrrBefore)} إلى ${fmtMoney(res.mrrAfter)}.`, 'term-good');
    renderAll();
  },
  onLifeMove(id) {
    const res = takeLifeMove(state, id);
    if (!res.ok) { printInstant(res.reason, 'term-bad'); return; }
    sfx.click();
    const m = res.move;
    const parts = [];
    if (m.cash) parts.push(`دخل ${fmtMoney(m.cash)}`);
    if (m.health) parts.push(`صحة ${m.health > 0 ? '+' : ''}${m.health}`);
    if (m.mental) parts.push(`ذهن ${m.mental > 0 ? '+' : ''}${m.mental}`);
    if (m.pmf) parts.push('ملاءمة +2');
    printInstant(`${m.name}: ${parts.join('، ')}.`, m.cash ? 'term-good' : 'term-bad');
    renderAll();
  },
  onBoardMotion(motionId) {
    const v = boardVote(state, motionId);
    if (!v || !v.passed) return;
    const res = applyMotion(state, motionId);
    if (!res) return;
    sfx.click();
    // المال في نص عربي يحتاج عزل اتجاه، وإلا قلبه RTL
    const line = res.kind === 'sell'
      ? 'المجلس أقر البيع. الرحلة تنتهي باستحواذ.'
      : res.kind === 'cut'
        ? `خُفض الحرق: دخل ${fmtMoney(res.cashDelta)} وخسر كل من بقي خمس نقاط ولاء.`
        : `زاد الإنفاق على النمو: خرج ${fmtMoney(Math.abs(res.cashDelta))} وارتفعت الملاءمة ثلاث نقاط.`;
    printInstant(line, motionId === 'cut' ? 'term-bad' : 'term-good');
    renderAll();
  },
  onPitch() {
    sfx.click();
    showPitch(state, handlers);
  },
  onAcceptRound(offer) {
    const taken = acceptOffer(state, offer);
    if (!taken) return;
    sfx.click();
    printInstant(`أخذت ${taken.name}: دخل ${fmtMoney(taken.raise)} مقابل ${taken.pct}% من الشركة.`
      + (taken.boardSeat ? ' وللمستثمر مقعد في المجلس.' : ''), 'term-good');
    renderAll();
  },
  onHire(cand) {
    if (state.cash < cand.salary) return;
    state.cash -= 0; // أول راتب يُخصم في حسم الشهر
    state.candidates = state.candidates.filter(c => c.id !== cand.id);
    state.employees.push({ ...cand });
    const hired = state.employees[state.employees.length - 1];
    // قرار المستخدم 17:50: التوظيف يشغل أول مقعد فاضي وظيفته تطابق الدور.
    // بلا مقعد مناسب يمر التوظيف ويبقى «بلا مقعد» — لا نمنع أحدًا.
    const seatId = autoSeatFor(state, hired);
    onHire(state, hired);
    state.stats.hired += 1;
    // سجل السوق يُكتب عند الحركة نفسها، لا عند عرض الشاشة.
    pushMarketLog(state, { kind: 'hire', month: state.month, count: 1, cost: cand.salary, note: `${cand.name} · ${roleName(cand.role)}` });
    printInstant(`انضم ${cand.name} (${cand.role === 'dev' ? 'مطور' : ''}) إلى الشركة براتب ${fmtMoney(cand.salary)}/شهر.`
      + (seatId ? ` جلس في مقعد ${seatLabel(seatId)}.` : ' لم يجد مقعدًا يناسب دوره، فهو بلا مقعد.'), 'term-good');
    sfx.deal();
    persistAndRender();
  },
  onFire(emp) {
    if (state.cash < emp.salary) {
      printInstant(`لا تملك حتى تعويض طرد ${emp.name} (${fmtMoney(emp.salary)}). محرج.`, 'term-bad');
      return;
    }
    state.cash -= emp.salary;
    state.employees = state.employees.filter(e => e.id !== emp.id);
    freeSeatOf(state, emp.id); // التسريح يفرّغ مقعده
    for (const e of state.employees) e.loyalty = clamp(e.loyalty - 6, 0, 100);
    onFireWitness(state);
    state.stats.fired += 1;
    pushMarketLog(state, { kind: 'fire', month: state.month, count: 1, cost: emp.salary, note: `${emp.name} · تعويض شهر` });
    printInstant(`طردت ${emp.name} بتعويض شهر. الفريق شاهد وسجّل.`, 'term-bad');
    persistAndRender();
  },
  onChat(emp) { openChat(state, emp, () => {}); },
  onAssign(taskId, assignee) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    task.assignee = assignee;
    persistAndRender();
  },
  onAutoAssign(silent) {
    const n = autoAssignTasks(state);
    if (n && !silent) printInstant(`أُسندت ${n} مهام تلقائيًا: الأقرب لدورها والأقل حملًا.`, 'term-good');
    persistAndRender();
    return n;
  },
};

// ---------- أزمة معلقة بخيارين ----------

function presentCrisisChoices() {
  const pc = state.pendingCrisis;
  if (!pc) return;
  printInstant(`الأزمة تنتظر ردك. اختر ${pc.choices.map((_, i) => i + 1).join(' أو ')} (بالزر أو بكتابة الرقم):`, 'term-delta');
  showCrisisChoices(pc.choices.map(c => c.label), pickCrisisChoice);
}

async function pickCrisisChoice(idx) {
  const pc = state.pendingCrisis;
  if (!pc) return;
  state.pendingCrisis = null;
  const rng = rngFor(state);
  const res = resolveCrisisChoice(state, rng, pc.id, idx);
  syncRng(state, rng);
  if (!res) { saveGame(state); renderAll(); return; }
  logEvent('crisis', { id: pc.id, choice: idx, month: state.month });
  const ev = CHAOS_EVENTS.find(e => e.id === pc.id);
  const mit = mitigateWithBooks(state, ev && ev.bookTag, res.deltas);
  applyDecisionDeltas(state, mit.deltas, { crisis: true });
  state.decisionsLog.push({ month: state.month, text: `أزمة «${pc.headline}» — الخيار ${idx + 1}`, intent: 'crisis_choice', deltas: mit.deltas });
  printInstant(`> ${pc.choices[idx] ? pc.choices[idx].label : 'الخيار ' + (idx + 1)}`, 'term-user');
  await print(res.result, 'term-sys');
  if (mit.bookId) {
    const bk = bookById(mit.bookId);
    if (bk) printInstant(`درس «${bk.title}» خفّف الضربة: خسائر الأزمة -40%.`, 'term-book');
  }
  // رد فعل الفريق على طريقة حسمك للأزمة
  const toneMap = CRISIS_CHOICE_TONES[pc.id];
  if (toneMap && toneMap[idx]) {
    const tone = toneMap[idx];
    // التسجيل صار في المحرك مع كل حسم؛ هنا يظهر الرد العشوائي وسطر النمط عند بلوغ النبرة ثلاثًا
    if (state.stats.tones[tone] === 3 && PATTERN_LINES[tone]) printInstant(PATTERN_LINES[tone], 'term-reaction');
    if (rng.chance(0.6)) {
      const line = teamReaction(state, rng, tone);
      if (line) printInstant(line, 'term-reaction');
    }
  }
  const d = mit.deltas;
  const parts = [];
  if (d.cash) parts.push(`سيولة ${d.cash > 0 ? '+' : ''}${fmtMoney(d.cash)}`);
  if (d.mrr) parts.push(`إيراد ${d.mrr > 0 ? '+' : ''}$${d.mrr}`);
  if (d.pmf) parts.push(`PMF ${d.pmf > 0 ? '+' : ''}${d.pmf}`);
  if (d.techDebt) parts.push(`دين ${d.techDebt > 0 ? '+' : ''}${d.techDebt}`);
  if (d.reputation) parts.push(`سمعة ${d.reputation > 0 ? '+' : ''}${d.reputation}`);
  if (parts.length) printInstant(parts.join(' | '), 'term-delta');
  saveGame(state);
  renderAll();
}

// ---------- دورة القرار ----------

// يقسم سطور الحسم على n أسبوع بالتساوي مع إبقاء سطر الحرق/الإيراد (الذي يبدأ بـ «الحرق») في الأسبوع الأخير.
export function weekBeats(lines, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push([]);
  const burnIdx = lines.findIndex(l => typeof l === 'string' && l.indexOf('الحرق') === 0);
  const head = lines.filter((_, i) => i !== burnIdx);
  const per = Math.max(1, Math.ceil(head.length / (n - 1 || 1)));
  head.forEach((l, i) => out[Math.min(n - 2 < 0 ? 0 : n - 2, Math.floor(i / per))].push(l));
  if (burnIdx >= 0) out[n - 1].unshift(lines[burnIdx]);
  return out.filter(b => b.length);
}

function weekPause(ms) {
  return new Promise((resolve) => {
    let done = false;
    const fin = () => { if (done) return; done = true; document.removeEventListener('pointerdown', fin); resolve(); };
    document.addEventListener('pointerdown', fin, { once: true });
    setTimeout(fin, ms);
  });
}

async function handleDecision(text) {
  if (state.gameOver) return;
  // أزمة معلقة: رقم الخيار يحسمها قبل أي قرار شهري جديد
  if (state.pendingCrisis) {
    const t = text.trim();
    const keys = { '1': 0, '١': 0, '2': 1, '٢': 1, '3': 2, '٣': 2, '4': 3, '٤': 3 };
    if (t in keys && state.pendingCrisis.choices[keys[t]]) { pickCrisisChoice(keys[t]); return; }
    printInstant(`الأزمة تنتظر ردك أولًا: اكتب رقم الخيار (1-${state.pendingCrisis.choices.length}) أو اضغط أحد الأزرار.`, 'term-delta');
    return;
  }
  printInstant(`> ${text}`, 'term-user');
  printInstant(`— الشهر ${state.month} · الأسبوع 1: قرارك —`, 'term-delta');
  midSnap = null;

  const intent = STAGE_INTENT_BY_TEXT.get(text) || SETTLE_INTENT_BY_TEXT.get(text) || classify(text).intent;
  const rng = rngFor(state);
  const outcome = (OUTCOMES[intent] || SETTLE_OUTCOMES[intent]).apply(state, rng);
  applyDecisionDeltas(state, outcome.deltas, { intent });
  try { midSnap = snapImpact(state); } catch { midSnap = null; }
  state.decisionsLog.push({ month: state.month, text, intent, deltas: outcome.deltas });

  if (outcome.severity === 'crisis' || outcome.severity === 'bad') shakeTerminal();
  await print(outcome.narrative, outcome.severity === 'bad' || outcome.severity === 'crisis' ? 'term-bad' : 'term-sys');

  // رد فعل الفريق على قرارك الشهري
  const intentTone = INTENT_TONES[intent];
  if (intentTone) {
    if (state.stats.tones[intentTone] === 3 && PATTERN_LINES[intentTone]) printInstant(PATTERN_LINES[intentTone], 'term-reaction');
    if (state.employees.length && rng.chance(0.6)) {
      const line = teamReaction(state, rng, intentTone);
      if (line) printInstant(line, 'term-reaction');
    }
  }

  // صدى النمط (نص فقط، لا أثر على الأرقام)
  try { const echo = echoFor(state, intent); if (echo) printInstant(echo, 'term-reaction'); } catch {}

  // درس الكتاب
  const outcomeDef = OUTCOMES[intent] || SETTLE_OUTCOMES[intent] || {};
  if (outcomeDef.bookTag && intent !== 'unknown') {
    const book = bookForIntent(outcomeDef.bookTag, state.booksCollected, rng);
    if (book) {
      state.booksCollected.push(book.id);
      if (book.id === 'psychology-money') state.flags.psychBuff = true;
      await print(`درس من «${book.title}» (${book.author}): ${book.lesson}`, 'term-book');
      sfx.chime();
    }
  }

  // سطر تغييرات الأرقام
  const d = outcome.deltas;
  const parts = [];
  if (d.cash) parts.push(`سيولة ${d.cash > 0 ? '+' : ''}${fmtMoney(d.cash)}`);
  if (d.mrr) parts.push(`إيراد ${d.mrr > 0 ? '+' : ''}$${d.mrr}`);
  if (d.pmf) parts.push(`PMF ${d.pmf > 0 ? '+' : ''}${d.pmf}`);
  if (d.techDebt) parts.push(`دين ${d.techDebt > 0 ? '+' : ''}${d.techDebt}`);
  if (d.health) parts.push(`صحة ${d.health > 0 ? '+' : ''}${d.health}`);
  if (d.mental) parts.push(`عقل ${d.mental > 0 ? '+' : ''}${d.mental}`);
  if (parts.length) printInstant(parts.join(' | '), 'term-delta');

  if (intent === 'unknown') { syncRng(state, rng); saveGame(state); renderAll(); return; }

  // لقطة قبل حسم الشهر (لزر ماذا لو)
  pushSnapshot(state);

  // حسم الشهر
  const res = endMonth(state, rng);
  syncRng(state, rng);

  // V2 طور 2: الشهر أربعة أسابيع. القرار في الأسبوع 1، وما يأتي بعده يُعرض على الأسابيع 2 إلى 4 بوقفات قصيرة (المس الشاشة لتجاوز الوقفة).
  { const beats = weekBeats(res.log, 3);
    for (let w = 0; w < beats.length; w++) {
      await weekPause(w === 0 ? 350 : 650);
      const wk = 5 - (beats.length - w); // آخر دفعة دائمًا الأسبوع 4
      printInstant(w === beats.length - 1 ? `— الأسبوع ${wk}: الحسم —` : `— الأسبوع ${wk} —`, 'term-delta');
      beats[w].forEach((l, k) => printInstant(k === 0 ? `الأسبوع ${wk}: ${l}` : l, 'term-sys'));
    } }
  if (res.ticker.length) pushTicker(res.ticker);
  else if (state.month % 3 === 0) pushTicker([REAL_TICKER[(state.month / 3) % REAL_TICKER.length | 0]]);

  if (res.crisis) {
    setTension(1); setTimeout(() => setTension(0), 14000);
    crisisFlash();
    shakeTerminal();
    await print(`خبر عاجل: ${res.crisis.headline}`, 'term-news');
    await print(res.crisis.narrative, 'term-bad');
    if (res.crisis.pending) {
      state.pendingCrisis = { id: res.crisis.id, headline: res.crisis.headline, narrative: res.crisis.narrative, choices: res.crisis.choices, dark: !!res.crisis.dark, ...(Array.isArray(res.crisis.actors) ? { actors: res.crisis.actors } : {}), ...(res.crisis.rivalId ? { rivalId: res.crisis.rivalId } : {}), ...(res.crisis.defector ? { defector: res.crisis.defector } : {}), ...(res.crisis.withFounder ? { withFounder: true } : {}) };
      saveGame(state);
      presentCrisisChoices();
    } else if (res.crisis.mitigatedBy) {
      const bk = bookById(res.crisis.mitigatedBy);
      if (bk) printInstant(`درس «${bk.title}» خفّف الضربة: خسائر الأزمة -40%.`, 'term-book');
    }
  }

  { const cp = checkpointLine(state); if (cp && !res.ending) printInstant(cp, 'term-good'); touchSession(state, Date.now()); }
  saveGame(state);
  renderAll();
  autoSave(state).then((r) => { const cs = document.querySelector('#cloud-status'); if (cs && r && !r.skipped) cs.textContent = r.ok ? '☁ تم الحفظ' : '☁ تعذر الحفظ (اللعبة محلية)'; renderCloudPanel(); }).catch(() => { const cs = document.querySelector('#cloud-status'); if (cs) cs.textContent = '☁ تعذر الحفظ (اللعبة محلية)'; });

  if (res.ending) {
    logEvent('ending', { type: res.ending.type, month: state.month });
    try { const lg = commitRun(state, res.ending.type); const fresh = evaluateAch(state, res.ending.type, lg); if (fresh.length) pushTicker('🏅 إنجاز: ' + fresh.map(a => a.title).join('، ')); } catch {}
    try { const t = res.ending.type; stinger(t === 'survivor' || t === 'acquired' ? 'ok' : (t === 'death' || t === 'family' || t === 'threat') ? 'dark' : 'sad'); } catch {}
    state.endingType = res.ending.type;
    saveGame(state);
    openPostmortem(res.ending.type, res.ending);
  }
}

// V2 طور 8: حسم الشهر — يُطبق فورًا ولا يستهلك قرار الشهر ولا ينهي الشهر.
async function settleSubmit(text) {
  const intent = SETTLE_INTENT_BY_TEXT.get(text);
  if (!intent || !state) return;
  const rng = rngFor(state);
  const outcome = SETTLE_OUTCOMES[intent].apply(state, rng);
  applyDecisionDeltas(state, outcome.deltas, { intent });
  state.decisionsLog.push({ month: state.month, text, intent, deltas: outcome.deltas });
  state.flags = state.flags || {}; state.flags.settleDone = state.month;
  await print(outcome.narrative, outcome.severity === 'bad' ? 'term-bad' : 'term-sys');
  const d = outcome.deltas || {}; const parts = [];
  if (d.cash) parts.push(`سيولة ${d.cash > 0 ? '+' : ''}${fmtMoney(d.cash)}`);
  if (d.mrr) parts.push(`إيراد ${d.mrr > 0 ? '+' : ''}$${d.mrr}`);
  if (d.pmf) parts.push(`PMF ${d.pmf > 0 ? '+' : ''}${d.pmf}`);
  if (d.techDebt) parts.push(`دين ${d.techDebt > 0 ? '+' : ''}${d.techDebt}`);
  if (d.health) parts.push(`صحة ${d.health > 0 ? '+' : ''}${d.health}`);
  if (d.mental) parts.push(`عقل ${d.mental > 0 ? '+' : ''}${d.mental}`);
  if (d.reputation) parts.push(`سمعة ${d.reputation > 0 ? '+' : ''}${d.reputation}`);
  if (parts.length) printInstant(parts.join(' | '), 'term-delta');
  syncRng(state, rng); saveGame(state); renderAll();
}

// V2 طور 11: فعل على منافس — فوري، بكلفة معلنة، ولا يستهلك الشهر.
function marketAction(compId, actionId) {
  if (!state) return null;
  const res = applyMarketAction(state, compId, actionId);
  if (!res) return null;
  const row = (marketSnapshot(state).rows || []).find(r => r.id === compId);
  const spent = Math.abs(res.deltas && res.deltas.cash ? res.deltas.cash : 0);
  if (actionId === 'acquire') {
    pushMarketLog(state, { kind: 'acquire', month: state.month, count: 1, cost: spent,
      note: row ? `${row.name} · ${res.severity === 'good' ? 'تم الشراء' : 'رفضت العرض'}` : (res.severity === 'good' ? 'تم الشراء' : 'رفضت العرض') });
  } else {
    // سجل أفعال المنافس: كل فعل غير الاستحواذ يُكتب باسم المنافس وفعله وكلفته.
    const act = compActionById(actionId);
    pushMarketLog(state, { kind: 'rival', month: state.month, count: 1, cost: spent,
      note: `${row ? row.name : compId} · ${act ? act.label : actionId}` });
  }
  applyDecisionDeltas(state, res.deltas, { intent: 'market_' + actionId });
  printInstant(res.narrative, res.severity === 'bad' ? 'term-bad' : 'term-good');
  saveGame(state);
  renderAll();
  return res;
}

// ---------- بدء ----------

function persistAndRender() { saveGame(state); renderAll(); }

document.addEventListener('pointerdown', () => {
  initAudio(); startAmbient(); startMusic(getCtx());
  const b = document.getElementById('music-btn');
  if (b) { const sync = () => { b.textContent = musicOn() ? '♪ موسيقى: تشغيل' : '♪ موسيقى: كتم'; b.setAttribute('aria-pressed', String(!musicOn())); }; sync(); b.addEventListener('click', () => { toggleMusic(getCtx()); sync(); }); }
}, { once: true });
function updateTension() {
  if (state && state.pendingCrisis) setTension(1);
  if (state) { setDark(!!(state.pendingCrisis && state.pendingCrisis.dark)); setAct(state.month <= 12 ? 1 : state.month <= 24 ? 2 : 3); }
}
setInterval(() => { try { updateTension(); } catch {} }, 800);

document.addEventListener('DOMContentLoaded', async () => {
  await restoreIfMissing();
  loadRiskModel();
  installStyleDirector();
  state = loadOrRedirect();
  if (!state) return;

  initTerminal(handleDecision);
  const classic = new URLSearchParams(location.search).has('classic');
  if (!classic) { setSink(sinkLine, true); initCards({ getState: () => state, midSnap: () => midSnap, submit: (t) => handleDecision(t), pickCrisis: (i) => pickCrisisChoice(i), settle: (t) => settleSubmit(t), assign: (id, who) => handlers.onAssign(id, who), autoAssign: (silent) => handlers.onAutoAssign(silent), marketAct: (cid, aid) => marketAction(cid, aid), hire: (id) => { const c = (state.candidates || []).find(x => x.id === id); if (c) handlers.onHire(c); } }); }

  // تبويبات بانتقال تشويش تلفزيوني
  qsa('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.click();
      staticTransition();
      qsa('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      qsa('.tab-page').forEach(p => p.classList.toggle('active', p.id === `tab-${btn.dataset.tab}`));
    });
  });

  // هيكل الجوال: رأس وشريط سفلي بستة أماكن. الأماكن غير الموجودة بعد تُترك بلا فعل.
  const SHELL_TAB_MAP = { command: 'terminal', company: 'company', team: 'team', distribution: 'distribution', market: 'market', growth: 'product' };
  await mountShell({
    getState: () => state,
    active: 'command',
    onTab: (id) => {
      const target = SHELL_TAB_MAP[id];
      if (!target) return;
      // وضع البطاقات: الصفحات تعيش داخل الدرج، فلا بد من فتحه على التبويب المطلوب
      if (openDrawerTab(target)) return;
      const btn = qs(`.tab-btn[data-tab="${target}"]`);
      if (btn) btn.click();
    },
  });
  // الخريطة خلفية دائمة للقيادة: تُركَّب مرة واحدة ولا تُفتح ولا تُغلق
  mountBackdrop(() => state, { onNode: openRivalSheet });
  document.body.classList.add('shell-mounted');

  renderAll();
  await boot();

  // بطاقة التهيئة لأول لاعب (مرة واحدة على هذا الجهاز)
  const isFresh = state.month === 1 && !state.decisionsLog.length;
  let seenOnboarding = false;
  try { seenOnboarding = localStorage.getItem('dvos_onboarded') === '1'; } catch {}
  if (isFresh && !seenOnboarding) {
    await new Promise(resolve => {
      const ob = qs('#onboarding');
      ob.classList.remove('hidden');
      qs('#onboard-close').addEventListener('click', () => {
        sfx.click();
        ob.classList.add('hidden');
        try { localStorage.setItem('dvos_onboarded', '1'); } catch {}
        resolve();
      }, { once: true });
    });
  }

  if (state.gameOver) {
    // حفظ انتهت رحلته: يُعاد فتح تقريره بدل شاشة ميتة. النوع محفوظ مع الحفظ،
    // وللحفظات القديمة يُستنتج من حالة الشركة نفسها.
    printInstant('هذه الشركة انتهت. هذا تقريرها.', 'term-bad');
    const et = state.endingType || (checkEndings(state) || {}).type;
    if (et) openPostmortem(et);
    else printInstant('لا تقرير محفوظ لهذه الجلسة. ابدأ رحلة جديدة من شاشة البداية.', 'term-sys');
    return;
  }
  if (state.month === 1 && !state.decisionsLog.length) {
    try { beginSession(state, Date.now()); } catch { /* تجاهل */ }
    await print(`النظام يعمل. أنت ${state.founder.name}، مؤسس «${state.founder.company}».`, 'term-sys');
    await print(`في جيبك ${fmtMoney(state.cash)}، منتج ناقص، وملاءمة سوق ${Math.round(state.pmf)}%. الحرق بدأ منذ اللحظة الأولى.`, 'term-sys');
    { const sk = skillById(ensureProg(state).startSkill); if (sk) await print(`مهارتك الابتدائية: «${sk.name}» (${TIERS[sk.tier].name}). ${sk.real}. تجدها في تبويب المهارات مع المتجر.`, 'term-sys'); }
    await print('شركتك تنتج منتجًا يشتريه عملاء. المال يدخل من الإيراد ويخرج في الحرق. افتح تبويب «الشركة» لترى الأرقام وما تعنيه.', 'term-sys');
    await print('اكتب قرار شهرك الأول في الأسفل، أو المس اقتراحًا جاهزًا. لا إجابات خاطئة هنا؛ عواقب فقط.', 'term-sys');
  } else {
    printInstant(`عدت. الشهر ${state.month}، والسيولة ${fmtMoney(state.cash)}. الوادي لم يشتاق إليك.`, 'term-sys');
    try { const ses = beginSession(state, Date.now()); for (const l of ses.lines) printInstant(l, 'term-sys'); saveGame(state); } catch { /* الملخص اختياري */ }
  }
  // أزمة معلقة من جلسة سابقة: أعد عرض خياريها
  if (state.pendingCrisis) {
    printInstant(`خبر عاجل (لم يُحسم): ${state.pendingCrisis.headline}`, 'term-news');
    if (state.pendingCrisis.narrative) printInstant(state.pendingCrisis.narrative, 'term-bad');
    presentCrisisChoices();
  }
});
