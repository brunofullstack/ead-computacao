// Pages are never cached: they carry personal progress, and YouTube's data
// cannot be kept for more than 30 days. Offline, only a notice is shown.
const OFFLINE = "/offline.html";
const CACHE = "offline-v1"; // change it whenever offline.html changes

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

// Navigation preload must stay off: it would request the /api/ links skipped here
// twice, and the ones sent by e-mail only work once.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode !== "navigate" || request.method !== "GET") return;
  if (new URL(request.url).pathname.startsWith("/api/")) return;
  event.respondWith(
    fetch(request).catch(async () => (await caches.match(OFFLINE)) ?? Response.error()),
  );
});
