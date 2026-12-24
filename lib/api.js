import { timingSafeEqual } from "node:crypto";
import { getIdentity } from "../cursor/identity.js";
import { cita, isSafeId, realSeedState, TODAY_WINDOW, UNKNOWN_PHONE } from "./seed.js";
import { loadBoard, readOrCreateLocalToken, saveBoard, updateBoard } from "./store.js";

const MAX_BODY = 200_000;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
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
  try {
    return readOrCreateLocalToken();
  } catch {
    return "";
  }
}

function readIngestToken(request) {
  const header = String(request.headers.get("authorization") || "");
  if (header.toLowerCase().startsWith("bearer ")) return header.slice(7).trim();
  return String(request.headers.get("x-ingest-token") || "").trim();
}

async function readBody(request) {
  const raw = await request.text();
  if (!raw) return null;
  if (raw.length > MAX_BODY) {
    const error = new Error("payload too large");
    error.status = 413;
    throw error;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const error = new Error("invalid json");
    error.status = 400;
    throw error;
  }
}

function stageOf(identity) {
  return identity && identity.stage === "preview" ? "preview" : "production";
}

function findCita(board, id) {
  const today = board.appointments.find((item) => item.id === id);
  if (today) return { item: today, where: "today" };
  for (const day of board.futureDays) {
    const item = (day.citas || []).find((citaItem) => citaItem.id === id);
    if (item) return { item, where: "future", day };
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

export async function handleApi(request) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  if (method === "GET" && url.pathname === "/api/health") {
    return json(200, { ok: true });
  }

  if (url.pathname === "/api/ingest/tiktok") {
    if (method !== "POST") return json(405, { error: "Método no permitido" });
    const expected = ingestToken();
    if (!expected) return json(503, { error: "Falta configurar TIKTOK_INGEST_TOKEN" });
    if (!safeEqual(readIngestToken(request), expected)) return json(401, { error: "Token de ingesta inválido" });
    const identity = await getIdentity(request);
    const stage = identity.verified ? stageOf(identity) : "production";
    const body = await readBody(request);
    const incoming = asMessages(body).map(normalizeTikTokMessage).filter(Boolean);
    if (!incoming.length) return json(400, { error: "Envía id, usuario y texto" });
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
    return json(200, { ok: true, created, duplicates, revision: saved.revision });
  }

  const identity = await getIdentity(request);
  if (!identity.verified) {
    return json(401, { error: "No autorizado", reason: identity.reason || "missing_header" });
  }
  const stage = stageOf(identity);

  if (method === "GET" && url.pathname === "/api/state") {
    return json(200, await loadBoard(stage));
  }

  if (method === "GET" && url.pathname === "/api/events") {
    const current = await loadBoard(stage);
    return new Response(`event: state\ndata: ${JSON.stringify({ revision: current.revision })}\n\n`, {
      status: 200,
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  if (method === "PUT" && url.pathname === "/api/state") {
    const body = await readBody(request);
    try {
      return json(200, await saveBoard(stage, body && body.board ? body.board : body, body && body.revision));
    } catch (error) {
      if (error.status === 409) return json(409, error.current);
      throw error;
    }
  }

  if (method === "POST" && url.pathname === "/api/reset") {
    return json(200, await saveBoard(stage, realSeedState()));
  }

  if (method === "POST" && url.pathname === "/api/citas") {
    const body = await readBody(request);
    if (!body || !body.device || !body.service) return json(400, { error: "Faltan equipo y servicio" });
    const id = String(body.id || ("man-cita-" + Date.now()));
    if (!isSafeId(id)) return json(400, { error: "id inválido" });
    const saved = await updateBoard(stage, (board) => {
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
    return json(201, saved);
  }

  const citaMatch = url.pathname.match(/^\/api\/citas\/([^/]+)(?:\/(cobrar))?$/);
  if (citaMatch) {
    const id = decodeURIComponent(citaMatch[1]);
    const action = citaMatch[2] || "";
    if (method === "POST" && action === "cobrar") {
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
      return json(200, saved);
    }
    if (method === "PATCH" && !action) {
      const body = await readBody(request);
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
      return json(200, saved);
    }
    if (method === "DELETE" && !action) {
      const saved = await updateBoard(stage, (board) => {
        board.appointments = board.appointments.filter((item) => item.id !== id);
        board.futureDays.forEach((day) => {
          day.citas = (day.citas || []).filter((item) => item.id !== id);
        });
        return board;
      });
      return json(200, saved);
    }
  }

  if (method === "POST" && url.pathname === "/api/mensajes") {
    const body = await readBody(request);
    if (!body || !body.user || !body.comment) return json(400, { error: "Faltan usuario y texto" });
    const id = String(body.id || ("man-msg-" + Date.now()));
    if (!isSafeId(id)) return json(400, { error: "id inválido" });
    const saved = await updateBoard(stage, (board) => {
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
    return json(201, saved);
  }

  const msgMatch = url.pathname.match(/^\/api\/mensajes\/([^/]+)(?:\/(confirmar))?$/);
  if (msgMatch) {
    const id = decodeURIComponent(msgMatch[1]);
    const action = msgMatch[2] || "";
    if (method === "POST" && action === "confirmar") {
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
      return json(200, saved);
    }
    if (method === "PATCH" && !action) {
      const body = await readBody(request);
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
      return json(200, saved);
    }
    if (method === "DELETE" && !action) {
      const saved = await updateBoard(stage, (board) => {
        board.messages = board.messages.filter((item) => item.id !== id);
        return board;
      });
      return json(200, saved);
    }
  }

  return json(404, { error: "No encontrado" });
}

export async function handleApiSafe(request) {
  try {
    return await handleApi(request);
  } catch (error) {
    const status = error.status || 500;
    return json(status, { error: status === 500 ? "Error interno" : error.message });
  }
}
