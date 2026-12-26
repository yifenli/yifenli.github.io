/* Shared by every page: language switch, CV links, anonymous counts. Plain script, no build step. */
const Liz = (() => {
  const root = document.documentElement, q = new URLSearchParams(location.search);
  const zh = () => root.lang !== 'en';
  const CV = { zh: 'https://drive.google.com/file/d/13ldV_Lazx03GAYdOynzbb43JWBOr_ZSe/view', en: 'https://drive.google.com/file/d/1OB0tVI7MGazNwAvvQdtBdTwBamgqahSK/view' };
  // words that come from a link are shown as plain text only, and kept short
  const clean = (s, n) => (s || '').replace(/[^\p{L}\p{N} .,&+\-/()'’]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const to = clean(q.get('to'), 40), role = clean(q.get('role'), 60), from = clean(q.get('from'), 20);

  const page = (location.pathname.match(/case-[a-z-]+/) || ['home'])[0];
  // a personal link stays personal on the next page
  if (to || role || from) document.querySelectorAll('a[href^="case-"],a[href^="./"]').forEach(a => { const u = new URL(a.href); [['to', to], ['role', role], ['from', from]].forEach(([k, v]) => v && u.searchParams.set(k, v)); a.href = u.href });

  /* Anonymous counts with PostHog, only on the live site: no cookies or storage, no profiles, no autocapture, no recording. */
  const PH = { key: 'phc_nJRM6oYFSdYS3QKZ8E8L4FUES8h32C8EyduBynF5b5eK', host: 'https://us.i.posthog.com' };
  const queue = []; let ready = false;
  const track = (name, props = {}) => {
    const p = { ...props, page, lang: zh() ? 'zh' : 'en', to: to || undefined, from: from || undefined };
    if (!ready) return queue.push([name, p]);
    try { window.posthog.capture(name, p) } catch (e) {}
  };
  const live = /(^|\.)github\.io$|^yifenli\.vercel\.app$|\.hauze\.site$/.test(location.hostname); // every address this site is served from
  // some browsers block the counter. Words a visitor wrote must not get lost without telling them
  const blocked = () => live ? fetch(PH.host + '/i/v0/e/', { mode: 'no-cors', cache: 'no-store' }).then(() => false, () => true) : Promise.resolve(false);
  if (live) {
    const s = document.createElement('script'); s.src = '/posthog/array.js'; s.async = true;
    s.onload = () => { try {
      window.posthog.init(PH.key, { api_host: PH.host, persistence: 'memory', person_profiles: 'never', autocapture: false, capture_pageview: true, capture_pageleave: true,
        disable_session_recording: true, disable_surveys: true, disable_external_dependency_loading: true, mask_personal_data_properties: true });
      if (to || from) window.posthog.register({ ...(to && { to }), ...(from && { from }) }); // so page views carry the company too
      ready = true; queue.forEach(([n, p]) => window.posthog.capture(n, p)) } catch (e) {} };
    document.head.append(s);
  }

  // months at work since March 2018, so the page is still right next month
  { const d = new Date(); document.querySelectorAll('[data-months]').forEach(e => e.textContent = (d.getFullYear() - 2018) * 12 + d.getMonth() - 1) }
  const paint = () => {
    document.querySelectorAll('[data-cv]').forEach(a => a.href = zh() ? CV.zh : CV.en);
    document.dispatchEvent(new Event('langchange'));
  };
  document.getElementById('lang').addEventListener('click', () => {
    root.lang = zh() ? 'en' : 'zh-Hant';
    try { localStorage.setItem('lang', zh() ? 'zh' : 'en') } catch (e) {}
    paint(); track('language');
  });
  document.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return;
    if ('cv' in a.dataset) track('open_cv'); else if (/linkedin/.test(a.href)) track('open_linkedin'); else if (/case-[a-z-]+\.html/.test(a.pathname)) track('open_case', { item: a.pathname.match(/case-[a-z-]+/)[0] }); else if ('see' in a.dataset) track('see_work') });
  // a case counts as read once its last buttons have been on the screen
  { const end = document.querySelector('.next'); if (end) { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); track('read_case', { item: page }) } }); o.observe(end) } }
  paint();
  return { zh, to, role, track, blocked, live };
})();
