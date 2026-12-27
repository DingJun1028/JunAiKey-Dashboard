const CACHE = "omnicitadel-v24";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./os.html",
  "./manifest.json",
  "./icon-512.png",
];
// Populated at build time by esggo-sync-worker/scripts/inject-sw-precache.mjs
const PRECACHE_ASSETS = [/*__PRECACHE_ASSETS__*/];
const ASSETS = Array.from(new Set([...CORE_ASSETS, ...PRECACHE_ASSETS]));

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Network-first for API, WebSocket, HTML navigations, JS, and CSS so deployments take effect immediately
  const isCodeOrDoc =
    req.mode === "navigate" ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/ws") ||
    /\.(?:html|js|css)$/.test(url.pathname) ||
    url.pathname.endsWith("/");

  if (isCodeOrDoc) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const clone = res.clone();
            caches.open(CACHE).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Cache-first for static icons/images/manifest
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(req, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});

// Background Sync API: flush pending HLC-CRDT IndexedDB queue when online
self.addEventListener("sync", (event) => {
  if (event.tag === "omnicitadel-hlc-sync") {
    event.waitUntil(
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
        for (const client of clients) {
          client.postMessage({ type: "OMNI_BG_SYNC_FLUSH", ts: Date.now() });
        }
      })
    );
  }
});