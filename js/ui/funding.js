// لوحة التمويل: جدول الحصص وعرض الجولة. كل رقم يُعرض من المحرك، ولا زر يقبل جولة
// لا يعرض أثرها على الحصة قبل الضغط.
import { el, fmtMoney } from '../lib/dom.js';
import { offerFor, capTableOf, roundsOf, fundingEligibility, ROUND_RULES } from '../engine/funding.js';
import { computeValuation } from '../engine/state.js';
import { showPitch } from './pitch.js';

function money(n) {
  const span = el('span', 'money', fmtMoney(n));
  span.setAttribute('dir', 'ltr');
  span.style.unicodeBidi = 'isolate';
  return span;
}

export function renderFunding(state, h = {}) {
  const box = el('div', 'panel funding');
  box.appendChild(el('h3', '', 'التمويل'));

  const top = el('div', 'fund-top');
  const val = el('div', 'fund-val');
  val.append(el('span', 'fund-val-label', 'التقييم الآن'), money(computeValuation(state)));
  const rounds = roundsOf(state);
  const count = el('div', 'fund-count');
  count.append(el('span', 'fund-val-label', 'جولات مأخوذة'), el('b', '', `${rounds.length} من ${ROUND_RULES.maxRounds}`));
  top.append(val, count);
  box.appendChild(top);

  const table = el('div', 'fund-cap');
  table.appendChild(el('div', 'fund-cap-title', 'جدول الحصص'));
  for (const row of capTableOf(state)) {
    const r = el('div', 'fund-cap-row' + (row.kind === 'founder' ? ' is-founder' : ''));
    r.append(el('span', 'fund-cap-name', row.name));
    const pct = el('span', 'fund-cap-pct', `${row.pct}%`);
    pct.setAttribute('dir', 'ltr');
    r.append(pct);
    table.appendChild(r);
  }
  if (!rounds.length) table.appendChild(el('p', 'fund-cap-note', 'أنت تملك الشركة كلها. أي جولة تخصم من حصتك نهائيًا.'));
  box.appendChild(table);

  const pitchBtn = el('button', 'fund-pitch', 'اعرض على المستثمر');
  pitchBtn.type = 'button';
  pitchBtn.addEventListener('click', () => { if (typeof h.onPitch === 'function') h.onPitch(); else showPitch(state); });
  box.appendChild(pitchBtn);

  const offer = offerFor(state);
  if (offer) {
    const card = el('div', 'fund-offer');
    card.appendChild(el('div', 'fund-offer-name', `${offer.name} · الشهر ${offer.month}`));
    const rows = [
      ['يرفع', offer.raise],
      ['تقييم قبل الجولة', offer.pre],
      ['تقييم بعد الجولة', offer.post],
    ];
    for (const [label, n] of rows) {
      const r = el('div', 'fund-offer-row');
      r.append(el('span', '', label), money(n));
      card.appendChild(r);
    }
    const share = el('div', 'fund-offer-row is-key');
    share.append(el('span', '', 'حصته من الشركة'), el('b', '', `${offer.pct}%`));
    card.appendChild(share);
    card.appendChild(el('p', 'fund-offer-term', offer.boardSeat
      ? 'مقابل مقعد في المجلس: صوته يصير جزءًا من قرارات الشركة.'
      : 'بلا مقعد في المجلس: مال فقط، والقرار يبقى لك.'));
    const btn = el('button', 'fund-accept', 'اقبل الجولة');
    btn.type = 'button';
    btn.addEventListener('click', () => { if (typeof h.onAcceptRound === 'function') h.onAcceptRound(offer); });
    card.appendChild(btn);
    card.appendChild(el('p', 'fund-offer-note', 'السيولة تدخل فورًا، والحصة تُخصم نهائيًا. لا تراجع.'));
    box.appendChild(card);
  } else {
    const why = fundingEligibility(state);
    box.appendChild(el('p', 'fund-none', why.ok ? 'لا عرض جولة الآن.' : `لا عرض جولة الآن: ${why.reason}.`));
  }
  return box;
}
