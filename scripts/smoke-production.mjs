import assert from 'node:assert/strict';

const base = new URL(process.argv[2] ?? 'https://jinro.toukanno.com/');
const expected = {
  'index.html': ['注目の役職', 'id="role-search"', 'id="directory"'],
  'characters.html': ['id="charSearch"', 'id="charCards"', 'char-cover', 'char-card-avatar'],
  'character.html': ['id="charName"'],
  'guide.html': ['data-shop-ad="guide"'],
  'js/common.js': ["host: 'jinro.toukanno.com'", 'href="https://hb.afl.rakuten.co.jp/ichiba/', 'rel="nofollow sponsored noopener"', '>PR<', '報酬'],
  'roles.html': ['id="roleSearch"', 'role="status"', 'js/exclusion-data.js', 'js/role-art.js', 'https://jinro.toukanno.com/share/roles.jpg'],
  'rope-calc.html': ['id="allies"', 'id="guarded-night"'],
  'composition.html': ['id="first-divination"', 'id="consecutive-guard"'],
  'notepad.html': ['id="memo-copy-text"', 'id="memo-save-status"'],
  'timer.html': ['performance.now()'],
  'ai-advisor.html': ['id="apiKeyClearBtn"'],
  'privacy.html': ['楽天アフィリエイト', 'Anthropic', 'Google アナリティクス 4', 'アクセス解析の設定'],
  'js/jinro-analytics.js': ['https://jinro.toukanno.com', 'G-9TFEVT07NE', 'ga-disable-', 'analytics_storage'],
  'css/jinro-analytics.css': ['#jg-analytics-choice'],
  'offline.html': ['インターネットに接続できません'],
  'sw.js': ['jinro-judgment-fansite-', 'cache.match(OFFLINE)'],
};

await Promise.all(Object.entries(expected).map(async ([path, markers]) => {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(15_000) });
  assert.ok(response.ok, `${path}: HTTP ${response.status}`);
  const body = await response.text();
  for (const marker of markers) {
    assert.ok(body.includes(marker), `${path}: expected ${marker}`);
  }
  if (path.endsWith('.html')) {
    assert.doesNotMatch(body, /G-XXXXXXXXXX|a_id=54223(?:16|23)|googletagmanager\.com\/gtag\/js/, path);
    // js/common.js fills these places. The two character pages still carry the former markup, which it replaces.
    if (path !== 'index.html' && path !== 'offline.html') {
      assert.match(body, /<(?:aside|section) [^>]*(?:data-shop-ad="(?:banner|guide)"|class="affiliate-banner")/, path);
    }
    const tags = body.match(/src="\/js\/jinro-analytics\.js"/g) ?? [];
    assert.equal(tags.length, path === 'offline.html' ? 0 : 1, path);
  }
  if (['index.html', 'roles.html', 'characters.html', 'character.html'].includes(path)) {
    const nav = body.match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? '';
    assert.match(nav, /href="characters\.html"[^>]*>[\s\S]*?キャラクター<\/a>/, path);
    assert.match(nav, /data-shop-ad="menu"|class="stand-link"/, path);
  }
  console.log(`OK ${path}`);
}));
