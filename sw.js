/* Built to Last — Network-First Offline Service Worker
 * Pulls fresh updates automatically whenever online, and serves cached app shell offline.
 */
const CACHE_NAME = "btl-pwa-v26.3";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=26.3",
  "./offline_seed.js?v=26.3",
  "./offline_api.js?v=26.3",
  "./couple_sync.js?v=26.3",
  "./app.js?v=26.3",
  "./manifest.json",
  "./btl-icon.png",
  "./btl-his.png",
  "./btl-hers.png",
  "./btl-buck-sprite.png",
  "./btl-doe-sprite.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.pathname.startsWith("/api/") || url.pathname.endsWith("/sw.js")) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
  );
});
