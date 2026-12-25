/* The contact box: writes the visitor's email or introduction for them.
   Personal links: ?to=Appier&role=Senior%20PM greets the company and fills in the box. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const { zh, to, role, track } = Liz, L = typeof Lights === 'undefined' ? null : Lights;
  const SITE = /github\.io$/.test(location.hostname) ? location.origin + location.pathname.replace(/[^/]*$/, '') : 'https://yifenli.github.io/', MAIL = 'yifenliz.li@gmail.com';

  /* ---------- what the visitor sends ---------- */
  const co = $('#co'), ro = $('#ro'); if (to) co.value = to; if (role) ro.value = role;
  let talk = false; // true: they want to talk first, with no interview yet
  const mail = () => { const c = co.value.trim(), r = ro.value.trim();
    if (talk) return zh() ? { s: ['想跟你聊聊', c].filter(Boolean).join('：'), b: `Liz 你好，\n\n我看完你的網站了，想先跟你聊聊。\n\n公司：${c}\n想聊的事：${r}\n方便的時間：\n\n` }
      : { s: ['Let’s talk', c].filter(Boolean).join(': '), b: `Hi Liz,\n\nI went through your site and would like to talk with you first.\n\nCompany: ${c}\nTopic: ${r}\nTimes that work for me:\n\n` };
    return zh() ? { s: ['面試邀約', [c, r].filter(Boolean).join(' ')].filter(Boolean).join('：'), b: `Liz 你好，\n\n我看完你的網站了，想約你面試。\n\n公司：${c}\n職缺：${r}\n職缺說明連結：\n方便的時間：\n\n` }
      : { s: ['Interview invitation', [r, c].filter(Boolean).join(', ')].filter(Boolean).join(': '), b: `Hi Liz,\n\nI went through your site and would like to invite you to an interview.\n\nCompany: ${c}\nRole: ${r}\nJob description link:\nTimes that work for us:\n\n` } };
  const letter = () => { const m = mail(), f = pass(); $('#intro').textContent = f.text + '\n' + f.url; $('#mail').href = `mailto:${MAIL}?subject=${encodeURIComponent(m.s)}&body=${encodeURIComponent(m.b.replace(/\n/g, '\r\n'))}` };
  co.addEventListener('input', letter); ro.addEventListener('input', letter);
  const pass = () => ({ url: `${SITE}?from=fwd&lang=${zh() ? 'zh' : 'en'}#impact`, title: zh() ? '李奕芬 Liz Li，資深產品經理' : 'Liz Li, Senior Product Manager',
    text: zh() ? '推薦一位資深產品經理：李奕芬 Liz Li（AI 產品、B2B SaaS，台北）\n・12 個月把月經常性營收做到 3.6 倍\n・日照產品從 0 開始，24 個月市占約 20%\n・建立並帶領 10 人 PM 與設計團隊，創立 10 人客戶成功團隊\n・現在負責 AI 排班與出勤產品\n三分鐘看完：'
      : 'A senior product manager worth a look: Liz Li (AI products, B2B SaaS, Taipei)\n- Grew monthly recurring revenue 3.6× in 12 months\n- Took an elder day care product from zero to about 20% share in 24 months\n- Built a 10-person PM and design team and founded a 10-person customer success team\n- Now leads AI scheduling and time and attendance products\nHer site:' });
  const copied = $('#copied'), noted = $('#noted');
  const copy = async text => { let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true } catch (e) { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { ok = document.execCommand('copy') } catch (e2) {} t.remove() }
    copied.hidden = !ok };
  $('#mail').addEventListener('click', () => track('email', { action: 'open', kind: talk ? 'chat' : 'interview' }));
  $('#copymail').addEventListener('click', () => { const m = mail(); copy(`${MAIL}\n${m.s}\n\n${m.b}`); track('email', { action: 'copy', kind: talk ? 'chat' : 'interview' }) });
  $('#copyfwd').addEventListener('click', () => { const p = pass(); copy(p.text + '\n' + p.url); track('forward', { action: 'copy' }) });
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { const b = $('#sendfwd'); b.hidden = false;
    b.addEventListener('click', () => { const p = pass(); navigator.share(p).then(() => track('forward', { action: 'share' })).catch(e => { if (e.name !== 'AbortError') copy(p.text + '\n' + p.url) }) }) }

  /* ---------- the last piece ---------- */
  const near = s => $(s).scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); // what just opened must be on the screen
  const settled = () => document.dispatchEvent(new Event('layout')); // the words moved, so the lights make room again
  const choose = v => { talk = v === 'chat'; const box = v === 'yes' || talk ? 'mail' : v; $$('[data-for]').forEach(x => x.hidden = x.dataset.for !== box); ['yes', 'chat', 'fwd'].forEach(k => $('#' + k).setAttribute('aria-pressed', k === v)); $('#no').setAttribute('aria-expanded', v === 'no'); $('#ro-yes').hidden = talk; $('#ro-chat').hidden = !talk; letter(); copied.hidden = noted.hidden = unsent.hidden = true; settled(); Liz.asked = v; if (L) L.play(v === 'yes' ? 'join' : 'leave'); $('#put [data-off]').hidden = v === 'yes'; $('#put [data-on]').hidden = v !== 'yes'; track('screening_result', { result: v }); if (v === 'no') near('[data-for=no]') };
  ['yes', 'chat', 'fwd', 'no'].forEach(k => $('#' + k).addEventListener('click', () => choose(k)));
  document.addEventListener('join', () => { if (Liz.asked !== 'yes') choose('yes') }); // the figure was put in place by hand
  /* not a fit: one tap for the usual reasons, and room to write any other */
  const more = $('#more'), note = $('#note'), unsent = $('#unsent'), thank = () => { $('[data-for=no]').hidden = true; noted.hidden = false; settled() };
  $$('[data-why]').forEach(b => b.addEventListener('click', () => { const other = b.dataset.why === 'other'; if (!other || more.hidden) track('not_a_fit', { reason: b.dataset.why }); if (!other) return thank();
    more.hidden = false; b.setAttribute('aria-expanded', true); settled(); note.focus({ preventScroll: true }); near('#more') }));
  more.addEventListener('submit', e => { e.preventDefault(); const text = note.value.trim(); if (!text) return note.focus(); track('not_a_fit_note', { note: text }); thank();
    Liz.blocked().then(b => { if (!b) return; noted.hidden = true; unsent.hidden = false; $('#unsentmail').href = `mailto:${MAIL}?subject=${encodeURIComponent(zh() ? '這次不合適的原因' : 'Why it was not a fit')}&body=${encodeURIComponent(text)}`; settled() }) });
  note.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) more.requestSubmit() });

  const greet = () => { note.placeholder = zh() ? '例如：這次想找有電商經驗的人' : 'For example: we need someone from e-commerce'; const f = $('#forco'), a = $('#askco'), all = $('#askall'); f.hidden = a.hidden = !to; all.hidden = !!to;
    if (to) { f.textContent = zh() ? `給 ${to} 的招募團隊` : `For the hiring team at ${to}`; a.textContent = zh() ? `${to}，還差一個人？` : `Is ${to} one person short?` } letter(); settled() };
  document.addEventListener('langchange', greet); greet();
})();
