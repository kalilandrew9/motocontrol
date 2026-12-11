
const CACHE = "motocontrol-v2";

const FILES = [
  "./",
  "./index.html",
  "./manifest.json"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(
        FILES.map(file =>
          new Request(file, { cache: "reload" })
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys.filter(key =>
            key.startsWith("motocontrol-") &&
            key !== CACHE
          ).map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  if (
    new URL(request.url).origin !==
    self.location.origin
  ) return;

  event.respondWith(
    fetch(request)
      .then(async response => {
        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(request);

        if (cached) return cached;

        if (request.mode === "navigate") {
          const fallback = await cache.match(
            "./index.html"
          );
          if (fallback) return fallback;
        }

        return Response.error();
      })
  );
});
