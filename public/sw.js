const CACHE = "reparaciones-qro-v16";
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
  "/assets/icon-192.png",
  "/assets/icon-512.png",
  "/favicon.ico"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.pathname.startsWith("/api/")) return;
  event.respondWith(
    fetch(event.request).then((response) => {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
      return response;
    }).catch(() => caches.match(event.request).then((cached) => cached || caches.match("/clientes.html")))
  );
});
