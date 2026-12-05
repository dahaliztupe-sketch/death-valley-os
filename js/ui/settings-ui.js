// لوحة الإعدادات (حوار): صوت، عرض، لمس، بيانات (تصدير/استيراد/مسح)، مساعدة، حول، تشخيص للإبلاغ عن خلل.
import { el } from '../lib/dom.js';
import { getSettings, setSetting, resetSettings, onSettings } from '../lib/settings.js';
import { setSfxVolume, setAmbientVolume, sfx } from '../lib/sfx.js';
import { setMusicVolume } from '../lib/music.js';
import { resetLegacy, activateLegacy } from '../engine/legacy.js';
import { ACHIEVEMENTS, loadAch, resetAch } from '../engine/achievements.js';
import { createAccounts } from '../engine/accounts.js';
import { createCloud } from '../engine/cloud.js';
import { setSync } from '../engine/cloudsync.js';
import { clearSave } from '../engine/state.js';
import { listSlots, writeSlot, readSlot, deleteSlot } from '../engine/storage.js';
import { renderScene } from './scene.js';
import { renderLeaderboard } from './leaderboard.js';
import { cloudAvailable } from '../engine/cloudsync.js';

const SAVE_KEY = 'dvos_save_v1';
export function applyAudioSettings() { const s = getSettings(); setMusicVolume(s.music); setSfxVolume(s.sfx); setAmbientVolume(s.ambient); }
onSettings((s, k) => { if (['music', 'sfx', 'ambient', '*'].includes(k)) applyAudioSettings(); });
applyAudioSettings();

export function validSave(txt) {
  try { const o = JSON.parse(txt); return !!o && typeof o === 'object' && typeof o.month === 'number' && typeof o.cash === 'number' && o.month >= 1 && o.month <= 200 && Array.isArray(o.decisionsLog || []); } catch { return false; }
}
function slider(label, key) {
  const row = el('label', 'set-row'); const id = 'set-' + key;
  const inp = el('input'); inp.type = 'range'; inp.min = '0'; inp.max = '100'; inp.step = '5'; inp.id = id;
  inp.value = String(Math.round(getSettings()[key] * 100)); inp.setAttribute('aria-label', label);
  const out = el('span', 'set-val', inp.value + '%');
  inp.addEventListener('input', () => { out.textContent = inp.value + '%'; setSetting(key, Number(inp.value) / 100); });
  inp.addEventListener('change', () => { if (key === 'sfx') sfx.click(); });
  row.append(el('span', 'set-lbl', label), inp, out); return row;
}
function seg(label, key, opts) {
  const row = el('div', 'set-row'); row.append(el('span', 'set-lbl', label));
  const g = el('div', 'set-seg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', label);
  const draw = () => { for (const b of g.children) b.setAttribute('aria-checked', String(String(getSettings()[key]) === b.dataset.v)); };
  for (const [v, t] of opts) { const b = el('button', 'set-opt', t); b.type = 'button'; b.dataset.v = String(v); b.setAttribute('role', 'radio'); b.addEventListener('click', () => { setSetting(key, v); draw(); }); g.append(b); }
  draw(); row.append(g); return row;
}
function actionBtn(t, fn, danger) { const b = el('button', 'set-btn' + (danger ? ' danger' : ''), t); b.type = 'button'; b.addEventListener('click', () => fn(b)); return b; }
function section(title, ...kids) { const s = el('section', 'set-sec'); s.append(el('h3', '', title), ...kids); return s; }

// وضع الرسوم: المفتاح الحقيقي هو localStorage dv_lowgfx (يفهمه scene3d/scene)؛ لا نخزنه في ملف الإعدادات حتى لا يتعارض المصدران.
const GFX_KEY = 'dv_lowgfx';
function gfxCurrent() {
  try { const v = localStorage.getItem(GFX_KEY); if (v === '1') return 'low'; if (v === '0') return 'full'; if (v === 'static') return 'static'; } catch {}
  return 'auto';
}
function gfxRow(getState, say) {
  const row = el('div', 'set-row'); row.append(el('span', 'set-lbl', 'الرسوم'));
  const g = el('div', 'set-seg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', 'الرسوم');
  const opts = [['auto', 'تلقائي'], ['low', 'موفّر'], ['full', 'كاملة'], ['static', 'صورة ثابتة']];
  const draw = () => { for (const b of g.children) b.setAttribute('aria-checked', String(gfxCurrent() === b.dataset.v)); };
  for (const [v, t] of opts) {
    const b = el('button', 'set-opt', t); b.type = 'button'; b.dataset.v = v; b.setAttribute('role', 'radio');
    b.addEventListener('click', () => {
      try {
        if (v === 'auto') localStorage.removeItem(GFX_KEY); else if (v === 'low') localStorage.setItem(GFX_KEY, '1'); else if (v === 'full') localStorage.setItem(GFX_KEY, '0'); else localStorage.setItem(GFX_KEY, 'static');
      } catch {}
      draw();
      const host = document.getElementById('scene-art');
      const cardOpen = document.body.classList.contains('card-mode');
      if (host && getState && !cardOpen) { delete host.dataset.stage; host.innerHTML = ''; renderScene(getState()); }
      say(cardOpen ? 'حُفظ الاختيار. خلفية البطاقات صورة ثابتة أصلًا، ويظهر أثر الاختيار في المشهد ثلاثي الأبعاد.' : (v === 'static' ? 'صورة ثابتة الآن: أخف وضع على الجهاز.' : 'طبّقنا وضع الرسوم: ' + t + '.'));
    });
    g.append(b);
  }
  draw(); row.append(g); return row;
}

export function openSettings(getState) {
  if (document.getElementById('settings-dlg')) return;
  const back = el('div', 'set-back'); back.id = 'settings-dlg';
  const dlg = el('div', 'set-dlg'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', 'الإعدادات');
  const head = el('div', 'set-head'); head.append(el('h2', '', 'الإعدادات'));
  const close = actionBtn('✕ إغلاق', () => shut()); close.classList.add('set-close'); head.append(close);
  const prev = document.activeElement;
  const shut = () => { document.removeEventListener('keydown', onKey); back.remove(); if (prev && prev.focus) prev.focus(); };
  const onKey = (e) => {
    if (e.key === 'Escape') shut();
    if (e.key === 'Tab') { const f = [...dlg.querySelectorAll('button,input,a[href]')].filter((x) => !x.disabled); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  };
  document.addEventListener('keydown', onKey); back.addEventListener('click', (e) => { if (e.target === back) shut(); });

  const status = el('p', 'set-status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const say = (t) => { status.textContent = t; };

  const acct = createAccounts();
  const account = (() => {
    const sec = section('الحساب (اختياري)');
    if (!acct.available()) { sec.append(el('p', 'set-note', 'الحساب غير متاح الآن. اللعبة تعمل بلا حساب.')); return sec; }
    const draw = () => {
      sec.querySelectorAll('.acc-body').forEach((n) => n.remove());
      const box = el('div', 'acc-body'); box.style.cssText = 'display:flex;flex-direction:column;gap:8px';
      if (acct.email()) {
        box.append(el('p', 'set-note', 'مرتبط بالبريد: \u2066' + acct.email() + '\u2069. تقدمك السحابي يتبعك على أي جهاز تدخل منه.'),
          actionBtn('اخرج من الحساب', () => { acct.signOut(); setSync(false); document.dispatchEvent(new Event('dvos-cloud-changed')); say('خرجت، وأوقفنا الحفظ السحابي معك. حفظك المحلي باقٍ على جهازك.'); draw(); }));
      } else {
        box.append(el('p', 'set-note', 'احفظ تقدمك السحابي بحساب كي لا يضيع عند مسح المتصفح أو تغيير الجهاز. كلمة المرور تذهب إلى Google/Firebase فقط ولا نخزنها.'));
        const em = el('input', 'set-input'); em.type = 'email'; em.autocomplete = 'email'; em.placeholder = 'البريد'; em.setAttribute('aria-label', 'البريد الإلكتروني'); em.dir = 'ltr';
        const pw = el('input', 'set-input'); pw.type = 'password'; pw.autocomplete = 'current-password'; pw.placeholder = 'كلمة المرور (8 أحرف أو أكثر)'; pw.setAttribute('aria-label', 'كلمة المرور'); pw.dir = 'ltr';
        const msg = (r) => say(r.ok ? 'تم.' : ({ 'invalid-input': 'تحقّق من البريد. كلمة المرور 8 أحرف أو أكثر.', 'no-session': 'لا توجد جلسة سحابية بعد. العب شهرًا ثم جرّب.', EMAIL_EXISTS: 'هذا البريد مسجل. استخدم «ادخل بحسابي».', INVALID_LOGIN_CREDENTIALS: 'بريد أو كلمة مرور غير صحيحة.' }[r.reason] || 'تعذّر الآن. جرّب بعد قليل.'));
        box.append(em, pw,
          actionBtn('اربط تقدمي بهذا الحساب (جديد)', async () => { say('...'); let r = await acct.link(em.value.trim(), pw.value);
            if (!r.ok && r.reason === 'no-session') {
              const s = await createCloud().ensureSession();
              if (!s.ok) { say('تعذر الاتصال بالسحابة الآن. تحقق من الشبكة ثم أعد المحاولة.'); return; }
              r = await acct.link(em.value.trim(), pw.value);
            }
            msg(r); if (r.ok) { setSync(true); document.dispatchEvent(new Event('dvos-cloud-changed')); say('تم. المزامنة السحابية مفعّلة الآن لحسابك.'); draw(); } }),
          actionBtn('ادخل بحسابي (جهاز آخر)', async () => { say('...'); const r = await acct.signIn(em.value.trim(), pw.value); msg(r); if (r.ok) { setSync(true); document.dispatchEvent(new Event('dvos-cloud-changed')); say('تم. المزامنة السحابية مفعّلة الآن لحسابك.'); draw(); } }),
          actionBtn('نسيت كلمة المرور', async () => { const r = await acct.reset(em.value.trim()); say(r.ok ? 'أُرسل رابط إعادة التعيين إن كان البريد مسجلًا.' : 'أدخل بريدًا صحيحًا أولًا.'); }));
      }
      sec.append(box);
    };
    draw(); return sec;
  })();
  const got = new Set(loadAch());
  const slotList = listSlots();
  const slots = section('خانات الحفظ (على هذا الجهاز)',
    el('p', 'set-note', 'الحفظ التلقائي يعمل بعد كل شهر. الخانات نسخ مسمّاة تعود إليها متى شئت، بلا حساب ولا شبكة.'),
    actionBtn('احفظ تشغيلي الحالي في خانة', () => {
      const raw = localStorage.getItem(SAVE_KEY); if (!raw) return say('لا يوجد تشغيل لحفظه بعد.');
      const name = prompt('اسم الخانة (مثال: محاولة الخليج)'); if (!name) return;
      const r = writeSlot('s' + Date.now(), name, raw);
      say(r.ok ? 'تم حفظ الخانة.' : 'تعذّر الحفظ على هذا المتصفح.');
      draw();
    }),
    ...(slotList.length ? slotList.map((sl) => el('div', 'set-row',
      actionBtn(`${sl.name} · شهر ${sl.month}`, () => {
        const full = readSlot(sl.id); if (!full) return say('هذه الخانة تالفة ولا يمكن تحميلها.');
        if (!confirm(`تحمّل «${sl.name}» (شهر ${sl.month})؟ تشغيلك الحالي يُستبدل.`)) return;
        localStorage.setItem(SAVE_KEY, JSON.stringify(full.state));
        say('تم التحميل، تُعاد اللعبة...'); setTimeout(() => location.reload(), 600);
      }),
      actionBtn('احذف', () => { if (!confirm('تحذف هذه الخانة؟')) return; deleteSlot(sl.id); say('تم الحذف.'); draw(); }, true))) : [el('p', 'set-note', 'لا خانات بعد.')]));
  const ach = section('الإنجازات (' + got.size + '/' + ACHIEVEMENTS.length + ')', ...ACHIEVEMENTS.map((a) => el('p', 'set-note', (got.has(a.id) ? '🏅 ' : '🔒 ') + a.title + ': ' + a.desc)));
  const data = section('البيانات',
    actionBtn('صدّر حفظي (ملف)', () => {
      const raw = localStorage.getItem(SAVE_KEY); if (!raw) return say('لا يوجد حفظ لتصديره.');
      const a = el('a'); a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' })); a.download = 'death-valley-save.json'; document.body.append(a); a.click(); a.remove(); say('تم تنزيل ملف الحفظ.');
    }),
    (() => {
      const f = el('input'); f.type = 'file'; f.accept = 'application/json,.json'; f.hidden = true;
      f.addEventListener('change', async () => {
        const file = f.files && f.files[0]; if (!file) return;
        if (file.size > 2e6) return say('الملف كبير جدًا.');
        const txt = await file.text();
        if (!validSave(txt)) return say('الملف ليس حفظًا صالحًا. لم يتغير شيء.');
        if (!confirm('تستبدل تشغيلك الحالي بهذا الحفظ؟')) return;
        localStorage.setItem(SAVE_KEY, txt); say('تم الاستيراد، تُعاد تحميل اللعبة...'); setTimeout(() => location.reload(), 600);
      });
      const b = actionBtn('استورد حفظًا (ملف)', () => f.click()); b.append(f); return b;
    })(),
    actionBtn('امسح ذاكرة الوادي', () => { if (!confirm('تمسح ما تتذكره الشخصيات من تشغيلاتك السابقة؟ لا يتأثر تشغيلك الحالي.')) return; resetLegacy(); resetAch(); activateLegacy(); say('تم مسح ذاكرة الوادي والإنجازات.'); }, true),
    actionBtn('احذف نسختي السحابية', async () => {
      if (!confirm('تحذف نسخة حفظك من السحابة؟ حفظك على هذا الجهاز لا يتأثر.')) return;
      const c = createCloud();
      if (!c.enabled) return say('الحفظ السحابي غير مفعّل، فلا شيء للحذف.');
      const r = await c.deleteSlot();
      say(r.ok ? 'حُذفت نسختك السحابية. لحذف إدخال لوحة الصدارة استخدم الزر الذي بعده.' : 'تعذر الحذف الآن (لا اتصال؟). جرّب لاحقًا.');
    }),
    actionBtn('احذف إدخالي من لوحة الصدارة', async () => {
      if (!confirm('تحذف إدخالك من لوحة الصدارة العامة؟ لا يتأثر حفظك ولا تقدمك.')) return;
      const c = createCloud();
      if (!c.enabled) return say('لوحة الصدارة غير مفعّلة، فلا شيء للحذف.');
      const r = await c.deleteScore();
      say(r.ok ? 'حُذف إدخالك من لوحة الصدارة.' : 'تعذر الحذف الآن (لا اتصال؟). جرّب لاحقًا.');
    }),
    actionBtn('ابدأ لعبة جديدة (يمسح التشغيل الحالي)', () => { if (!confirm('تمسح تشغيلك الحالي وتبدأ من جديد؟ لا رجعة في هذا.')) return; clearSave(); location.href = 'start.html'; }, true),
  );
  const diag = () => { const s = getState ? getState() : null; return ['Death Valley OS web', 'ua: ' + navigator.userAgent, 'screen: ' + innerWidth + 'x' + innerHeight + ' @' + (devicePixelRatio || 1), 'month: ' + (s ? s.month : '?'), 'settings: ' + JSON.stringify(getSettings()), 'time: ' + new Date().toISOString()].join('\n'); };
  const help = section('مساعدة',
    actionBtn('أعد عرض التلميح الأول', () => { try { localStorage.removeItem('dvos_ftue_done'); localStorage.removeItem('dvos_onboarded'); } catch {} say('سيظهر التلميح مرة أخرى عند فتح اللعبة.'); }),
    actionBtn('انسخ معلومات التشخيص للإبلاغ عن خلل', async () => { try { await navigator.clipboard.writeText(diag()); say('نُسخت المعلومات. لا تحوي بيانات شخصية، ولا يُرسل شيء تلقائيًا.'); } catch { say(diag()); } }),
  );
  const about = section('حول وخصوصية',
    el('p', 'set-note', 'اللعبة تعمل بلا حساب. الحفظ والإعدادات على جهازك. الحفظ السحابي (اختياري، متوقف افتراضيًا) يُرسل لقطة التقدم فقط: مجهول بلا بريد إن لم تربط حسابًا، ومربوط ببريدك إن ربطت. الشخصيات والأسماء خيالية أو «مستوحاة من» بمصادر مسجلة في وثائق المشروع.'),
    el('p', 'set-note', 'الخطوط والصور والصوت: مجانية أو مولّدة داخل اللعبة. القصة غير صريحة وفيها مخارج دائمًا.'),
  );
  const rst = actionBtn('أعد الإعدادات الافتراضية', () => { resetSettings(); dlg.remove(); back.remove(); document.removeEventListener('keydown', onKey); openSettings(getState); }, false);
  const board = (() => {
    if (!cloudAvailable()) return el('div');
    const sec = section('المتصدرون');
    renderLeaderboard({ host: sec, state: getState() });
    return sec;
  })();
  dlg.append(head,
    section('الصوت', slider('الموسيقى', 'music'), slider('المؤثرات', 'sfx'), slider('الأجواء', 'ambient')),
    section('العرض', seg('حجم النص', 'text', [['m', 'عادي'], ['l', 'كبير'], ['xl', 'أكبر']]), seg('الحركة', 'motion', [['auto', 'حسب الجهاز'], ['reduce', 'مخفّضة']]), seg('تباين عالٍ', 'contrast', [[false, 'إيقاف'], [true, 'تشغيل']]), gfxRow(getState, say)),
    section('اللمس', seg('الاهتزاز', 'haptics', [[true, 'تشغيل'], [false, 'إيقاف']])),
    account, board, ach, data, help, about, el('div', 'set-foot'), status);
  dlg.lastChild.previousSibling.append(rst);
  back.append(dlg); document.body.append(back); close.focus();
}
