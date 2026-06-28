// Minimal service worker — enables PWA install + basic offline resilience.
// Network-first for navigations (always prefer fresh content), with a cached
// fallback when offline. Static assets use a lightweight runtime cache.
const CACHE = "pa-cache-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API istekleri her zaman ağdan (önbelleğe alınmaz)
  if (url.pathname.startsWith("/api/")) return;

  // Sayfa gezinmeleri: network-first, çevrimdışıysa önbellekten
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          const cache = await caches.open(CACHE);
          cache.put(request, fresh.clone());
          return fresh;
        } catch {
          const cached = await caches.match(request);
          return cached || (await caches.match("/"));
        }
      })()
    );
    return;
  }

  // Statik varlıklar: stale-while-revalidate
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      const network = fetch(request)
        .then((resp) => {
          if (resp.ok) {
            caches.open(CACHE).then((c) => c.put(request, resp.clone()));
          }
          return resp;
        })
        .catch(() => cached);
      return cached || network;
    })()
  );
});
