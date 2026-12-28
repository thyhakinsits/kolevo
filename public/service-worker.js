/* KOLEVO app-shell cache. Authenticated API data is never cached here. */
const CACHE_NAME = "kolevo-shell-v6";
const APP_SHELL = [
  "./",
  "./index.html",
  "./app.html",
  "./login.html",
  "./register.html",
  "./manifest.webmanifest",
  "./css/style.css",
  "./css/app.css",
  "./js/main.js",
  "./js/auth.js",
  "./js/app.js",
  "./assets/brand/favicon.svg",
  "./assets/brand/favicon-192x192.png",
  "./assets/brand/favicon-512x512.png",
  "./assets/brand/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("kolevo-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/") || url.pathname.includes("/auth/") || url.pathname.includes("/storage/")) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(request);
      return cached || caches.match("./app.html") || caches.match("./index.html");
    }));
    return;
  }

  event.respondWith(caches.match(request, { ignoreSearch: true }).then((cached) => {
    if (cached) return cached;
    return fetch(request).then((response) => {
      if (response && response.ok && response.type === "basic") {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    });
  }));
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
