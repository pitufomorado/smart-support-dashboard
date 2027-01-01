const VERSION = "24";
const CACHE = "reparaciones-qro-v" + VERSION;
const ASSETS = [
  "/c/",
  "/c/index.html",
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

function isCustomerPath(pathname) {
  return pathname === "/c" ||
    pathname === "/c/" ||
    pathname === "/c.html" ||
    pathname === "/c/index.html" ||
    pathname === "/clientes" ||
    pathname === "/clientes/" ||
    pathname === "/clientes.html" ||
    pathname.indexOf("/c/") === 0;
}

function isDashboardPath(pathname) {
  return pathname === "/" || pathname === "/index.html";
}

function isAppShell(url) {
  return isCustomerPath(url.pathname) ||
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

function fallbackFor(url) {
  if (isCustomerPath(url.pathname)) {
    return caches.match("/c/index.html").then((cached) => cached || caches.match("/clientes.html"));
  }
  if (isDashboardPath(url.pathname)) return caches.match("/index.html");
  return caches.match(url.pathname, { ignoreSearch: true });
}

function customerDocument() {
  return fetch("/c/index.html", { cache: "no-store" }).then((response) => {
    if (response && response.ok) return response;
    return fetch("/clientes.html", { cache: "no-store" });
  }).then((response) => {
    if (response && response.ok) return response;
    return caches.match("/c/index.html").then((cached) => cached || caches.match("/clientes.html"));
  }).catch(() => caches.match("/c/index.html").then((cached) => cached || caches.match("/clientes.html")).then((cached) => cached || Response.error()));
}

function isDashboardResponse(response) {
  try {
    const finalPath = new URL(response.url).pathname;
    if (isDashboardPath(finalPath)) return true;
  } catch {
    /* ignore */
  }
  return false;
}

function dashboardDocument(response) {
  if (!response) return Promise.resolve(false);
  if (isDashboardResponse(response)) return Promise.resolve(true);
  const type = response.headers.get("content-type") || "";
  if (type.indexOf("text/html") === -1) return Promise.resolve(false);
  return response.clone().text().then((html) => html.indexOf("CITAS REALES") !== -1 || html.indexOf("id=\"app\"") !== -1).catch(() => false);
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
        clients.forEach((client) => {
          client.postMessage({ type: "SW_UPDATED", version: VERSION });
          try {
            const path = new URL(client.url).pathname;
            if (isCustomerPath(path) && typeof client.navigate === "function") {
              client.navigate(client.url);
            }
          } catch {
            /* ignore */
          }
        });
      })
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (isVideoRequest(url) || event.request.headers.has("range")) return;
  if (event.request.mode === "navigate" && isCustomerPath(url.pathname)) {
    event.respondWith(customerDocument());
    return;
  }
  const navigate = event.request.mode === "navigate" || isAppShell(url);
  event.respondWith(
    fetch(event.request, { cache: "no-store" }).then((response) => {
      if (navigate && isCustomerPath(url.pathname)) {
        return dashboardDocument(response).then((dashboard) => dashboard ? customerDocument() : response);
      }
      if (response && response.ok && response.status === 200 && event.request.mode !== "navigate") {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
      }
      return response;
    }).catch(() => fallbackFor(url).then((cached) => cached || Response.error()))
  );
});
