// ===== Rakuten ad =====
// The only copy of the ad. Set enabled to false and it is gone from every page.
const SHOP_AD = {
  enabled: true,
  // Rakuten only allows its links on the site registered there, so the apps and other addresses show none.
  host: 'jinro.toukanno.com',
  // The tag as Rakuten issued it. Its rules let us edit the text of a text link, but not the address or attributes.
  link: text => '<a href="https://hb.afl.rakuten.co.jp/ichiba/5bbab444.c02267bb.5bbab445.3633ad5f/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fboardgame-album%2F014-3458%2F&link_type=text&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJ0ZXh0Iiwic2l6ZSI6IjI0MHgyNDAiLCJuYW0iOjEsIm5hbXAiOiJyaWdodCIsImNvbSI6MSwiY29tcCI6ImRvd24iLCJwcmljZSI6MCwiYm9yIjoxLCJjb2wiOjEsImJidG4iOjEsInByb2QiOjAsImFtcCI6ZmFsc2V9" target="_blank" rel="nofollow sponsored noopener" style="word-wrap:break-word;">' + text + '</a>',
};
SHOP_AD.html = {
  menu: '<span class="pr-badge">PR</span>' + SHOP_AD.link('人狼DX（カード）'),
  banner: '<div class="shop-offer">'
    + '<p><span class="shop-pr">PR</span><strong>集まって遊ぶなら、カードの人狼</strong></p>'
    + SHOP_AD.link('楽天市場で「人狼DX 新装版」を見る')
    + '<small>4〜20人用、役職は13種類。人狼ジャッジメントの公式商品ではありません。リンク経由で購入されると、当サイトに報酬が入る場合があります。</small>'
    + '</div>',
  guide: '<h2 id="shop-ad-title">PR｜集まって遊ぶなら、カードの人狼</h2>'
    + '<p>「人狼DX 新装版」は、4〜20人で遊べる幻冬舎のカードゲームです。予言者や妖狐など13種類の役職が入っています。人狼ジャッジメントの公式商品ではありません。</p>'
    + '<p>' + SHOP_AD.link('楽天市場で「人狼DX 新装版」を見る') + '</p>'
    + '<small>リンク経由で購入されると、当サイトに報酬が入る場合があります。価格・在庫は楽天市場でご確認ください。</small>',
};

// ===== Support link =====
// The only copy of the link to the author's Ko-fi. Set enabled to false and it is gone from every page.
const SUPPORT_LINK = {
  enabled: true,
  // These pages show the game's own pictures, which belong to its publisher, so they carry no such link.
  notOn: /^\/(?:characters?|gallery)(?:\.html)?$/,
  html: '<p class="support-link"><a href="https://ko-fi.com/rainbowmd" target="_blank" rel="noopener noreferrer">作者を応援する</a>'
    + '<small>同じ作者のRainbowMDのKo-fiページが、新しいタブで開きます。</small></p>',
};

document.addEventListener('DOMContentLoaded', () => {
  // characters.html and character.html still carry the former ad in their own HTML. Fill the same places.
  document.querySelectorAll('.stand-offer').forEach(el => { el.parentElement.dataset.shopAd = 'banner'; });
  document.querySelectorAll('.main-nav .stand-link').forEach(el => {
    el.parentElement.className = 'menu-ad';
    el.parentElement.dataset.shopAd = 'menu';
  });
  // Vercel's preview builds carry this tag (see vite.config.ts).
  const onSite = location.hostname === SHOP_AD.host || document.querySelector('meta[name="shop-ad-preview"]') !== null;
  const shown = SHOP_AD.enabled && onSite;
  document.querySelectorAll('[data-shop-ad]').forEach(slot => {
    slot.innerHTML = shown ? SHOP_AD.html[slot.dataset.shopAd] : '';
    slot.hidden = !shown;
  });
  // Not in the apps, whose stores have rules of their own on donations.
  if (SUPPORT_LINK.enabled && onSite && !SUPPORT_LINK.notOn.test(location.pathname)) {
    document.querySelector('footer')?.insertAdjacentHTML('beforeend', SUPPORT_LINK.html);
  }
});

// ===== Mobile Nav Toggle =====
document.addEventListener('DOMContentLoaded', () => {
  // Open the saved roles directly when arriving from the legacy data links in Settings.
  if (location.hash === '#favorites' && new URLSearchParams(location.search).get('legacy') === '1') {
    document.querySelector('#favorites[aria-pressed="false"]:not([hidden])')?.click();
  }
  // Clear keys saved by releases that used localStorage.
  try { localStorage.removeItem('jg-anthropic-api-key'); } catch { /* storage unavailable */ }

  // Skip to content link (accessibility)
  const mainContent = document.querySelector('main, .container, .timer-container, .memo-container');
  if (mainContent && !document.querySelector('.skip-link')) {
    if (!mainContent.id) mainContent.id = 'main-content';
    const skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#' + mainContent.id;
    skip.textContent = 'メインコンテンツへスキップ';
    document.body.prepend(skip);
  }

  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    nav.id ||= 'main-navigation';
    nav.setAttribute('aria-label', 'メインメニュー');
    const setMenuOpen = open => {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.setAttribute('aria-controls', nav.id);
    setMenuOpen(false);
    toggle.addEventListener('click', () => setMenuOpen(!nav.classList.contains('open')));
    nav.addEventListener('click', event => {
      if (event.target.closest('a')) setMenuOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        setMenuOpen(false);
        toggle.focus();
      }
    });
  }

  // Nav icons & colors
  const NAV_META = {
    'index.html':              { icon: '\u{1F3E0}', color: '#58a6ff' },
    'roles.html':              { icon: '\u{1F4CB}', color: '#58a6ff' },
    'characters.html':         { icon: '\u{1F3AD}', color: '#a78bfa' },
    'guide.html':              { icon: '\u{1F4D6}', color: '#58a6ff' },
    'strategy.html':           { icon: '\u{1F3AF}', color: '#58a6ff' },
    'composition.html':        { icon: '\u{1F9E9}', color: '#7ee787' },
    'glossary.html':           { icon: '\u{1F4DD}', color: '#7ee787' },
    'templates.html':          { icon: '\u{1F4C4}', color: '#f0883e' },
    'copipe.html':             { icon: '\u{1F4CE}', color: '#f0883e' },
    'v3roles.html':            { icon: '\u{26A1}',  color: '#f85149' },
    'queen-wise.html':         { icon: '\u{1F451}', color: '#fbbf24' },
    'faq.html':                { icon: '\u{2753}',  color: '#7ee787' },
    'timer.html':              { icon: '\u{23F1}',  color: '#f0883e' },
    'exclusion.html':          { icon: '\u{1F6AB}', color: '#f85149' },
    'rope-calc.html':          { icon: '\u{1F522}', color: '#f0883e' },
    'synergy.html':            { icon: '\u{1F91D}', color: '#7ee787' },
    'quiz.html':               { icon: '\u{1F9E0}', color: '#f0883e' },
    'notepad.html':            { icon: '\u{1F4DD}', color: '#f0883e' },
    'memo.html':               { icon: '\u{1F4D2}', color: '#f0883e' },
    'role-compatibility.html': { icon: '\u{1F4CA}', color: '#7ee787' },
    'gallery.html':            { icon: '\u{1F5BC}', color: '#a78bfa' },
    'ai-advisor.html':         { icon: '\u{1F916}', color: '#58a6ff' },
    'profile-card.html':       { icon: '\u{1F4C7}', color: '#f85149' },
    'settings.html':           { icon: '\u{2699}',  color: '#8b949e' },
  };

  // Mark active nav link & inject icons/colors
  const currentPage = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.main-nav a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === currentPage) {
      a.classList.add('active');
      a.setAttribute('aria-current', 'page');
    }
    const meta = NAV_META[href];
    if (meta) {
      a.style.borderLeftColor = meta.color;
      a.insertAdjacentHTML('afterbegin', '<span class="nav-icon">' + meta.icon + '</span>');
    }
  });

  // Accordion
  document.querySelectorAll('.accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const item = header.parentElement;
      const body = item.querySelector('.accordion-body');
      if (item.classList.contains('open')) {
        body.style.maxHeight = null;
        item.classList.remove('open');
      } else {
        body.style.maxHeight = body.scrollHeight + 'px';
        item.classList.add('open');
      }
    });
  });

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const group = btn.closest('.tabs-container');
      group.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      group.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      group.querySelector(`#${btn.dataset.tab}`).classList.add('active');
    });
  });

  // Back to Top button (auto-inject)
  if (!document.querySelector('.back-to-top')) {
    const btn = document.createElement('button');
    btn.className = 'back-to-top';
    btn.setAttribute('aria-label', 'ページトップへ戻る');
    btn.innerHTML = '&#x25B2;';
    document.body.appendChild(btn);
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    window.addEventListener('scroll', () => {
      btn.classList.toggle('show', window.scrollY > 300);
    }, { passive: true });
  }

  // Scroll progress bar (auto-inject)
  if (!document.querySelector('.scroll-progress')) {
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    document.body.prepend(bar);
    window.addEventListener('scroll', () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = docHeight > 0 ? (scrollTop / docHeight * 100) + '%' : '0%';
    }, { passive: true });
  }

  // Header scroll effect
  const header = document.querySelector('.site-header');
  if (header) {
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > 10);
    }, { passive: true });
  }

  // Breadcrumb JSON-LD auto-generation
  const breadcrumbEl = document.querySelector('.breadcrumb');
  if (breadcrumbEl && !document.querySelector('script[type="application/ld+json"][data-bc]')) {
    const links = breadcrumbEl.querySelectorAll('a');
    const items = [];
    const base = 'https://jinro.toukanno.com/';
    links.forEach((a, i) => {
      items.push({
        '@type': 'ListItem',
        position: i + 1,
        name: a.textContent.trim(),
        item: base + a.getAttribute('href')
      });
    });
    // Add current page as last item
    const pageTitle = breadcrumbEl.lastChild.textContent.trim();
    if (pageTitle) {
      items.push({
        '@type': 'ListItem',
        position: items.length + 1,
        name: pageTitle
      });
    }
    if (items.length > 0) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-bc', '');
      script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items
      });
      document.head.appendChild(script);
    }
  }

  // Auto Table of Contents for long pages (3+ h2 headings)
  const tocMain = document.querySelector('main');
  if (tocMain && !document.querySelector('.auto-toc')) {
    const headings = tocMain.querySelectorAll('h2.section-title, h2');
    if (headings.length >= 3) {
      const toc = document.createElement('details');
      toc.className = 'auto-toc';
      toc.innerHTML = '<summary>&#x1F4D1; 目次</summary>';
      const list = document.createElement('ol');
      headings.forEach((h, i) => {
        if (!h.id) h.id = 'toc-' + i;
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#' + h.id;
        a.textContent = h.textContent.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '').trim();
        li.appendChild(a);
        list.appendChild(li);
      });
      toc.appendChild(list);
      const firstH2 = headings[0];
      firstH2.parentNode.insertBefore(toc, firstH2);
    }
  }

  // Scroll reveal animation for cards and sections
  if (document.querySelector('.site-header') && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealTargets = document.querySelectorAll('.card:not(:focus-within), .accordion-item, .strat-card, .strat-section');
    revealTargets.forEach(el => el.classList.add('reveal'));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    revealTargets.forEach(el => observer.observe(el));
  }
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {
      // Keep the site functional even if offline registration fails.
    });
  });
}
