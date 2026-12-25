/* What a visitor can do in each picture, and what the page says back.
   Nobody has to play: after a few seconds each picture shows its result by itself. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], { zh, track } = Liz, L = typeof Lights === 'undefined' ? null : Lights;
  const MONTHS = [[16.7, '5 月', 'May'], [25.7, '6 月', 'June'], [34.0, '7 月', 'July'], [37.7, '8 月', 'August'], [38.1, '9 月', 'September'], [38.9, '10 月', 'October'], [40.6, '11 到 12 月', 'Nov to Dec']];
  const put = (s, t) => { const e = $(s); if (e) e.textContent = t }, on = (s, ev, fn) => { const e = $(s); if (e) e.addEventListener(ev, fn) };
  const label = (s, a, t) => { const e = $(`#labels [data-s="${s}"][data-a="${a}"]`); if (e) e.textContent = t };
  const swap = (box, k) => { const e = $(box); if (e) ['off', 'ok', 'on'].forEach(v => e.querySelectorAll(`[data-${v}]`).forEach(x => { x.hidden = v !== k })) };
  const bar = e => { if (e) e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%') };
  const walk = $('#walk'), guess = $('#guess'), month = $('#month'), last = (new Date().getFullYear() - 2018) * 12 + new Date().getMonth() - 2; if (walk) { walk.max = last; walk.value = last }
  [walk, guess, month].forEach(bar);
  if (!L) return;

  let timer = 0; const soon = (s, fn) => { clearTimeout(timer); timer = setTimeout(fn, s * 1000) }, stop = () => clearTimeout(timer);
  const did = new Set(), mark = k => { stop(); if (did.has(k)) return; did.add(k); track('play', { item: k }); $$(`[data-did="${k}"]`).forEach(e => e.classList.add('on')); if ($('[data-did].on')) { $('#rc0').hidden = true; $('#rc1').hidden = false } };

  /* ---------- revenue: guess first, then see ---------- */
  const money = v => zh() ? `${v} 萬` : `NT$${(v / 100).toFixed(2)}M`; let guessed = 0, shown = false;
  const reveal = user => { stop(); shown = true; if (user) { guessed = +guess.value; mark('guess') } L.play('guess', guessed || 94); L.play('reveal'); label('revenue', 'g', guessed ? (zh() ? `你猜 ${money(guessed)}` : `Your guess, ${money(guessed)}`) : ''); put('#yours', guessed ? (zh() ? `你猜 ${money(guessed)}。` : `You guessed ${money(guessed)}.`) : ''); $('#ans-revenue').classList.remove('wait') };
  if (guess) { $('#ans-revenue').classList.add('wait'); const say = () => { put('#guess-v', money(+guess.value)); bar(guess) }; say(); document.addEventListener('langchange', say);
    guess.addEventListener('input', () => { stop(); say(); shown = false; $('#ans-revenue').classList.add('wait'); label('revenue', 'g', zh() ? `你猜 ${money(+guess.value)}` : `Your guess, ${money(+guess.value)}`); L.play('guess', +guess.value) });
    guess.addEventListener('change', () => soon(.7, () => reveal(true))) }

  /* ---------- the week, the two summaries, the ten services ---------- */
  $$('[data-scene=roster] [data-fix]').forEach(b => b.addEventListener('click', () => { L.play('fix', b.dataset.fix); mark('roster') }));
  $$('[data-pick]').forEach(b => b.addEventListener('click', () => { L.play('tap', +b.dataset.pick); mark('summary') }));
  on('#open1', 'click', () => { L.play('open'); mark('share') });
  $$('[data-work]').forEach(b => b.addEventListener('click', () => { L.play('tap', +b.dataset.work); mark('works') }));
  const open = k => { $$('.deep').forEach((e, i) => e.classList.toggle('on', i === k)); $$('[data-work]').forEach((b, i) => b.setAttribute('aria-expanded', i === k)); document.dispatchEvent(new Event('layout')) };
  on('#all10', 'click', () => { L.play('all'); mark('services') });

  /* ---------- the old version ---------- */
  let down = false; const setMonth = (i, quiet) => { const [v, z, e] = MONTHS[i]; put('#n-new', v.toFixed(1)); put('#month-v', zh() ? z : e); ['#lost', '#lost2'].forEach(s => put(s, (100 - v).toFixed(1) + '%')); month.value = i; bar(month); if (down) { down = false; swap('#retire', 'off'); swap('#o-adoption', 'off') } if (!quiet) L.play('month', i) };
  if (month) { month.addEventListener('input', () => { mark('month'); setMonth(+month.value) }); document.addEventListener('langchange', () => setMonth(+month.value, true)); setMonth(6, true);
    on('#retire', 'click', () => { mark('adoption'); down = !down; L.play(down ? 'retire' : 'raise'); swap('#retire', down ? 'on' : 'off'); swap('#o-adoption', down ? 'on' : 'off') }) }

  /* ---------- the climb ---------- */
  const when = m => { const y = 2018 + Math.floor((m + 2) / 12), k = (m + 2) % 12; return zh() ? `${y} 年 ${k + 1} 月` : new Date(y, k, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) }; let holding = false;
  if (walk) { walk.addEventListener('input', () => { holding = true; mark('walk'); bar(walk); L.play('walk', +walk.value) }); walk.addEventListener('change', () => { holding = false }) }

  /* ---------- what the pictures report ---------- */
  const KEY = { order: 'order', roster: 'roster', summary: 'summary', share: 'share', services: 'services', career: 'walk', works: 'works', works2: 'works', team: 'team', adoption: 'look', revenue: 'look' };
  let found = false; const start = {
    revenue() { if (shown) reveal(false); else soon(2.6, () => reveal(false)) },
    roster() { $('.score:has(#rate3)').classList.add('wait'); put('#rate3', '0'); $('#rate3').insertAdjacentHTML('beforeend', '<small>%</small>'); $$('[data-scene=roster] [data-fix]').forEach(b => b.setAttribute('aria-pressed', false)); soon(6.5, () => L.play('fix', 'rule')) },
    summary() { $$('[data-pick]').forEach(b => b.setAttribute('aria-pressed', false)); soon(4.5, () => L.play('light')) },
    share() { soon(4, () => L.play('open')) },
    adoption() { down = false; swap('#retire', 'off'); swap('#o-adoption', 'off'); let i = 0; setMonth(6, true); const next = () => { setMonth(i); if (i++ < 6) soon(.5, next) }; soon(1.1, next) },
    services() { found = false; swap('#o-services', 'off'); soon(8, () => L.play('all')) },
    works() { soon(3.2, () => L.play('tap', 0)) }, works2() { start.works() },
    team() { if (Liz.asked === 'yes') soon(.8, () => L.play('join')) }
  };
  L.on = (ev, d) => {
    if (ev === 'scene') { stop(); if (start[d.name]) start[d.name]() }
    else if (ev === 'touch') mark(KEY[L.scene] || L.scene);
    else if (ev === 'order') { const t = $('[data-for-scene=order]'); if (d.left) t.innerHTML = `<span lang="zh-Hant">還有 ${d.left} 塊</span><span lang="en">${d.left} pieces to go</span>`; else { t.hidden = true; $('#o-order').hidden = false } }
    else if (ev === 'people') { $('[data-for-scene=order]').hidden = true; $('#o-order').hidden = false }
    else if (ev === 'roster') { $('#rate3').innerHTML = `${d.rate}<small>%</small>`; $('.score:has(#rate3)').classList.toggle('wait', !d.n); $$('[data-scene=roster] [data-fix]').forEach(b => b.setAttribute('aria-pressed', d.used.includes(b.dataset.fix))) }
    else if (ev === 'summary') $$('[data-pick]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pick === d.pick));
    else if (ev === 'homes') { const e = $('#n-summary'); if (e) e.innerHTML = `${d.n}<small>%</small>` }
    else if (ev === 'work') open(d.k);
    else if (ev === 'share') put('#n-share', d.n);
    else if (ev === 'services') { if (d.wrong) found = true; if (found) swap('#o-services', 'on'); else { swap('#o-services', 'ok'); put('#o-services [data-ok]', zh() ? `驗了 ${d.n} 支，都沒問題。再找找看。` : `${d.n} checked, all fine so far. Keep looking.`) } }
    else if (ev === 'stage') { $$('.jobs [data-g]').forEach(e => e.classList.toggle('now', +e.dataset.g === d.g)); put('#walk-v', when(d.m)); label('career', 'me', when(d.m)); if (!holding && walk) { walk.value = d.m; bar(walk) } }
    else if (ev === 'join') document.dispatchEvent(new Event('join'));
  };
  document.addEventListener('langchange', () => L.letters()); document.fonts.ready.then(() => L.letters());
  if (L.scene) L.on('scene', { name: L.scene }); // the first picture was up before this file
})();
