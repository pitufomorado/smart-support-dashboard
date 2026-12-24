import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { timingSafeEqual } from "node:crypto";
import { getIdentity } from "./cursor/identity.js";
import { cita, isSafeId, realSeedState, TODAY_WINDOW, UNKNOWN_PHONE } from "./lib/seed.js";
import { loadBoard, readOrCreateLocalToken, saveBoard, updateBoard } from "./lib/store.js";

const ROOT = resolve(process.cwd());
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || (process.env.CURSOR_APP_ID || process.env.VERCEL ? "0.0.0.0" : "127.0.0.1");
const MAX_BODY = 200_000;
const listeners = new Set();

const STATIC_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
};

const PUBLIC_FILES = new Set([
  "index.html",
  "app.js",
  "styles.css",
  "favicon.ico",
  "assets/logo_jefe.png",
]);

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(payload);
}

function text(res, status, body, type) {
  res.writeHead(status, { "content-type": type || "text/plain; charset=utf-8" });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error("payload too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolveBody(null);
      const raw = Buffer.concat(chunks).toString("utf8");
      try {
        resolveBody(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error("invalid json"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function ingestToken() {
  if (process.env.TIKTOK_INGEST_TOKEN) return process.env.TIKTOK_INGEST_TOKEN;
  if (process.env.CURSOR_APP_ID || process.env.VERCEL) return "";
  return readOrCreateLocalToken();
}

function readIngestToken(req) {
  const header = String(req.headers.authorization || "");
  if (header.toLowerCase().startsWith("bearer ")) return header.slice(7).trim();
  return String(req.headers["x-ingest-token"] || "").trim();
}

async function requireViewer(req, res) {
  const identity = await getIdentity(req);
  if (!identity.verified) {
    json(res, 401, { error: "No autorizado", reason: identity.reason || "missing_header" });
    return null;
  }
  return identity;
}

function stageOf(identity) {
  return identity && identity.stage === "preview" ? "preview" : "production";
}

function broadcast(stage, revision) {
  const payload = `event: state\ndata: ${JSON.stringify({ stage, revision })}\n\n`;
  for (const client of listeners) {
    if (client.stage === stage) client.res.write(payload);
  }
}

function findCita(board, id) {
  const today = board.appointments.find((item) => item.id === id);
  if (today) return { list: board.appointments, item: today, where: "today" };
  for (const day of board.futureDays) {
    const item = (day.citas || []).find((citaItem) => citaItem.id === id);
    if (item) return { list: day.citas, item, where: "future", day };
  }
  return null;
}

function asMessages(body) {
  if (Array.isArray(body)) return body;
  if (body && Array.isArray(body.messages)) return body.messages;
  if (body && Array.isArray(body.mensajes)) return body.mensajes;
  if (body && typeof body === "object") return [body];
  return [];
}

function normalizeTikTokMessage(raw) {
  const externalId = String(raw.id || raw.externalId || "").trim();
  const user = String(raw.usuario || raw.user || raw.username || "").trim();
  const textValue = String(raw.texto || raw.text || raw.comment || "").trim();
  const tipoRaw = String(raw.tipo || raw.type || "comentario").trim().toLowerCase();
  const tipo = tipoRaw === "dm" || tipoRaw === "mensaje" ? "dm" : "comentario";
  if (!externalId || !user || !textValue || !isSafeId(externalId)) return null;
  const fecha = raw.fecha || raw.date || raw.createdAt || new Date().toISOString();
  const receivedAt = Number.isNaN(Date.parse(fecha)) ? Date.now() : Date.parse(fecha);
  const device = String(raw.equipo || raw.device || "").trim() || "Equipo por confirmar";
  return {
    id: "tt-" + externalId,
    externalId,
    channel: "tiktok",
    user,
    phone: UNKNOWN_PHONE,
    device,
    issue: tipo === "dm" ? "DM de TikTok" : "Comentario de TikTok",
    comment: textValue,
    receivedAt,
    fecha: new Date(receivedAt).toISOString(),
    tipo,
    video: raw.video ? String(raw.video) : "",
    responded: false,
  };
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/health") {
    json(res, 200, { ok: true });
    return;
  }

  if (url.pathname === "/api/ingest/tiktok") {
    if (req.method !== "POST") {
      json(res, 405, { error: "Método no permitido" });
      return;
    }
    const expected = ingestToken();
    if (!expected) {
      json(res, 503, { error: "Falta configurar TIKTOK_INGEST_TOKEN" });
      return;
    }
    if (!safeEqual(readIngestToken(req), expected)) {
      json(res, 401, { error: "Token de ingesta inválido" });
      return;
    }
    const identity = await getIdentity(req);
    const stage = identity.verified ? stageOf(identity) : "production";
    const body = await readBody(req);
    const incoming = asMessages(body).map(normalizeTikTokMessage).filter(Boolean);
    if (!incoming.length) {
      json(res, 400, { error: "Envía id, usuario y texto" });
      return;
    }
    let created = 0;
    let duplicates = 0;
    const saved = await updateBoard(stage, (board) => {
      incoming.forEach((message) => {
        const exists = board.messages.some((item) => item.id === message.id || item.externalId === message.externalId);
        if (exists) {
          duplicates += 1;
          return;
        }
        board.messages.unshift(message);
        created += 1;
      });
      return board;
    });
    broadcast(stage, saved.revision);
    json(res, 200, { ok: true, created, duplicates, revision: saved.revision });
    return;
  }

  const identity = await requireViewer(req, res);
  if (!identity) return;
  const stage = stageOf(identity);

  if (req.method === "GET" && url.pathname === "/api/state") {
    const current = await loadBoard(stage);
    json(res, 200, current);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/events") {
    res.writeHead(200, {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store",
      connection: "keep-alive",
    });
    res.write("event: ready\ndata: {}\n\n");
    const client = { res, stage };
    listeners.add(client);
    req.on("close", () => listeners.delete(client));
    return;
  }

  if (req.method === "PUT" && url.pathname === "/api/state") {
    const body = await readBody(req);
    try {
      const saved = await saveBoard(stage, body && body.board ? body.board : body, body && body.revision);
      broadcast(stage, saved.revision);
      json(res, 200, saved);
    } catch (error) {
      if (error.status === 409) {
        json(res, 409, error.current);
        return;
      }
      throw error;
    }
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/reset") {
    const saved = await saveBoard(stage, realSeedState());
    broadcast(stage, saved.revision);
    json(res, 200, saved);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/citas") {
    const body = await readBody(req);
    if (!body || !body.device || !body.service) {
      json(res, 400, { error: "Faltan equipo y servicio" });
      return;
    }
    const saved = await updateBoard(stage, (board) => {
      const id = String(body.id || ("man-cita-" + Date.now()));
      if (!isSafeId(id)) {
        const error = new Error("id inválido");
        error.status = 400;
        throw error;
      }
      board.appointments.push(cita(
        id,
        body.ventana || TODAY_WINDOW,
        body.client || "Sin nombre",
        body.phone || UNKNOWN_PHONE,
        body.device,
        body.service,
        body.price == null || body.price === "" ? null : Number(body.price),
        false,
      ));
      return board;
    });
    broadcast(stage, saved.revision);
    json(res, 201, saved);
    return;
  }

  const citaMatch = url.pathname.match(/^\/api\/citas\/([^/]+)(?:\/(cobrar))?$/);
  if (citaMatch) {
    const id = decodeURIComponent(citaMatch[1]);
    const action = citaMatch[2] || "";
    if (req.method === "POST" && action === "cobrar") {
      const saved = await updateBoard(stage, (board) => {
        const found = findCita(board, id);
        if (!found || found.where !== "today") {
          const error = new Error("not found");
          error.status = 404;
          throw error;
        }
        if (!found.item.paid) {
          found.item.paid = true;
          board.repairsDone = (board.repairsDone || 0) + 1;
          board.streak = (board.streak || 0) + 1;
        }
        return board;
      });
      broadcast(stage, saved.revision);
      json(res, 200, saved);
      return;
    }
    if (req.method === "PATCH" && !action) {
      const body = await readBody(req);
      const saved = await updateBoard(stage, (board) => {
        const found = findCita(board, id);
        if (!found) {
          const error = new Error("not found");
          error.status = 404;
          throw error;
        }
        ["client", "phone", "device", "service", "ventana", "hora"].forEach((key) => {
          if (body && body[key] != null) found.item[key] = body[key];
        });
        if (body && Object.prototype.hasOwnProperty.call(body, "price")) {
          found.item.price = body.price == null || body.price === "" ? null : Number(body.price);
        }
        if (body && typeof body.paid === "boolean") found.item.paid = body.paid;
        if (found.item.ventana) found.item.hora = found.item.ventana;
        return board;
      });
      broadcast(stage, saved.revision);
      json(res, 200, saved);
      return;
    }
    if (req.method === "DELETE" && !action) {
      const saved = await updateBoard(stage, (board) => {
        const beforeToday = board.appointments.length;
        board.appointments = board.appointments.filter((item) => item.id !== id);
        board.futureDays.forEach((day) => {
          day.citas = (day.citas || []).filter((item) => item.id !== id);
        });
        const removed = beforeToday !== board.appointments.length || true;
        if (!removed) {
          const error = new Error("not found");
          error.status = 404;
          throw error;
        }
        return board;
      });
      broadcast(stage, saved.revision);
      json(res, 200, saved);
      return;
    }
  }

  if (req.method === "POST" && url.pathname === "/api/mensajes") {
    const body = await readBody(req);
    if (!body || !body.user || !body.comment) {
      json(res, 400, { error: "Faltan usuario y texto" });
      return;
    }
    const saved = await updateBoard(stage, (board) => {
      const id = String(body.id || ("man-msg-" + Date.now()));
      if (!isSafeId(id)) {
        const error = new Error("id inválido");
        error.status = 400;
        throw error;
      }
      board.messages.unshift({
        id,
        channel: body.channel || "whatsapp",
        user: body.user,
        phone: body.phone || UNKNOWN_PHONE,
        device: body.device || "Equipo por confirmar",
        issue: body.issue || body.service || "Mensaje",
        comment: body.comment,
        receivedAt: body.receivedAt || Date.now(),
        responded: false,
        price: body.price == null ? null : body.price,
      });
      return board;
    });
    broadcast(stage, saved.revision);
    json(res, 201, saved);
    return;
  }

  const msgMatch = url.pathname.match(/^\/api\/mensajes\/([^/]+)(?:\/(confirmar))?$/);
  if (msgMatch) {
    const id = decodeURIComponent(msgMatch[1]);
    const action = msgMatch[2] || "";
    if (req.method === "POST" && action === "confirmar") {
      const saved = await updateBoard(stage, (board) => {
        const item = board.messages.find((message) => message.id === id);
        if (!item) {
          const error = new Error("not found");
          error.status = 404;
          throw error;
        }
        item.responded = true;
        board.appointments.push(cita(
          "cita-msg-" + Date.now(),
          TODAY_WINDOW,
          item.user,
          item.phone || UNKNOWN_PHONE,
          item.device,
          item.issue,
          item.price == null ? null : item.price,
          false,
        ));
        return board;
      });
      broadcast(stage, saved.revision);
      json(res, 200, saved);
      return;
    }
    if (req.method === "PATCH" && !action) {
      const body = await readBody(req);
      const saved = await updateBoard(stage, (board) => {
        const item = board.messages.find((message) => message.id === id);
        if (!item) {
          const error = new Error("not found");
          error.status = 404;
          throw error;
        }
        ["user", "phone", "device", "issue", "comment", "channel"].forEach((key) => {
          if (body && body[key] != null) item[key] = body[key];
        });
        if (body && typeof body.responded === "boolean") item.responded = body.responded;
        return board;
      });
      broadcast(stage, saved.revision);
      json(res, 200, saved);
      return;
    }
    if (req.method === "DELETE" && !action) {
      const saved = await updateBoard(stage, (board) => {
        board.messages = board.messages.filter((item) => item.id !== id);
        return board;
      });
      broadcast(stage, saved.revision);
      json(res, 200, saved);
      return;
    }
  }

  json(res, 404, { error: "No encontrado" });
}

function serveStatic(req, res, url) {
  let relative = decodeURIComponent(url.pathname);
  if (relative === "/") relative = "/index.html";
  const clean = normalize(relative).replace(/^[/\\]+/, "");
  if (!PUBLIC_FILES.has(clean)) {
    text(res, 404, "No encontrado");
    return;
  }
  const filePath = resolve(ROOT, clean);
  if (!filePath.startsWith(ROOT + sep) || !existsSync(filePath) || !statSync(filePath).isFile()) {
    text(res, 404, "No encontrado");
    return;
  }
  const type = STATIC_TYPES[extname(filePath)] || "application/octet-stream";
  res.writeHead(200, { "content-type": type });
  res.end(readFileSync(filePath));
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      text(res, 405, "Método no permitido");
      return;
    }
    serveStatic(req, res, url);
  } catch (error) {
    const status = error.status || 500;
    if (status === 404) {
      json(res, 404, { error: "No encontrado" });
      return;
    }
    json(res, status, { error: status === 500 ? "Error interno" : error.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log("Tablero listo en http://" + HOST + ":" + PORT);
});
