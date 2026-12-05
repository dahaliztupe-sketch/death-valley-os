// شاشة تشريح الجثة: التقرير الملحمي، الطباعة، المشاركة، و«ماذا لو».

import { el, qs, fmtMoney } from '../lib/dom.js';
import { sfx } from '../lib/sfx.js';
import { exportLog } from '../lib/sessionlog.js';
import { makeClip } from '../lib/clip.js';
import { createCloud, runFingerprint } from '../engine/cloud.js';
import { publishScore, PUBLISH_FIELDS } from '../engine/publish.js';
import { pathSummary } from '../engine/goals.js';

export function showPostmortem(state, report, handlers) {
  const host = qs('#postmortem');
  host.innerHTML = '';
  host.dataset.ending = report.endingType || '';

  // المسارات الثلاثة: نفس درجات لقطة الأهداف، معروضة عند النهاية بلا رقم جديد
  const paths = pathSummary(state);
  const closest = paths.closest ? paths.rows.find((r) => r.id === paths.closest) : null;

  const card = el('div', 'pm-card');
  card.setAttribute('role', 'region'); card.setAttribute('aria-label', 'تقرير تشريح الشركة');
  card.innerHTML = `
    <div class="pm-tag">POST-MORTEM // LEGACY REPORT</div>
    <h1 class="pm-title">${report.endingTitle}</h1>
    <p class="pm-narrative">${report.narrative}</p>
    <div class="pm-stats">
      <div class="panel pm-stat"><div class="v">${report.months}</div><div class="k">شهرًا من الصمود</div></div>
      <div class="panel pm-stat"><div class="v">${fmtMoney(report.highestValuation)}</div><div class="k">أعلى تقييم</div></div>
      <div class="panel pm-stat"><div class="v">${fmtMoney(report.cashLeft)}</div><div class="k">سيولة متبقية</div></div>
      <div class="panel pm-stat"><div class="v">${report.brokenDreams}</div><div class="k">من الفريق مرّوا من هنا</div></div>
      ${report.stake ? `<div class="panel pm-stat"><div class="v">${report.stake.founder}%</div><div class="k">حصتك: ${fmtMoney(report.stake.value)} من أعلى تقييم</div></div>` : ''}
    </div>
    <div class="pm-section pm-paths">
      <h3>المسارات الثلاثة عند النهاية</h3>
      <div class="pm-path-list">
        ${paths.rows.map((r) => `<div class="pm-path${r.reached ? ' reached' : ''}">
          <span class="pm-path-name" title="${r.hint}">${r.name}</span>
          <span class="pm-path-bar"><span class="pm-path-fill" style="width:${r.score}%"></span></span>
          <span class="pm-path-score">${r.score}</span>
        </div>`).join('')}
      </div>
      <p class="pm-path-note">${closest ? `أقرب مسار إلى المئة: ${closest.name} — ${closest.score} من 100.` : 'لم يتحرك أي مسار عن الصفر.'} النهاية نفسها يحكمها المحرّك، لا هذه الأرقام.</p>
    </div>
    ${report.victory ? '' : `<div class="pm-section">
      <h3>الخطأ القاتل</h3>
      <p>${report.fatalMistake ? `شهر ${report.fatalMistake.month}: «${report.fatalMistake.text}»` : 'لم يكن خطأ واحدًا؛ كان موتًا بألف قرار صغير.'}</p>
    </div>`}
    <div class="pm-section">
      <h3>${report.pivotal.length >= 3 ? 'أقسى ثلاثة قرارات غيّرت المصير' : 'أقسى القرارات التي غيّرت المصير'}</h3>
      ${report.pivotal.length ? `<ol>${report.pivotal.map(p => `<li>شهر ${p.month}: ${p.text}</li>`).join('')}</ol>` : '<p>لم تتخذ قرارات كبيرة تُذكر، وهذا قرار أيضًا.</p>'}
    </div>
    <div class="pm-section">
      <h3>${report.victory ? 'كلمة أخيرة' : 'نصيحة قاسية للمستقبل'}</h3>
      <p>${report.advice}</p>
    </div>
    ${report.reality ? `<div class="pm-section"><h3>وماذا عن الواقع؟</h3>${report.reality.map(l => `<p>${l}</p>`).join('')}<p class="pm-src">المصادر مسجلة في وثائق المشروع</p></div>` : ''}
    <div class="pm-seed">كود هذا العالم: ${report.seedCode} — أرسله لأصدقائك ليموتوا في نفس الظروف</div>`;

  const clip = makeClip(report.victory ? 'dawn' : ({ bankruptcy: 'server', walkout: 'war' }[report.endingType] || 'founder'), 'pm-clip');
  if (clip) card.insertBefore(clip, card.firstChild);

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
  // لوحة الصدارة (اختيارية، تُرسل فقط بعد ضغطك): الاسم والتقييم والبذرة وبصمة القرارات. النتائج «غير موثقة».
  const cloud = createCloud();
  const TRAGIC = ['death', 'family', 'threat']; // النهايات المأساوية لا تُنشر في الصدارة العامة (قرار 2 ديسمبر، على جهة العميل فقط)
  if (cloud.enabled && !TRAGIC.includes(report.endingType)) {
    const esc = (v) => String(v).replace(/[<>&]/g, '');
    // عرض موحّد للوحة: علامة للمراكز الثلاثة الأولى، وتمييز نتيجتك أنت ببصمة التشغيل، ورتبتك إن دخلت العشرة
    const renderLB = async (ownFp) => {
      const top = await cloud.topScores(10);
      let box = card.querySelector('.pm-lb');
      if (!box) { box = el('div', 'pm-section pm-lb'); card.insertBefore(box, card.querySelector('.pm-seed')); }
      if (top === null) { box.innerHTML = '<h3>لوحة الصدارة (نتائج غير موثقة)</h3><p>تعذّر جلب لوحة الصدارة الآن. تحقّق من الشبكة ثم جرّب بعد قليل.</p>'; return; }
      if (!top.length) { box.innerHTML = '<h3>لوحة الصدارة (نتائج غير موثقة)</h3><p>لا نتائج بعد. كن أول من يصمد.</p>'; return; }
      const medal = (i) => i < 3 ? `<span class="pm-medal pm-m${i + 1}" aria-hidden="true">◆</span> ` : '';
      box.innerHTML = '<h3>لوحة الصدارة (نتائج غير موثقة)</h3><ol>' + top.map((t, i) => {
        const me = ownFp && t.fp === ownFp;
        return `<li class="${me ? 'pm-me' : ''}">${medal(i)}${esc(t.name)}: ${fmtMoney(t.valuation)} • ${t.months} شهرًا${me ? ' <b class="pm-you">أنت</b>' : ''}</li>`;
      }).join('') + '</ol>';
      if (ownFp) {
        const rank = top.findIndex(t => t.fp === ownFp);
        box.appendChild(el('p', 'pm-rank', rank >= 0 ? `رتبتك الحالية: ${rank + 1} من ${top.length}` : 'نتيجتك خارج المراكز العشرة الأولى حاليًا.'));
      }
    };
    mk('شاهد لوحة الصدارة', '', async () => { await renderLB(await runFingerprint(state)); });
    // نشر صريح: يُعرض ما سيُرفع أولًا، والرفع لا يحدث إلا بنقرة «انشر نتيجتي» (js/engine/publish.js).
    const lb = mk('أرسل نتيجتي للصدارة', '', () => { // الزر الأساسي الوحيد في الشاشة هو «شارك النتيجة»
      if (card.querySelector('.pm-publish')) return;
      const box = el('div', 'pm-section pm-publish');
      box.append(el('h3', '', 'انشر نتيجتي'));
      box.append(el('p', 'pm-pub-note', `سيُرفع: ${PUBLISH_FIELDS}`));
      const nm = el('input', 'pm-pub-input');
      nm.type = 'text'; nm.maxLength = 20; nm.value = '';
      nm.placeholder = 'اسم مستعار (حتى 20 حرفًا)'; // الافتراضي فارغ: لا نسرق اسمًا حقيقيًا ولا نقترح هوية
      nm.setAttribute('aria-label', 'الاسم المستعار في اللوحة');
      const say = el('p', 'pm-pub-note', '');
      const go = el('button', 'btn-3d btn-primary', 'انشر نتيجتي');
      go.type = 'button';
      const cancel = el('button', 'btn-3d', 'إلغاء');
      cancel.type = 'button';
      cancel.addEventListener('click', () => box.remove());
      go.addEventListener('click', async () => {
        go.disabled = true; say.textContent = 'جارٍ الرفع...';
        const r = await publishScore({ cloud, state, ending: report.endingType || '', alias: nm.value, consent: true });
        if (!r.ok) { say.textContent = r.reason === 'alias-required' ? 'اكتب اسمًا مستعارًا أولًا.' : 'تعذر الرفع الآن.'; go.disabled = false; return; }
        say.textContent = r.ok && r.status === 403 ? 'لديك نتيجة أعلى محفوظة، لم تُستبدل.' : 'نُشرت نتيجتك.';
        box.querySelectorAll('input,button').forEach((b) => { b.disabled = true; });
        await renderLB(r.fingerprint || await runFingerprint(state));
      });
      const row = el('div', 'pm-pub-row'); row.append(nm, go, cancel);
      box.append(row, say);
      card.insertBefore(box, card.querySelector('.pm-seed'));
    });
  }
  mk('انسخ سجل الجلسة (للاختبار)', '', () => { const t = exportLog(); if (navigator.clipboard) navigator.clipboard.writeText(t); });
  mk('اطبع التقرير', '', () => window.print());
  mk('ماذا لو؟ عودة ثلاثة أشهر', '', () => handlers.onWhatIf());
  mk('شركة جديدة', 'btn-danger', () => handlers.onNewGame());

  card.appendChild(actions);
  host.appendChild(card);
  host.classList.remove('hidden');
  if (report.victory) sfx.chime(); else sfx.crash();
}
