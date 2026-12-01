// شاشة تشريح الجثة: التقرير الملحمي، الطباعة، المشاركة، و«ماذا لو».

import { el, qs, fmtMoney } from '../lib/dom.js';
import { sfx } from '../lib/sfx.js';

export function showPostmortem(state, report, handlers) {
  const host = qs('#postmortem');
  host.innerHTML = '';

  const card = el('div', 'pm-card');
  card.innerHTML = `
    <div class="pm-tag">POST-MORTEM // LEGACY REPORT</div>
    <h1 class="pm-title">${report.endingTitle}</h1>
    <p class="pm-narrative">${report.narrative}</p>
    <div class="pm-stats">
      <div class="panel pm-stat"><div class="v">${report.months}</div><div class="k">شهرًا من الصمود</div></div>
      <div class="panel pm-stat"><div class="v">${fmtMoney(report.highestValuation)}</div><div class="k">أعلى تقييم</div></div>
      <div class="panel pm-stat"><div class="v">${fmtMoney(report.cashLeft)}</div><div class="k">سيولة متبقية</div></div>
      <div class="panel pm-stat"><div class="v">${report.brokenDreams}</div><div class="k">موظفًا مروا من هنا</div></div>
    </div>
    ${report.victory ? '' : `<div class="pm-section">
      <h3>الخطأ القاتل</h3>
      <p>${report.fatalMistake ? `شهر ${report.fatalMistake.month}: «${report.fatalMistake.text}»` : 'لم يكن خطأ واحدًا؛ كان موتًا بألف قرار صغير.'}</p>
    </div>`}
    <div class="pm-section">
      <h3>أقسى ثلاثة قرارات غيّرت المصير</h3>
      ${report.pivotal.length ? `<ol>${report.pivotal.map(p => `<li>شهر ${p.month}: ${p.text}</li>`).join('')}</ol>` : '<p>لم تتخذ قرارات كبيرة تُذكر، وهذا قرار أيضًا.</p>'}
    </div>
    <div class="pm-section">
      <h3>${report.victory ? 'كلمة أخيرة' : 'نصيحة قاسية للمستقبل'}</h3>
      <p>${report.advice}</p>
    </div>
    ${report.reality ? `<div class="pm-section"><h3>وماذا عن الواقع؟</h3>${report.reality.map(l => `<p>${l}</p>`).join('')}<p class="pm-src">مصادر في الأرشيف: docs/SOURCES.md</p></div>` : ''}
    <div class="pm-seed">كود هذا العالم: ${report.seedCode} — أرسله لأصدقائك ليموتوا في نفس الظروف</div>`;

  const actions = el('div', 'pm-actions');
  const mk = (label, cls, fn) => {
    const b = el('button', `btn-3d ${cls}`, label);
    b.addEventListener('click', () => { sfx.click(); fn(); });
    actions.appendChild(b);
    return b;
  };
  mk('شارك النتيجة', 'btn-primary', () => {
    if (navigator.share) {
      navigator.share({ title: 'Death Valley OS', text: report.shareText }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(report.shareText);
      mkShareLabel.textContent = 'نُسخ النص!';
    }
  });
  const mkShareLabel = actions.lastChild;
  mk('اطبع التقرير', '', () => window.print());
  mk('ماذا لو؟ عودة ثلاثة أشهر', '', () => handlers.onWhatIf());
  mk('شركة جديدة', 'btn-danger', () => handlers.onNewGame());

  card.appendChild(actions);
  host.appendChild(card);
  host.classList.remove('hidden');
  if (report.victory) sfx.chime(); else sfx.crash();
}
