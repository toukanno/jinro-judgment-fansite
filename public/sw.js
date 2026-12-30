const CACHE_PREFIX = 'jinro-judgment-fansite-';
const CACHE_NAME = CACHE_PREFIX + 'v23';
const OFFLINE = './offline.html';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.add(OFFLINE);
    const pages = [
      './index.html', './guide.html', './roles.html', './character.html', './characters.html',
      './js/common.js', './js/roles-data.js', './js/role-art.js', './js/theme.js', './js/exclusion-data.js',
      './css/responsive.css', './css/jinro-analytics.css', './js/jinro-analytics.js',
    ];
    await Promise.allSettled(pages.map(path => cache.add(path)));
    // The first visit can finish before this worker controls the page.
    // Read Vite's versioned asset names from the same cached HTML.
    const files = new Set();
    for (const path of pages.filter(path => path.endsWith('.html'))) {
      const page = await cache.match(path);
      if (!page) continue;
      const html = await page.text();
      for (const [, file] of html.matchAll(/(?:href|src)="(\/(?:art|assets)\/[\w.-]+\.(?:woff2|webp|svg|js|css))"/g)) {
        files.add(file);
      }
    }
    await Promise.allSettled([...files].map(file => cache.add(file)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch {
      // A crossorigin preload can send a different Origin header than cache.add().
      // Only the public, same-origin art and build artifacts are invariant.
      const path = new URL(request.url).pathname;
      const staticAsset = /^\/(?:art(?:\/roles)?|assets)\/[\w.-]+\.(?:woff2|webp|svg|js|css)$/.test(path);
      const saved = await cache.match(request, { ignoreVary: staticAsset });
      if (saved) return saved;
      if (request.mode === 'navigate') {
        // Each role is rendered client-side from the same static document.
        if (path === '/' || path === '/character.html') {
          const shell = await cache.match(path === '/' ? './index.html' : './character.html');
          if (shell) return shell;
        }
        return (await cache.match(OFFLINE)) || Response.error();
      }
      return Response.error();
    }
  })());
});
