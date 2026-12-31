(() => {
  'use strict';
  if (location.origin !== 'https://jinro.toukanno.com' || document.contentType !== 'text/html') return;

  // Never use a user-supplied route, document.title, search string or hash in a page view.
  const pages = new Set([
    'index', 'character', 'characters', 'composition', 'copipe', 'exclusion', 'faq',
    'glossary', 'guide', 'queen-wise', 'roles', 'rope-calc', 'strategy', 'templates',
    'timer', 'v3roles', 'privacy', 'contact', 'quiz', 'notepad', 'synergy', 'memo',
    'role-compatibility', 'settings', 'gallery', 'survivor-count', 'room-id',
    'pc-app', 'ai-advisor', 'profile-card'
  ]);
  const page = location.pathname === '/' ? 'index' : /^\/([a-z0-9-]+)(?:\.html)?$/.exec(location.pathname)?.[1];
  if (!pages.has(page) || document.getElementById('jg-analytics-choice')) return;

  const id = 'G-9TFEVT07NE';
  const key = 'jinro-analytics';
  let loaded = false;
  window['ga-disable-' + id] = true;

  function referrerOrigin() {
    try {
      const url = new URL(document.referrer);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin;
    } catch { /* no usable referrer */ }
    return '';
  }

  function gtag() { window.dataLayer.push(arguments); }

  function setPermission(allowed) {
    window['ga-disable-' + id] = !allowed;
    if (loaded) {
      gtag('consent', 'update', { analytics_storage: allowed ? 'granted' : 'denied' });
      return;
    }
    if (!allowed) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', id, {
      cookie_domain: 'none',
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + '/' + page + '.html',
      page_title: '人狼ジャッジメント攻略 | ' + page,
      page_referrer: referrerOrigin()
    });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }

  // Cookieless page counts by Vercel. A visitor who declined analytics is not counted.
  // The meta keeps ? and # out of the Referer header the browser adds to the request.
  let counting = false;
  let declined = false;
  function countVisit() {
    if (counting || declined) return;
    counting = true;
    const referrer = document.createElement('meta');
    referrer.name = 'referrer';
    referrer.content = 'strict-origin';
    document.head.append(referrer);
    window.va = function () { (window.vaq = window.vaq || []).push(arguments); };
    window.va('beforeSend', event => declined ? null : { ...event, url: location.origin + '/' + page + '.html' });
    const script = document.createElement('script');
    script.defer = true;
    script.src = '/_vercel/insights/script.js';
    document.head.append(script);
  }

  const settings = document.createElement('button');
  settings.type = 'button';
  settings.id = 'jg-analytics-settings';
  settings.textContent = 'アクセス解析の設定';
  settings.setAttribute('aria-controls', 'jg-analytics-choice');
  const footer = document.querySelector('footer');
  (footer || document.body).append(settings);

  const panel = document.createElement('aside');
  panel.id = 'jg-analytics-choice';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'jg-analytics-title');
  panel.innerHTML = `
    <strong id="jg-analytics-title">アクセス解析について</strong>
    <p>サイト改善のため、Google アナリティクスのCookieを使い、閲覧ページと参照元を調べてもよいですか？</p>
    <a href="/privacy.html">プライバシーポリシー</a>
    <div>
      <button type="button" id="jg-analytics-decline">許可しない</button>
      <button type="button" id="jg-analytics-accept">許可する</button>
    </div>
    <p hidden role="alert">設定を保存できませんでした。このページの解析は停止しました。以前の許可が残っている場合はブラウザからサイトデータを削除してください。</p>
    <button type="button" id="jg-analytics-close" aria-label="アクセス解析の設定を閉じる">×</button>`;
  document.body.append(panel);
  const decline = panel.querySelector('#jg-analytics-decline');
  const close = panel.querySelector('#jg-analytics-close');
  const warning = panel.querySelector('[role="alert"]');

  function display(visible) {
    panel.hidden = !visible;
    settings.setAttribute('aria-expanded', String(visible));
    warning.hidden = true;
    if (!visible && panel.contains(document.activeElement)) settings.focus({ preventScroll: true });
  }

  function restore() {
    let saved;
    // Blocked storage cannot remember a refusal, so such a visitor is never counted.
    try { saved = localStorage.getItem(key); } catch { counting = true; }
    const allowed = saved === 'granted';
    declined = saved === 'denied';
    setPermission(allowed);
    countVisit();
    display(!allowed && saved !== 'denied');
  }

  function choose(value) {
    declined = value === 'denied';
    setPermission(value === 'granted');
    try {
      localStorage.setItem(key, value);
    } catch {
      // With blocked storage, permission applies only to the current document.
      if (value === 'denied') {
        try { localStorage.removeItem(key); }
        catch {
          warning.hidden = false;
          close.focus();
          return;
        }
      }
    }
    display(false);
  }

  settings.addEventListener('click', () => { display(true); decline.focus(); });
  close.addEventListener('click', () => display(false));
  decline.addEventListener('click', () => choose('denied'));
  panel.querySelector('#jg-analytics-accept').addEventListener('click', () => choose('granted'));
  // Keep page shortcuts from intercepting keyboard choices.
  for (const el of [panel, settings]) {
    el.addEventListener('keydown', event => {
      event.stopPropagation();
      if (event.key === 'Escape') display(false);
    });
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) restore();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  restore();
})();
