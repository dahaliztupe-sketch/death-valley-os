// لوحة المتصدرين: تُبنى من cloud.topScores. لا تُرسم أصلًا لو العلم السحابي مطفأ.
import { el, fmtMoney } from '../lib/dom.js';
import { createCloud } from '../engine/cloud.js';
import { leaderboardRows, leaderboardState } from '../engine/leaderboard.js';
import { runFingerprint } from '../engine/cloud.js';

function money(n) {
  const s = el('span', 'money', fmtMoney(n));
  s.setAttribute('dir', 'ltr');
  s.style.unicodeBidi = 'isolate';
  return s;
}

export function renderLeaderboard({ host, cloud = createCloud(), limit = 20, state = null } = {}) {
  const box = el('div', 'panel lb');
  box.appendChild(el('h3', '', 'المتصدرون'));
  const note = el('p', 'lb-note', 'أسماء مستعارة وأرقام فقط: لا بريد ولا معرّف جهاز.');
  box.appendChild(note);
  const list = el('div', 'lb-list');
  box.appendChild(list);
  host.appendChild(box);
  if (!cloud.enabled) { note.textContent = 'اللوحة غير متاحة الآن.'; return box; }

  const paint = (kind, rows, ownFp) => {
    list.textContent = '';
    if (kind === 'error') { list.append(el('p', 'lb-note', 'تعذّر جلب لوحة الصدارة الآن. تحقّق من الشبكة ثم جرّب بعد قليل.')); return; }
    if (kind === 'empty') { list.append(el('p', 'lb-note', 'لا أحد على اللوحة بعد. كن الأول.')); return; }
    rows.forEach((r) => {
      const mine = ownFp && r.fp && r.fp === ownFp;
      const row = el('div', 'lb-row' + (mine ? ' is-me' : ''));
      row.append(el('span', 'lb-rank', String(r.rank)));
      const mid = el('div', 'lb-mid');
      mid.append(el('span', 'lb-alias', r.alias + (mine ? ' · أنت' : '')), el('span', 'lb-meta', `${r.months} شهرًا · ${r.ending}`));
      row.append(mid, money(r.valuation));
      list.append(row);
    });
  };

  const btn = el('button', 'lb-btn', 'حدّث اللوحة');
  btn.type = 'button';
  const load = async () => {
    btn.disabled = true; btn.textContent = '...';
    const res = await cloud.topScores(limit);
    let ownFp = null;
    if (state) { try { ownFp = await runFingerprint(state); } catch { ownFp = null; } }
    paint(leaderboardState(res), leaderboardRows(res, limit), ownFp);
    btn.disabled = false; btn.textContent = 'حدّث اللوحة';
  };
  btn.addEventListener('click', load);
  box.appendChild(btn);
  load();
  return box;
}
