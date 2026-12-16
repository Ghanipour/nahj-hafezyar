// سرویس‌ورکر بهینه‌شده حافظ‌یار تمام نهج‌البلاغه — نسخه ۱.۳.۰
// برای اعمال فوری هر نسخه جدید پس از ویرایش در GitHub، فقط این عدد را تغییر دهید:
const CACHE_VERSION = 'hafezyar-tnb-v1.3.0';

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
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function fetchWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(request, { cache: 'no-cache' })
      .then((res) => { clearTimeout(timer); resolve(res); })
      .catch((err) => { clearTimeout(timer); reject(err); });
  });
}

// استراتژی ترکیبی:
// ۱) برای HTML و JS اصلی: شبکه با تایم‌اوت سریع ۲.۵ ثانیه (دریافت فوری آپدیت هنگام آنلاین + باز شدن آنی از کش در آفلاین/اینترنت ضعیف)
// ۲) برای سایر فایل‌های ایستا: کش‌محور با تازه‌سازی در پس‌زمینه
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isNavigation = event.request.mode === 'navigate';
  const isCoreCode = isNavigation || url.pathname.endsWith('.html') || url.pathname.endsWith('.js');

  if (isCoreCode) {
    event.respondWith(
      fetchWithTimeout(event.request, 2500)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            const cacheKey = isNavigation ? './index.html' : event.request;
            caches.open(CACHE_VERSION).then((cache) => cache.put(cacheKey, clone));
          }
          return response;
        })
        .catch(() =>
          caches.match(event.request).then((cached) =>
            cached || (isNavigation ? caches.match('./index.html') : undefined)
          )
        )
    );
    return;
  }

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
