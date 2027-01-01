import { createServer } from "node:http";
import { createReadStream, readFileSync, existsSync, statSync } from "node:fs";
import { extname, normalize, resolve, sep } from "node:path";
import { handleApiSafe } from "./lib/api.js";

const ROOT = resolve(process.cwd(), "public");
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "127.0.0.1";

const STATIC_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".webp": "image/webp",
  ".md": "text/markdown; charset=utf-8",
};

const PUBLIC_FILES = new Set([
  "index.html",
  "app.js",
  "styles.css",
  "favicon.ico",
  "assets/logo_jefe.png",
  "assets/swift.png",
  "assets/swift-right.png",
  "clientes.html",
  "clientes.js",
  "clientes.css",
  "data/precios.json",
  "data/destacados.json",
  "manifest.webmanifest",
  "sw.js",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/fonts/NotoSansDisplay-Bold.ttf",
  "videos/testimonios.json",
  "videos/LEEME.txt",
  "c.html",
  "c/index.html",
  "clientes/index.html",
  "img/modelos/CREDITOS.md",
]);

function isPublicVideo(clean) {
  return /^videos\/[A-Za-z0-9._-]+\.(mp4|webm|mov|jpg|jpeg)$/.test(clean);
}

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header || "").trim());
  if (!match) return null;
  let start = match[1] === "" ? null : Number(match[1]);
  let end = match[2] === "" ? null : Number(match[2]);
  if (start == null && end == null) return null;
  if (start == null) {
    const suffix = end;
    if (!Number.isInteger(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    if (!Number.isInteger(start) || start < 0) return null;
    if (end == null) end = size - 1;
    if (!Number.isInteger(end) || end < start) return null;
    end = Math.min(end, size - 1);
  }
  if (start >= size) return { unsatisfiable: true };
  return { start, end };
}

function isModelAsset(clean) {
  return /^assets\/modelos\/[A-Za-z0-9._-]+\.png$/.test(clean) ||
    /^img\/modelos\/[A-Za-z0-9._-]+\.webp$/.test(clean);
}

function cacheControl(clean) {
  if (clean === "sw.js" || /\.(html|js|css|json|webmanifest)$/.test(clean)) return "no-store";
  return "public, max-age=3600";
}

function serveStatic(req, res, url) {
  let relative = decodeURIComponent(url.pathname);
  if (relative === "/") relative = "/index.html";
  if (relative === "/c" || relative === "/clientes" || relative === "/clientes/") {
    res.writeHead(302, { location: "/c/", "cache-control": "no-store" });
    res.end();
    return;
  }
  if (relative === "/c/") relative = "/c/index.html";
  const clean = normalize(relative).replace(/^[/\\]+/, "");
  if (!PUBLIC_FILES.has(clean) && !isPublicVideo(clean) && !isModelAsset(clean)) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("No encontrado");
    return;
  }
  const filePath = resolve(ROOT, clean);
  if (!filePath.startsWith(ROOT + sep) || !existsSync(filePath) || !statSync(filePath).isFile()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("No encontrado");
    return;
  }
  const stat = statSync(filePath);
  const type = STATIC_TYPES[extname(filePath)] || "application/octet-stream";
  const isMedia = /\.(mp4|webm|mov)$/i.test(filePath);
  const headers = {
    "content-type": type,
    "cache-control": cacheControl(clean),
    "accept-ranges": "bytes",
  };
  if (isMedia && req.headers.range) {
    const range = parseRange(req.headers.range, stat.size);
    if (!range || range.unsatisfiable) {
      res.writeHead(416, {
        "content-type": type,
        "content-range": "bytes */" + stat.size,
        "accept-ranges": "bytes",
      });
      res.end();
      return;
    }
    headers["content-range"] = "bytes " + range.start + "-" + range.end + "/" + stat.size;
    headers["content-length"] = String(range.end - range.start + 1);
    res.writeHead(206, headers);
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    createReadStream(filePath, { start: range.start, end: range.end }).pipe(res);
    return;
  }
  headers["content-length"] = String(stat.size);
  res.writeHead(200, headers);
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  if (isMedia) {
    createReadStream(filePath).pipe(res);
    return;
  }
  res.end(readFileSync(filePath));
}

async function toWebRequest(req) {
  const host = req.headers.host || "127.0.0.1";
  const url = "http://" + host + (req.url || "/");
  const headers = new Headers();
  Object.entries(req.headers).forEach(([key, value]) => {
    if (Array.isArray(value)) value.forEach((item) => headers.append(key, item));
    else if (value != null) headers.set(key, value);
  });
  const method = req.method || "GET";
  if (method === "GET" || method === "HEAD") return new Request(url, { method, headers });
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return new Request(url, { method, headers, body: Buffer.concat(chunks) });
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    if (url.pathname.startsWith("/api/")) {
      const response = await handleApiSafe(await toWebRequest(req));
      res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
      res.end("Método no permitido");
      return;
    }
    serveStatic(req, res, url);
  } catch {
    res.writeHead(500, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Error interno" }));
  }
});

server.listen(PORT, HOST, () => {
  console.log("Tablero listo en http://" + HOST + ":" + PORT);
});
