// Offline support for the home-screen app.
// - Every build gets its own cache (build files are named by content hash, so this file changes per build).
// - The page itself is network-first, so a new build is picked up whenever you're online;
//   offline it falls back to the cached copy.
// - Build files are cache-first (their names change whenever their content does).
const cacheName = "td2025-" + "0.1.0" + "-686dcad739c277df3f9c8616694bc798.data.unityweb";
const appFiles = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "TemplateData/style.css",
  "TemplateData/icon-180.png",
  "TemplateData/icon-512.png",
  "Build/b1b9fd56cad938b4c1ef030fc21c56cb.loader.js",
  "Build/1ac2613a628b1f73b1c58ef0ef3eff6d.framework.js.unityweb",
  "Build/686dcad739c277df3f9c8616694bc798.data.unityweb",
  "Build/938617bc7258cdbca780866b93dedc94.wasm.unityweb",
];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(appFiles);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const key of await caches.keys())
      if (key !== cacheName) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  const isPage = e.request.mode === "navigate" || url.pathname.endsWith("/index.html");
  e.respondWith((async () => {
    const cache = await caches.open(cacheName);
    if (isPage) {
      try {
        const fresh = await fetch(e.request);
        if (fresh.ok) cache.put(e.request, fresh.clone());
        return fresh;
      } catch (err) {
        return (await cache.match(e.request, { ignoreSearch: true })) || (await cache.match("index.html"));
      }
    }
    const cached = await cache.match(e.request, { ignoreSearch: true });
    if (cached) return cached;
    const response = await fetch(e.request);
    if (response.ok) cache.put(e.request, response.clone());
    return response;
  })());
});
