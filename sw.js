/**
 * JunAiKey Dashboard — Service Worker
 * 策略：
 *  - 導覽請求（HTML）：network-first，離線回快取
 *  - 靜態資源：stale-while-revalidate（先快、背景更新）
 *  - 絕不無聲回舊版：取取名稱帶版本，改版時由 tools/release.sh 同步 bump
 */

const CACHE_VERSION = 'b7cbd7bd';
const CACHE_NAME = `junaikey-${CACHE_VERSION}`;

// 相對路徑才能在 GitHub Pages 子目錄（/JunAiKey-Dashboard/）正確解析
const PRECACHE_URLS = [
  './',
  './index.html',
  './ai-chat.html',
  './css/styles.css',
  './css/tailwind.css',
  './canon.html',
  './js/app.js',
  './js/utils.js',
  './js/chat.js',
  './manifest.json',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch((err) => console.error('[SW] Precache error:', err))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 導覽請求：network-first，失敗回 index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((hit) => {
          const fallback = url.pathname.endsWith('/ai-chat.html') ? './ai-chat.html' : './index.html';
          return hit || caches.match(fallback);
        }))
    );
    return;
  }

  // 靜態資源：stale-while-revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});