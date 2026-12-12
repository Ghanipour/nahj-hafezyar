// سرویس‌ورکر حافظ‌یار تمام نهج‌البلاغه
// برای اعمال فوری تغییرات پس از ویرایش فایل‌ها در GitHub، فقط عدد نسخه زیر را تغییر دهید:
const CACHE_VERSION = 'hafezyar-tnb-v1.0.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './catalog.js',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// استراتژی Stale-While-Revalidate: باز شدن آنی در حالت آفلاین/هواپیما + به‌روزرسانی آرام در پس‌زمینه هنگام آنلاین بودن
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
