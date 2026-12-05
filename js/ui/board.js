// لوحة المجلس: من يجلس، ثقته، والاقتراحات الثلاثة بتصويت متوقع قبل الضغط.
import { el, fmtMoney } from '../lib/dom.js';
import { boardSeats, boardTrust, boardVote, MOTIONS, BOARD_RULES, hasBoard } from '../engine/board.js';

function money(n) {
  const span = el('span', 'money', fmtMoney(n));
  span.setAttribute('dir', 'ltr');
  span.style.unicodeBidi = 'isolate';
  return span;
}

export function renderBoard(state, h = {}) {
  const box = el('div', 'panel board');
  box.appendChild(el('h3', '', 'المجلس'));

  const seats = boardSeats(state);
  if (!hasBoard(state)) {
    box.appendChild(el('p', 'board-none', 'لا مجلس بعد. الجولة التي فيها مقعد مستثمر هي التي تفتح المجلس — بلا مقعد لا أحد يجلس فوقك.'));
    return box;
  }

  const list = el('div', 'board-seats');
  for (const s of seats) {
    const row = el('div', 'board-seat' + (s.kind === 'founder' ? ' is-founder' : ''));
    row.append(el('span', 'board-seat-name', s.name));
    const tag = el('span', 'board-seat-tag');
    if (s.kind === 'founder') tag.textContent = 'صوتك';
    else {
      // النسبة تُعزل LTR وإلا قلبها العربي إلى «%20»
      tag.append(document.createTextNode('مقعد · '));
      const pct = el('span', '', `${s.pct}%`);
      pct.setAttribute('dir', 'ltr');
      pct.style.unicodeBidi = 'isolate';
      tag.append(pct);
    }
    row.append(tag);
    list.appendChild(row);
  }
  box.appendChild(list);

  const trust = boardTrust(state);
  const trustRow = el('div', 'board-trust');
  trustRow.append(el('span', 'board-trust-label', 'ثقتهم بك'));
  const bar = el('span', 'board-trust-bar');
  const fill = el('i');
  fill.style.width = `${trust}%`;
  fill.className = trust < BOARD_RULES.fireBelow ? 'low' : trust < 55 ? 'mid' : '';
  bar.append(fill);
  trustRow.append(bar);
  const tv = el('b', 'board-trust-num', String(trust)); tv.setAttribute('dir', 'ltr');
  trustRow.append(tv);
  box.appendChild(trustRow);
  box.appendChild(el('p', 'board-next', `يجتمع كل ${BOARD_RULES.quarterMonths} أشهر. الثقة تحت ${BOARD_RULES.fireBelow} عند الاجتماع تعني إقالتك.`));

  const motions = el('div', 'board-motions');
  for (const m of MOTIONS) {
    const v = boardVote(state, m.id);
    const card = el('div', 'board-motion');
    card.append(el('div', 'board-motion-name', m.name));
    card.append(el('p', 'board-motion-effect', m.effect));
    const tally = el('div', 'board-motion-tally');
    tally.append(el('span', 'board-yes', `معك ${v.yes}`), el('span', 'board-no', `ضدك ${v.no}`));
    card.append(tally);
    const why = el('p', 'board-motion-why', v.votes.filter((x) => !x.yes && x.why).map((x) => `${x.name}: ${x.why}`).join(' · ') || 'كل الأصوات معك.');
    card.append(why);
    const btn = el('button', 'board-btn' + (v.passed ? '' : ' is-lost'), v.passed ? 'اعرض على المجلس' : 'لن يمرّ الآن');
    btn.type = 'button';
    btn.disabled = !v.passed;
    btn.addEventListener('click', () => { if (typeof h.onBoardMotion === 'function') h.onBoardMotion(m.id); });
    card.append(btn);
    motions.appendChild(card);
  }
  box.appendChild(motions);
  return box;
}
