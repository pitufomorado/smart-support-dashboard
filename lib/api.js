import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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

const RANGES = {
  "9-13": "9 am–1 pm",
  "13-15": "1–3 pm",
  "15-18": "3–6 pm",
};

function cleanText(value, max) {
  return String(value == null ? "" : value).trim().slice(0, max);
}

function mapsUrl(lat, lng) {
  return "https://www.google.com/maps?q=" + lat + "," + lng;
}

async function publicStage(request) {
  const identity = await getIdentity(request);
  return identity.verified ? stageOf(identity) : "production";
}

function monthKey(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
  }).format(date);
}

function paidThisMonth(board) {
  const current = monthKey(new Date());
  const items = []
    .concat(board.appointments || [])
    .concat(...(board.futureDays || []).map((day) => day.citas || []));
  return items.filter((item) => {
    if (!item || !item.paid || !item.paidAt) return false;
    const paidAt = new Date(item.paidAt);
    return !Number.isNaN(paidAt.getTime()) && monthKey(paidAt) === current;
  }).length;
}

function jsonMonthCount() {
  try {
    const raw = JSON.parse(readFileSync(resolve(process.cwd(), "public/data/destacados.json"), "utf8"));
    const number = Number(raw && raw.reparacionesMes);
    return Number.isInteger(number) && number > 0 ? number : null;
  } catch {
    return null;
  }
}

function publicHighlights(board) {
  const counted = paidThisMonth(board);
  if (counted > 0) return { reparacionesMes: counted, fuente: "tablero" };
  const manual = Number(board && board.reparacionesMesManual);
  if (Number.isInteger(manual) && manual > 0) return { reparacionesMes: manual, fuente: "manual" };
  const fromJson = jsonMonthCount();
  if (fromJson) return { reparacionesMes: fromJson, fuente: "json" };
  return { reparacionesMes: null, fuente: null };
}

function bookingFromBody(body) {
  const name = cleanText(body && body.name, 80);
  const phone = cleanText(body && body.phone, 24);
  const brand = cleanText(body && body.brand, 40);
  const model = cleanText(body && body.model, 60);
  const repair = cleanText(body && body.repair, 60);
  const option = cleanText(body && body.option, 120);
  const day = cleanText(body && body.day, 16);
  const range = cleanText(body && body.range, 16);
  const address = cleanText(body && body.address, 160);
  const lat = Number(body && body.lat);
  const lng = Number(body && body.lng);
  const price = body && body.price != null && body.price !== "" && !Number.isNaN(Number(body.price))
    ? Math.max(0, Math.round(Number(body.price)))
    : null;
  if (!name || !phone || !brand || !model || !repair || !day || !RANGES[range]) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return {
    id: "cli-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    status: "pendiente",
    createdAt: new Date().toISOString(),
    name,
    phone,
    brand,
    model,
    repair,
    option: option || "Precio a cotizar",
    price,
    day,
    range,
    rangeLabel: RANGES[range],
    address,
    lat,
    lng,
    mapsUrl: mapsUrl(lat, lng),
  };
}

function dayLabel(day) {
  const date = new Date(day + "T12:00:00");
  if (Number.isNaN(date.getTime())) return day;
  return new Intl.DateTimeFormat("es-MX", { weekday: "short", day: "numeric", month: "short", timeZone: "America/Mexico_City" }).format(date);
}

export async function handleApi(request) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  if (method === "GET" && url.pathname === "/api/health") {
    return json(200, { ok: true });
  }

  if (method === "GET" && url.pathname === "/api/public/destacados") {
    const stage = await publicStage(request);
    const current = await loadBoard(stage);
    return json(200, publicHighlights(current.board));
  }

  if (method === "GET" && url.pathname === "/api/public/resenas") {
    const stage = await publicStage(request);
    const current = await loadBoard(stage);
    const reviews = (current.board.reviews || [])
      .filter((item) => item.status === "aprobada")
      .map((item) => ({ id: item.id, stars: item.stars, comment: item.comment, name: item.name || "Cliente" }));
    return json(200, { reviews });
  }

  if (method === "POST" && url.pathname === "/api/public/citas") {
    const body = await readBody(request);
    const booking = bookingFromBody(body || {});
    if (!booking) return json(400, { error: "Completa nombre, WhatsApp, equipo, día, rango y ubicación" });
    const stage = await publicStage(request);
    const saved = await updateBoard(stage, (board) => {
      board.clientBookings = board.clientBookings || [];
      board.clientBookings.unshift(booking);
      return board;
    });
    return json(201, { ok: true, booking, revision: saved.revision });
  }

  if (method === "POST" && url.pathname === "/api/public/resenas") {
    const body = await readBody(request);
    const stars = Math.round(Number(body && body.stars));
    const comment = cleanText(body && body.comment, 400);
    const name = cleanText(body && body.name, 60) || "Cliente";
    if (!(stars >= 1 && stars <= 5) || comment.length < 4) return json(400, { error: "Escribe una reseña y elige de 1 a 5 estrellas" });
    const stage = await publicStage(request);
    const review = {
      id: "rev-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      stars,
      comment,
      name,
      status: "pendiente",
      createdAt: new Date().toISOString(),
    };
    await updateBoard(stage, (board) => {
      board.reviews = board.reviews || [];
      board.reviews.unshift(review);
      return board;
    });
    return json(201, { ok: true });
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
          found.item.paidAt = new Date().toISOString();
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

  const bookingMatch = url.pathname.match(/^\/api\/clientes\/citas\/([^/]+)\/(confirmar|reprogramar|cancelar)$/);
  if (bookingMatch && method === "POST") {
    const id = decodeURIComponent(bookingMatch[1]);
    const action = bookingMatch[2];
    const body = method === "POST" ? await readBody(request) : null;
    const saved = await updateBoard(stage, (board) => {
      const booking = (board.clientBookings || []).find((item) => item.id === id);
      if (!booking) {
        const error = new Error("not found");
        error.status = 404;
        throw error;
      }
      if (action === "reprogramar") {
        const day = cleanText(body && body.day, 16);
        const range = cleanText(body && body.range, 16);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !RANGES[range]) {
          const error = new Error("día o rango inválido");
          error.status = 400;
          throw error;
        }
        booking.day = day;
        booking.range = range;
        booking.rangeLabel = RANGES[range];
      }
      if (action === "cancelar") booking.status = "cancelada";
      if (action === "confirmar") {
        booking.status = "confirmada";
        const service = booking.repair + (booking.option ? " · " + booking.option : "");
        const ventana = dayLabel(booking.day) + " · " + booking.rangeLabel;
        const item = cita(booking.id, ventana, booking.name, booking.phone, booking.brand + " " + booking.model, service, booking.price, false);
        item.mapsUrl = booking.mapsUrl;
        item.address = booking.address || "";
        item.source = "cliente";
        const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
        if (booking.day === today) {
          if (!board.appointments.some((citaItem) => citaItem.id === item.id)) board.appointments.push(item);
        } else {
          let day = board.futureDays.find((entry) => entry.id === "cli-" + booking.day);
          if (!day) {
            day = { id: "cli-" + booking.day, pill: dayLabel(booking.day), citas: [] };
            board.futureDays.push(day);
          }
          if (!day.citas.some((citaItem) => citaItem.id === item.id)) day.citas.push(item);
        }
      }
      return board;
    });
    return json(200, saved);
  }

  const reviewMatch = url.pathname.match(/^\/api\/clientes\/resenas\/([^/]+)(?:\/(aprobar|rechazar))?$/);
  if (reviewMatch) {
    const id = decodeURIComponent(reviewMatch[1]);
    const action = reviewMatch[2] || "";
    if (method === "DELETE" && !action) {
      const saved = await updateBoard(stage, (board) => {
        board.reviews = (board.reviews || []).filter((item) => item.id !== id);
        return board;
      });
      return json(200, saved);
    }
    if (method === "POST" && (action === "aprobar" || action === "rechazar")) {
      const saved = await updateBoard(stage, (board) => {
        const review = (board.reviews || []).find((item) => item.id === id);
        if (!review) {
          const error = new Error("not found");
          error.status = 404;
          throw error;
        }
        review.status = action === "aprobar" ? "aprobada" : "rechazada";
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
