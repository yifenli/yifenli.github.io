/* Shared by every page: language switch, CV links, anonymous counts. Plain script, no build step. */
const Liz = (() => {
  const root = document.documentElement, q = new URLSearchParams(location.search);
  const zh = () => root.lang !== 'en';
  const CV = { zh: 'https://drive.google.com/file/d/1FX8TLYNELh8wNWI9JXRen8o-CEr-hm8I/view', en: 'https://drive.google.com/file/d/1hTim-fJz87k3RIYgaA3pG1MtvEm24wcC/view' };
  // words that come from a link are shown as plain text only, and kept short
  const clean = (s, n) => (s || '').replace(/[^\p{L}\p{N} .,&+\-/()'’]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const to = clean(q.get('to'), 40), role = clean(q.get('role'), 60), from = clean(q.get('from'), 20);

  /* Anonymous counts with PostHog, only on the live site: no cookies or storage, no profiles, no autocapture, no recording. */
  const PH = { key: 'phc_nJRM6oYFSdYS3QKZ8E8L4FUES8h32C8EyduBynF5b5eK', host: 'https://us.i.posthog.com' };
  const queue = []; let ready = false;
  const track = (name, props = {}) => {
    const p = { ...props, lang: zh() ? 'zh' : 'en', to: to || undefined, from: from || undefined };
    if (!ready) return queue.push([name, p]);
    try { window.posthog.capture(name, p) } catch (e) {}
  };
  const live = /(^|\.)github\.io$/.test(location.hostname);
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
    if ('cv' in a.dataset) track('open_cv'); else if (/linkedin/.test(a.href)) track('open_linkedin'); else if (/case-/.test(a.href)) track('open_case', { item: a.getAttribute('href') }) });
  paint();
  return { zh, to, role, track, blocked };
})();
