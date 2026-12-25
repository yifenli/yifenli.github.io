/* What a visitor can do in each picture, and what the page says back.
   Nobody has to play: after a few seconds each picture shows its result by itself.
   The words work without 3D too: tabs, decisions and their outcomes are plain HTML. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], { zh, track } = Liz, L = typeof Lights === 'undefined' ? null : Lights, flat = () => !L || document.documentElement.classList.contains('flat');
  const MONTHS = [[16.7, '5 月', 'May'], [25.7, '6 月', 'June'], [34.0, '7 月', 'July'], [37.7, '8 月', 'August'], [38.1, '9 月', 'September'], [38.9, '10 月', 'October'], [40.6, '11 到 12 月', 'Nov to Dec']];
  const put = (s, t) => { const e = $(s); if (e) e.textContent = t }, on = (s, ev, fn) => { const e = $(s); if (e) e.addEventListener(ev, fn) }, act = (...a) => { if (L) L.play(...a) }, moved = () => document.dispatchEvent(new Event('layout'));
  const label = (s, a, t) => { const e = $(`#labels [data-s="${s}"][data-a="${a}"]`); if (e) e.innerHTML = t };
  const bar = e => { if (e) e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%') };
  let timer = 0; const soon = (s, fn) => { clearTimeout(timer); timer = setTimeout(fn, s * 1000) }, stop = () => clearTimeout(timer);
  const did = new Set(), mark = k => { stop(); if (did.has(k)) return; did.add(k); track('play', { item: k }); $$(`[data-did="${k}"]`).forEach(e => e.classList.add('on')); if ($('[data-did].on')) { $('#rc0').hidden = true; $('#rc1').hidden = false } };

  /* ---------- two results in one section ---------- */
  const tab = k => { const b = $(`[data-tab="${CSS.escape(k)}"]`); if (!b) return null; const box = b.closest('section');
    box.querySelectorAll('[data-tab]').forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1 }); box.querySelectorAll('.panel').forEach(p => { p.hidden = p.id !== 'p-' + k }); box.querySelectorAll('[data-only]').forEach(e => { e.hidden = e.dataset.only !== k });
    if (box.dataset.scene !== k) { box.dataset.scene = k; stop(); moved() } return box };
  $$('[data-tab]').forEach(b => { b.addEventListener('click', () => { tab(b.dataset.tab); track('tab', { item: b.dataset.tab }) });
    b.addEventListener('keydown', e => { const all = [...b.parentNode.children], i = all.indexOf(b), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key]; if (to == null) return; e.preventDefault(); const n = all[(to + all.length) % all.length]; n.focus(); n.click() }) });
  // links such as #summary or #share open the right tab first
  // names of sections on the site before December 26, 2026, so older links still land in the right place
  const OLD = { explore: 'top', cases: 'roster', results: 'impact', how: 'services', prototypes: 'made', releases: 'career', fitband: 'talk', fit: 'talk', contact: 'talk' };
  const visit = hash => { const h = hash.slice(1), k = OLD[h] || h, box = k && (tab(k) || (k !== h && $('#' + k))); if (box) box.scrollIntoView(); return !!box };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && visit(a.getAttribute('href'))) e.preventDefault() });
  addEventListener('hashchange', () => visit(location.hash)); visit(location.hash);

  /* ---------- a decision and what it costs ---------- */
  const decide = (sec, k) => { sec.querySelectorAll('[data-choose]').forEach(b => b.setAttribute('aria-pressed', b.dataset.choose === String(k))); sec.querySelectorAll('[data-out]').forEach(p => { p.hidden = p.dataset.out !== String(k) }); sec.querySelectorAll('[data-late]').forEach(e => { e.hidden = (e.dataset.late === 'on') === (k === 'off') }); sec.querySelectorAll('.late').forEach(e => e.classList.toggle('on', k !== 'off')) };
  const area = k => { const s = $(`section[data-scene=${k}]`); return s && s.querySelector('[data-choose]') ? s : null }, OURS = { adoption: 2, services: 1 }; // what Liz chose
  const choose = (k, v) => { const s = area(k); if (!s) return; decide(s, v); if (L && k === 'adoption') share(6); act('choose', v) };
  $$('[data-choose]').forEach(b => b.addEventListener('click', () => { const k = b.closest('section').dataset.scene, v = +b.dataset.choose; mark(k); track('choose', { item: k, option: v }); choose(k, v) }));
  if (flat()) Object.entries(OURS).forEach(([k, v]) => { const s = area(k); if (s) decide(s, v) });

  const walk = $('#walk'), month = $('#month'), last = (new Date().getFullYear() - 2018) * 12 + new Date().getMonth() - 2; if (walk) { walk.max = last; walk.value = last }
  [walk, month].forEach(bar);
  if (!L) return;

  /* ---------- the week, the two summaries, the works ---------- */
  let demo = false, week = null; // demo: the page itself has changed the week
  $$('[data-scene=roster] [data-fix]').forEach(b => b.addEventListener('click', () => { if (demo) { demo = false; L.play('reset') } L.play('fix', b.dataset.fix); mark('roster') }));
  $$('[data-pick]').forEach(b => b.addEventListener('click', () => { L.play('tap', +b.dataset.pick); mark('summary') }));
  $$('[data-work]').forEach(b => b.addEventListener('click', () => { L.play('tap', +b.dataset.work); mark('works') }));
  const open = k => { $$('.deep').forEach((e, i) => e.classList.toggle('on', i === k)); $$('[data-work]').forEach((b, i) => b.setAttribute('aria-expanded', i === k)); moved() };

  /* ---------- month by month ---------- */
  const old = v => label('adoption', 'rest', (zh() ? '還在用舊版' : 'Still on the old one') + `<br>${(100 - v).toFixed(1)}%`);
  const setMonth = (i, quiet) => { const [v, z, e] = MONTHS[i]; put('#n-new', v.toFixed(1)); put('#month-v', zh() ? z : e); month.value = i; bar(month); if (!quiet) { L.play('month', i); L.on('month', { i }) } };
  if (month) { month.addEventListener('input', () => { mark('month'); setMonth(+month.value) }); document.addEventListener('langchange', () => setMonth(+month.value, true)); setMonth(6, true) }

  /* ---------- the climb ---------- */
  const when = m => { const y = 2018 + Math.floor((m + 2) / 12), k = (m + 2) % 12; return zh() ? `${y} 年 ${k + 1} 月` : new Date(y, k, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) }; let holding = false;
  if (walk) { walk.addEventListener('input', () => { holding = true; mark('walk'); bar(walk); L.play('walk', +walk.value) }); walk.addEventListener('change', () => { holding = false }) }

  /* ---------- what the pictures report ---------- */
  const KEY = { career: 'walk', works2: 'works', bridge: 'next' }, swap = (box, k) => { const e = $(box); if (e) ['off', 'ok', 'on'].forEach(v => e.querySelectorAll(`[data-${v}]`).forEach(x => { x.hidden = v !== k })) };
  let mon = 6, up = false; const share = i => { mon = i; const v = MONTHS[i][0]; label('adoption', 'new', (zh() ? '只用新版' : 'Only new') + `<br>${v.toFixed(1)}%`); old(v) };
  const trust = v => { up = v; label('bridge', 'us', up ? (zh() ? '大家走上來用' : 'People step up') : zh() ? '大家還不放心' : 'Not trusted yet') };
  let found = false; const start = {
    revenue() { soon(.7, () => L.play('count')) },
    roster() { demo = false; $('.score:has(#rate3)').classList.add('wait'); put('#rate3', '0'); $('#rate3').insertAdjacentHTML('beforeend', '<small>%</small>'); put('#rate-n', ''); $$('[data-scene=roster] [data-fix]').forEach(b => b.setAttribute('aria-pressed', false)); soon(6, () => { demo = true; L.play('fix', 'rule') }) },
    summary() { $$('[data-pick]').forEach(b => b.setAttribute('aria-pressed', false)); soon(4.5, () => L.play('light')) },
    share() { soon(2.4, () => L.play('open')) },
    adoption() { share(6); const s = area('adoption'); if (s) { decide(s, 'off'); soon(10, () => choose('adoption', OURS.adoption)) } if (month) { let i = 0; setMonth(6, true); const next = () => { setMonth(i); if (i++ < 6) soon(.5, next) }; soon(1.1, next) } },
    services() { const s = area('services'); if (s) { decide(s, 'off'); soon(10, () => choose('services', OURS.services)) } else { found = false; swap('#o-tap', 'off'); soon(8, () => L.play('all')) } },
    works() { soon(3.2, () => L.play('tap', 0)) }, works2() { start.works() },
    bridge() { trust(false); soon(4, () => L.play('build')) },
    team() { if (Liz.asked === 'yes') soon(.8, () => L.play('join')) }
  };
  L.on = (ev, d) => {
    if (ev === 'scene') { stop(); if (start[d.name]) start[d.name]() }
    else if (ev === 'touch') { if (L.scene === 'roster' && demo) { demo = false; L.on('roster', week) } mark(KEY[L.scene] || L.scene) }
    else if (ev === 'order') { const t = $('[data-for-scene=order]'); if (d.left) t.innerHTML = `<span lang="zh-Hant">還有 ${d.left} 塊</span><span lang="en">${d.left} pieces to go</span>`; else { t.hidden = true; $('#o-order').hidden = false } }
    else if (ev === 'people') { $('[data-for-scene=order]').hidden = true; $('#o-order').hidden = false }
    else if (ev === 'times') label('revenue', 'g', zh() ? `${['1', '2', '3', '3.6'][d.step]} 倍` : `${['1', '2', '3', '3.6'][d.step]}×`);
    else if (ev === 'roster') { week = d; $('#rate3').innerHTML = `${d.rate}<small>%</small>`; put('#rate-n', zh() ? `${demo ? '範例調整：' : ''}35 格改了 ${d.n} 格` : `${demo ? 'Example: ' : ''}${d.n} of 35 shifts edited`); $('.score:has(#rate3)').classList.toggle('wait', !d.n); $$('[data-scene=roster] [data-fix]').forEach(b => b.setAttribute('aria-pressed', d.used.includes(b.dataset.fix))) }
    else if (ev === 'summary') $$('[data-pick]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pick === d.pick));
    else if (ev === 'homes') { const e = $('#n-summary'); if (e) e.innerHTML = `${d.n}<small>%</small>` }
    else if (ev === 'work') open(d.k);
    else if (ev === 'share') put('#n-share', d.n);
    else if (ev === 'month') share(d.i);
    else if (ev === 'built') trust(true);
    else if (ev === 'services') { const s = area('services'); if (s) { if (d.wrong) decide(s, OURS.services) } else { if (d.wrong) found = true; if (found) swap('#o-tap', 'on'); else { swap('#o-tap', 'ok'); put('#o-tap [data-ok]', zh() ? `驗了 ${d.n} 支，都沒問題。再找找看。` : `${d.n} checked, all fine so far. Keep looking.`) } } }
    else if (ev === 'stage') { $$('.jobs [data-g]').forEach(e => e.classList.toggle('now', +e.dataset.g === d.g)); put('#walk-v', when(d.m)); label('career', 'me', when(d.m)); if (!holding && walk) { walk.value = d.m; bar(walk) } }
    else if (ev === 'join') document.dispatchEvent(new Event('join'));
  };
  document.addEventListener('langchange', () => { L.letters(); share(mon); trust(up); if (week && L.scene === 'roster') L.on('roster', week) }); document.fonts.ready.then(() => L.letters());
  if (L.scene) L.on('scene', { name: L.scene }); // the first picture was up before this file
})();
