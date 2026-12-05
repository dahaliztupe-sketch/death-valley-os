// لوحة سوق الإعلانات: مؤشر الحشد، كلفة الحملة الآن مقابل الأساسية، وإنفاقك هذا الشهر.
import { el, fmtMoney } from '../lib/dom.js';
import { AD_MARKET, adIndex, campaignCost, spendPayload } from '../engine/admarket.js';
import { CAMPAIGN } from '../engine/power.js';

function money(n) {
  const s = el('span', 'money', fmtMoney(n));
  s.setAttribute('dir', 'ltr');
  s.style.unicodeBidi = 'isolate';
  return s;
}

export function renderAdMarket(state, { shared = false } = {}) {
  const box = el('div', 'panel adm');
  box.appendChild(el('h3', '', 'سوق الإعلانات'));
  const market = state.flags && state.flags.adMarket;
  const idx = adIndex(market);
  const now = campaignCost(state, market);
  const row = el('div', 'adm-row');
  row.append(el('span', '', 'كلفة الحملة الآن'), money(now));
  box.appendChild(row);
  const base = el('div', 'adm-row');
  base.append(el('span', '', 'الكلفة الأساسية'), money(CAMPAIGN.cost));
  box.appendChild(base);
  box.appendChild(el('p', 'adm-note', idx > 1
    ? `السوق مزدحم: المؤشر ${Math.round(idx * 100) / 100} من ${AD_MARKET.maxIndex}. كل من يعلن يرفعها على الجميع.`
    : shared ? 'السوق المشترك فارغ: أنت أول من يعلن، والكلفة أساسية.' : 'السوق المشترك مطفأ: كلفة أساسية بلا حشد.'));
  const mine = spendPayload(state);
  box.appendChild(el('p', 'adm-note', mine.campaigns > 0
    ? `إنفاقك هذا الشهر يعادل ${mine.campaigns} حملة، ويُحتسب على الجميع عند تشغيل السوق المشترك.`
    : 'لم تعلن هذا الشهر، فالسوق لا يرتفع بسببك.'));
  return box;
}
