/* The section on screen decides how the 720 lights stand, and the lights keep clear of its words. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], L = typeof Lights === 'undefined' ? null : Lights;
  const secs = $$('[data-scene]'), rail = $$('.rail a'), tags = $$('#labels span[data-a]');
  const phone = matchMedia('(max-width:820px)');
  // each picture gets the room its text leaves: to the right of the words, or above them on a phone
  const wide = el => { let m = 0; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), g = document.createRange(); while (w.nextNode()) if (w.currentNode.data.trim()) { g.selectNodeContents(w.currentNode); for (const r of g.getClientRects()) m = Math.max(m, r.right) }
    el.querySelectorAll('.btn,.hints button,input,.tests').forEach(b => m = Math.max(m, b.getBoundingClientRect().right)); return m };
  const FULL = { order: [1.03, .09, .93], career: [.915, .09, .93], roster: [.975, .10, .93], share: [.97, .09, .97], team: [1, .10, .96] }, SMALL = { career: [.03, .92], roster: [.045, .985], works2: [.05, .95] };
  // the shade stays with the picture; words that leave the reading area fade before they reach the lights
  const root = document.documentElement, shade = $('#shade'), words = shade ? $$('.col>*:not(.jobs,.panel), .panel>*, .jobs>li, .facts, .facts>div, .made>h2, .made>.try, .works>li') : []; let cut = 0;
  const show = () => { const sec = secs[cur], small = phone.matches, first = sec.firstElementChild; let k = sec.dataset.scene, a; if (k === 'works' && small) k = 'works2';
    if (small) { const H = $('#stage').clientHeight || innerHeight, [x0, x1] = SMALL[k] || [.02, .98]; cut = Math.max(150, first.offsetTop); a = { x0, x1, y0: 68 / H, y1: Math.max(.2, Math.min(.62, (cut - 8) / H)) } }
    else if (k === 'works') a = { x0: .05, x1: .95, y0: .22, y1: .64 };
    else { const [x1, y0, y1] = FULL[k] || [.96, .10, .93]; a = { x0: Math.max(k === 'order' ? .5 : .34, Math.min(.52, (wide(first) + 30) / innerWidth)), x1, y0, y1 }; const f = document.body.classList.contains('case') && $('.facts'); if (f) { a.y1 = Math.min(y1, (f.offsetTop - 14) / $('#stage').clientHeight); } }
    if (shade) { if (!small) { const low = sec.querySelector('.facts, .works'); cut = low ? low.offsetTop : 0 } root.style.setProperty('--cut', cut + 'px'); shade.dataset.now = k }
    a.y0 = Math.max(a.y0, 74 / ($('#stage').clientHeight || innerHeight)); L.frameIn(a); L.go(k) };
  const fade = () => { if (!L || !shade) return; const H = innerHeight, small = phone.matches, off = root.classList.contains('flat');
    words.map(e => { const r = e.getBoundingClientRect(), y = r.top; if (off || !r.height || y > H || y < -H) return [e, 1]; const block = e.matches('.facts'), cell = e.matches('.facts>div'), low = block || e.matches('.works>li');
      const z = small ? (block ? 0 : [cut - 120, cut - 8]) : cell || (low && H < 560) ? 0 : low ? [H * .48, H * .66] : [6, 96]; let o = z ? Math.max(0, Math.min(1, (y - z[0]) / (z[1] - z[0]))) : 1; if (!small && e.parentElement.classList.contains('made')) o = Math.min(o, Math.max(0, 1 - (e.parentElement.getBoundingClientRect().top - 40) / (H * .12))); return [e, Math.min(1, o)] })
      .forEach(([e, o]) => { e.style.opacity = o === 1 ? '' : o.toFixed(3); e.style.pointerEvents = o < .15 ? 'none' : '' }) };
  let cur = -1;
  const look = () => { const line = innerHeight * (phone.matches ? .42 : .5); let best = 0, off = 0;
    secs.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= line) { best = i; off = (line - r.top) / r.height - line / innerHeight } });
    if (L) L.tilt(Math.max(-.5, Math.min(.5, off)));
    if (best === cur) return fade(); cur = best; rail.forEach((a, i) => a.setAttribute('aria-current', String(i === best)));
    if (L) show(); fade() };
  if (L) {
    const lift = t => { const c = n => t.classList.contains(n); return c('nm') ? [-.7, -.5] : c('wk') ? [-.5, -.5] : c('side') ? [0, -.5] : c('left') ? [0, -1] : [-.5, -1] }; // a label stays on the screen and off the dots at the right edge
    L.onframe = (name, moving) => { const at = L.anchors; tags.forEach(t => { const on = t.dataset.s === name.replace('works2', 'works') && at[t.dataset.a]; t.classList.toggle('on', !!on && !moving);
      if (on) { const [x, y] = L.project(at[t.dataset.a]), [fx, fy] = lift(t), w = t.offsetWidth, h = t.offsetHeight, edge = phone.matches ? 8 : 58; if (y + fy * h < 60) t.classList.remove('on'); t.style.transform = `translate(${Math.max(8, Math.min(innerWidth - edge - w, x + fx * w)).toFixed(1)}px,${(y + fy * h).toFixed(1)}px)` } }) };
    phone.addEventListener('change', show); const again = () => { if (cur >= 0) { show(); fade() } }; addEventListener('resize', again); document.addEventListener('langchange', again); document.addEventListener('layout', again); document.fonts.ready.then(again);
  }
  addEventListener('scroll', look, { passive: true }); addEventListener('resize', look); look();
  // on a case page the picture scrolls away with the heading, and then it can rest
  if (L && document.body.classList.contains('case')) new IntersectionObserver(([e]) => L.pause(!e.isIntersecting)).observe($('#stage'));
})();
