// Offline support for the home-screen app.
// - Every build gets its own cache (build files are named by content hash, so this file changes per build).
// - The page itself is network-first, so a new build is picked up whenever you're online;
//   offline it falls back to the cached copy.
// - Build files are cache-first (their names change whenever their content does).
const cacheName = "td2025-" + "0.1.0" + "-9931f700f45b47957653d5415ce4e2b2.data.unityweb";
const appFiles = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "TemplateData/style.css",
  "TemplateData/icon-180.png",
  "TemplateData/icon-512.png",
  "Build/a02ef28ae769661e4fa11cce831ed449.loader.js",
  "Build/3d8fcfccf13e50a86b2465a0cb0551eb.framework.js.unityweb",
  "Build/9931f700f45b47957653d5415ce4e2b2.data.unityweb",
  "Build/0be6f64cef47213d1d9fd216c1653c48.wasm.unityweb",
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
