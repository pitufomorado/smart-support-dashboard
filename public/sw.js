const VERSION = "21";
const CACHE = "reparaciones-qro-v" + VERSION;
const ASSETS = [
  "/clientes",
  "/clientes.html",
  "/clientes.css",
  "/clientes.js",
  "/manifest.webmanifest",
  "/data/precios.json",
  "/videos/testimonios.json",
  "/data/destacados.json",
  "/assets/logo_jefe.png",
  "/assets/swift.png",
  "/assets/swift-right.png",
  "/assets/fonts/NotoSansDisplay-Bold.ttf",
  "/assets/icon-192.png",
  "/assets/icon-512.png",
  "/favicon.ico"
];

function isAppShell(url) {
  return url.pathname === "/c" ||
    url.pathname === "/c/" ||
    url.pathname === "/clientes" ||
    url.pathname === "/clientes/" ||
    url.pathname === "/clientes.html" ||
    url.pathname === "/clientes.js" ||
    url.pathname === "/clientes.css" ||
    url.pathname === "/sw.js" ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/videos/testimonios.json" ||
    url.pathname === "/data/destacados.json";
}

function isVideoRequest(url) {
  return /^\/videos\/[A-Za-z0-9._-]+\.(mp4|webm|mov)$/i.test(url.pathname);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
      .then(() => self.clients.matchAll({ type: "window", includeUncontrolled: true }))
      .then((clients) => {
        clients.forEach((client) => client.postMessage({ type: "SW_UPDATED", version: VERSION }));
      })
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (isVideoRequest(url) || event.request.headers.has("range")) return;
  const navigate = event.request.mode === "navigate" || isAppShell(url);
  event.respondWith(
    fetch(event.request, { cache: "no-store" }).then((response) => {
      if (response && response.ok && response.status === 200) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
      }
      return response;
    }).catch(() => caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      if (navigate) return caches.match("/clientes.html");
      return Response.error();
    }))
  );
});
