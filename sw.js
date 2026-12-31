// Lets the app open with no internet. Online it always fetches the newest files.
const CACHE = 'set-sail-v46';
const FILES = [
  './', 'index.html', 'styles.css', 'content.js', 'voyages.js', 'store.js', 'film.js', 'map.js', 'covers.js', 'icons.js', 'appicons.js', 'homescreen.js', 'cozy.js', 'bookshelf.js', 'kitchen.js', 'app.js', 'manifest.webmanifest',
  'icon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  ...['beach', 'magic', 'piano', 'reading', 'walk', 'sewing', 'curious', 'summit', 'wallet'].map(n => `art/${n}.svg`),
  ...[400, 500, 600, 700].map(w => `fonts/poppins-${w}.woff2`), 'fonts/grenze-600.woff2',
  ...['hummus', 'hummus-tall', 'shrimp', 'newyear'].map(n => `art/food/${n}.jpg`),
  ...['chickpeas', 'tahini', 'lemon', 'garlic', 'oil', 'cumin', 'paprika', 'carrot', 'salt', 'pastry', 'tuna', 'corn', 'peas', 'flour', 'milk', 'butter', 'cheese', 'onion', 'egg'].map(n => `art/food/ing/${n}.jpg`),
  ...['pastry', 'tuna', 'corn', 'peas', 'flour', 'milk', 'butter', 'cheese'].map(n => `art/food/lidl/${n}.jpg`),
  'fonts/urbanist.woff2', 'fonts/caslon-700.woff2', 'fonts/caslon-italic.woff2',
  ...['activities', 'objects', 'people', 'nature', 'food', 'travel', 'faces', 'symbols', 'flags'].map(n => `icons/${n}.json`)
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    // Ask the server whether each file changed, so an update never arrives half old and half new.
    fetch(request.url, { cache: 'no-cache' })
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true })
        .then(hit => hit || caches.match('index.html')))
  );
});
