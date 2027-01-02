/* KOLEVO Progressive Web App Service Worker */
const CACHE_NAME = "kolevo-shell-v11";
const SHELL_FILES = [
  "./",
  "./index.html",
  "./login.html",
  "./register.html",
  "./app.html",
  "./manifest.webmanifest",
  "./css/style.css",
  "./css/app.css",
  "./js/main.js",
  "./js/auth.js",
  "./js/app.js",
  "./assets/brand/favicon.svg",
  "./assets/brand/favicon-32x32.png",
  "./assets/brand/favicon-192x192.png",
  "./assets/brand/favicon-512x512.png",
  "./assets/brand/favicon-maskable-512x512.png",
  "./assets/brand/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        SHELL_FILES.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => undefined)
        )
      )
    )
  );
  // Keep new worker waiting until user confirms Refresh now (or claims immediately on first install).
  if (!self.registration.active) {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("kolevo-shell-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function shouldBypassCache(url) {
  if (url.origin !== self.location.origin) return true;
  if (/^\/(api|auth|storage)(\/|$)/.test(url.pathname)) return true;
  return false;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (shouldBypassCache(url)) return;

  // Network-first for HTML navigations so users always get fresh app shells when online
  if (req.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname === "/") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true }).then((cached) => {
            if (cached) return cached;
            if (url.pathname.includes("app.html")) return caches.match("./app.html");
            return caches.match("./index.html");
          })
        )
    );
    return;
  }

  // Network-first for manifest, JS, CSS so updates roll out reliably; fallback to cache offline
  if (/\.(js|css|webmanifest)$/i.test(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  // Cache-first with background refresh for immutable icons/assets
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
