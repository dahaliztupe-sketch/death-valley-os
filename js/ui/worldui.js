// V2: شاشة العالم — خريطة الأرض بشكل إلكتروني، مع شريط زمن (تاريخ ظاهر، إيقاف/تشغيل/تسريع).
// اللعب نصف تلقائي: التشغيل يقدّم الشهور، ويتوقف عند أي شيء يحتاج قرارًا (بطاقة الشهر أو حارس المهام).
import { el } from '../lib/dom.js';
import { sfx } from '../lib/sfx.js';
import { createGlobe } from './globe.js';
import { marketSnapshot, actionState, compActionById, takeoverOffer, resolveTakeover } from '../data/market.js';

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const START_YEAR = 2026;
const START_MONTH = 0; // يناير

export function monthLabel(month) {
  const m = Math.max(1, month || 1);
  const idx = START_MONTH + (m - 1);
  return MONTHS[idx % 12] + ' ' + (START_YEAR + Math.floor(idx / 12));
}

// موقع ثابت لكل منافس على الخريطة (من معرّفه)، حتى لا تقفز العُقد بين الشهور.
const SPOTS = [
  [55.3, 25.2], [46.7, 24.7], [28.0, -26.2], [3.4, 6.5], [-0.1, 51.5], [-74.0, 40.7],
  [-122.4, 37.8], [-99.1, 19.4], [-46.6, -23.5], [77.2, 28.6], [103.8, 1.35], [139.7, 35.7],
  [151.2, -33.9], [37.6, 55.8], [12.5, 41.9], [18.4, -33.9],
];
export function spotFor(id, i) {
  let h = 0;
  for (let k = 0; k < id.length; k++) h = (h * 31 + id.charCodeAt(k)) % 9973;
  return SPOTS[(h + i) % SPOTS.length];
}
const x = (lon) => lon + 180;
const y = (lat) => 90 - lat;

export function openWorld(getState, opts) {
  const o = opts || {};
  const ov = el('div', 'world-ov');
  ov.id = 'world-screen';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', 'العالم');

  // ── HUD أعلى الشاشة
  const hud = el('div', 'world-hud');
  const co = el('div', 'wh-co');
  co.append(el('b', 'wh-name', (getState() && getState().companyName) || 'شركتك'));
  co.append(el('span', 'wh-stage', ''));
  const nums = el('div', 'wh-nums');
  const nDate = el('span', 'wh-num'); const nCash = el('span', 'wh-num'); const nMrr = el('span', 'wh-num'); const nShare = el('span', 'wh-num');
  nums.append(nDate, nCash, nMrr, nShare);
  hud.append(co, nums);
  ov.append(hud);

  // ── الكوكب (كرة أورثوغرافية على Canvas)
  const mapWrap = el('div', 'world-map');
  const canvas = document.createElement('canvas');
  canvas.className = 'wm-canvas';
  mapWrap.append(canvas);
  mapWrap.append(el('div', 'wm-legend', 'شركتك ◆ · المنافسون ● · اسحب الكرة لتدويرها'));
  ov.append(mapWrap);
  const card = el('div', 'world-co-card');
  mapWrap.append(card);
  const showCompany = (n) => {
    const s2 = getState(); if (!s2) return;
    const rows = marketSnapshot(s2).rows;
    const row = rows.find((r) => r.id === n.id); if (!row) return;
    const comp = { id: row.id, name: row.name, share: row.share / 100, quality: row.quality, price: row.price, tier: row.tier, stance: row.stance };
    const TIER = { big: 'كبيرة', mid: 'متوسطة', startup: 'ناشئة' };
    const ST = { friendly: 'صديقة', neutral: 'محايدة', hostile: 'عدوّة' };
    card.innerHTML = '';
    card.append(el('b', 'wcc-name', row.name));
    card.append(el('span', 'wcc-meta', `${TIER[row.tier] || row.tier} · ${ST[row.stance] || row.stance} · حصة ${row.share}% · جودة ${row.quality}`));
    const acts = el('div', 'wcc-acts');
    for (const a of actionState(s2, comp)) {
      const b = el('button', 'wcc-btn' + (a.disabled ? ' off' : ''), a.label + ' · $' + a.cost);
      b.type = 'button'; b.disabled = !!a.disabled; if (a.disabled) b.title = a.why;
      b.addEventListener('click', () => {
        if (a.disabled) return;
        const res = o.onAction ? o.onAction(row.id, a.id) : null;
        if (res && res.narrative) card.append(el('p', 'wcc-note', res.narrative));
        render();
      });
      acts.append(b);
    }
    card.append(acts);
    card.classList.add('on');
  };
  const globe = createGlobe(canvas, { lon: 30, lat: 22, onNode: showCompany });
  const offerBar = el('div', 'world-offer');
  mapWrap.append(offerBar);
  const feed = el('div', 'world-feed');
  mapWrap.prepend(feed);

  // ── شريط الزمن
  const bar = el('div', 'world-time');
  const date = el('div', 'wt-date');
  const play = el('button', 'wt-btn', '▶'); play.type = 'button'; play.setAttribute('aria-label', 'تشغيل الوقت');
  const speed = el('button', 'wt-btn wt-speed', '×1'); speed.type = 'button'; speed.setAttribute('aria-label', 'سرعة الوقت');
  const end = el('button', 'wt-end', 'أنهِ الشهر'); end.type = 'button';
  bar.append(date, play, speed, end);
  ov.append(bar);
  const tabs = el('nav', 'world-tabs');
  const mk = (label, fn, active) => {
    const b = el('button', 'wt-tab' + (active ? ' on' : ''), label); b.type = 'button';
    if (fn) b.addEventListener('click', () => { sfx.click(); fn(); });
    return b;
  };
  tabs.append(
    mk('العالم', null, true),
    mk('الشركة', o.onCompany),
    mk('الفريق', o.onTeam),
    mk('السوق', o.onMarket)
  );
  ov.append(tabs);

  let playing = false, mult = 1, timer = null;
  const needsPlayer = () => /ما قرارك لهذا الشهر/.test(document.body.innerText || '');
  const speedMs = () => (mult === 1 ? 1700 : 800);

  function stop() { playing = false; play.textContent = '▶'; play.setAttribute('aria-label', 'تشغيل الوقت'); clearTimeout(timer); timer = null; }
  function tick() {
    if (!playing) return;
    // نصف تلقائي: يتوقف عند أي بطاقة تحتاج قرار اللاعب، ويكمل بطاقات النتيجة وحده.
    if (needsPlayer()) { stop(); return; }
    if (o.onEndMonth) o.onEndMonth();
    timer = setTimeout(tick, speedMs());
  }
  play.addEventListener('click', () => {
    sfx.click();
    if (playing) { stop(); return; }
    if (needsPlayer()) return; // لا تشغيل فوق قرار مفتوح
    playing = true; play.textContent = '⏸'; play.setAttribute('aria-label', 'إيقاف الوقت');
    timer = setTimeout(tick, 200);
  });
  speed.addEventListener('click', () => { sfx.click(); mult = mult === 1 ? 2 : 1; speed.textContent = '×' + mult; if (playing) { clearTimeout(timer); timer = setTimeout(tick, 200); } });
  end.addEventListener('click', () => { sfx.click(); stop(); if (o.onEndMonth) o.onEndMonth(); });
  const close = el('button', 'world-close', '✕'); close.type = 'button'; close.setAttribute('aria-label', 'إغلاق العالم');
  close.addEventListener('click', () => { stop(); globe.stop(); ov.remove(); if (o.onClose) o.onClose(); });
  bar.append(close);

  function render() {
    const s = getState(); if (!s) return;
    const snap = marketSnapshot(s);
    nDate.textContent = 'الشهر ' + s.month + ' · ' + monthLabel(s.month);
    nCash.textContent = 'نقد $' + Math.round(s.cash || 0).toLocaleString('en-US');
    nMrr.textContent = 'إيراد $' + Math.round(s.mrr || 0).toLocaleString('en-US');
    nShare.textContent = 'حصتك ' + snap.playerShare + '%';
    date.textContent = monthLabel(s.month);
    const st = ov.querySelector('.wh-stage');
    const HQ = { garage: 'المرآب', cowork: 'مساحة عمل مشتركة', office: 'مكتب خاص', tower: 'برج المقر' };
    if (st) st.textContent = s.stage ? 'المقر: ' + (HQ[s.stage] || s.stage) : '';
    const list = [{ lon: 31.2, lat: 30.0, me: true, size: snap.playerShare }];
    snap.rows.forEach((r, i) => { const pos = spotFor(r.id, i); list.push({ id: r.id, name: r.name, lon: pos[0], lat: pos[1], me: false, size: r.share, tier: r.tier, stance: r.stance }); });
    globe.setNodes(list);
    // عرض شراء من شركة أكبر: شريط فوق الكرة، والقرار بيد اللاعب.
    const offer = takeoverOffer(s);
    offerBar.innerHTML = '';
    if (offer) {
      offerBar.append(el('b', 'wo-title', `«${offer.name}» تريد شراءك بـ${offer.price}$`));
      offerBar.append(el('span', 'wo-sub', `حصتها ${offer.share}% · عرض واحد كل ستة أشهر`));
      const row = el('div', 'wo-row');
      const mk = (label, choice) => {
        const b = el('button', 'wo-btn', label); b.type = 'button';
        b.addEventListener('click', () => {
          const r = resolveTakeover(s, choice, offer);
          if (r && r.line) feed.textContent = r.line;
          render();
        });
        return b;
      };
      row.append(mk('بِع الشركة', 'sell'), mk('فاوض', 'counter'), mk('ارفض', 'refuse'));
      offerBar.append(row);
      offerBar.classList.add('on');
    } else offerBar.classList.remove('on');
    // الأخبار: أكبر حركة هذا الشهر + من دخل ومن خرج، بلغة اللاعب لا بلغة الأرقام.
    const movers = snap.rows.slice().sort((a, b) => (b.move || 0) - (a.move || 0)).slice(0, 2);
    const bits = [];
    if (movers[0] && movers[0].move > 0.5) bits.push(`«${movers[0].name}» كسب ${movers[0].move} نقطة حصة هذا الشهر`);
    const bigs = snap.rows.filter((r) => r.tier === 'big').length;
    const foes = snap.rows.filter((r) => r.stance === 'hostile').length;
    bits.push(`${bigs} شركة كبيرة في السوق · ${foes} تعاديك الآن`);
    if (snap.deaths) bits.push(`${snap.deaths} شركة خرجت من السوق`); else if (snap.births) bits.push(`${snap.births} ناشئة دخلت السوق`);
    feed.textContent = bits.join(' · ');
  }
  render();
  const repaint = setInterval(render, 900);
  const cleanup = () => { clearInterval(repaint); globe.stop(); };
  ov.addEventListener('dvos-world-close', cleanup);
  return ov;
}
