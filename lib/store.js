import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { realSeedState, safeId } from "./seed.js";

const INIT_SQL = `
CREATE TABLE IF NOT EXISTS board_state (
  stage TEXT PRIMARY KEY,
  revision BIGINT NOT NULL,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

const DATA_DIR = join(process.cwd(), "data");

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function sanitizeRecord(item, prefix, index) {
  if (!item || typeof item !== "object") return null;
  const next = { ...item };
  next.id = safeId(item.id, prefix + "-" + index);
  if (item.externalId != null) next.externalId = safeId(item.externalId, "ext-" + index);
  if (item.dayId != null) next.dayId = safeId(item.dayId, "day-" + index);
  return next;
}

function normalizeBoard(payload) {
  const seed = realSeedState();
  const board = payload && typeof payload === "object" ? payload : {};
  const appointments = (Array.isArray(board.appointments) ? board.appointments : seed.appointments)
    .map((item, index) => sanitizeRecord(item, "cita", index))
    .filter(Boolean);
  const futureDays = (Array.isArray(board.futureDays) ? board.futureDays : seed.futureDays).map((day, dayIndex) => ({
    id: safeId(day && day.id, "day-" + dayIndex),
    pill: day && day.pill ? String(day.pill) : "Día",
    citas: Array.isArray(day && day.citas)
      ? day.citas.map((item, index) => sanitizeRecord(item, "fut", index)).filter(Boolean)
      : [],
  }));
  return {
    appointments,
    futureDays,
    warranties: (Array.isArray(board.warranties) ? board.warranties : []).map((item, index) => sanitizeRecord(item, "gar", index)).filter(Boolean),
    pendientes: (Array.isArray(board.pendientes) ? board.pendientes : []).map((item, index) => sanitizeRecord(item, "pen", index)).filter(Boolean),
    parts: (Array.isArray(board.parts) ? board.parts : []).map((item, index) => sanitizeRecord(item, "part", index)).filter(Boolean),
    messages: (Array.isArray(board.messages) ? board.messages : []).map((item, index) => sanitizeRecord(item, "msg", index)).filter(Boolean),
    clientBookings: (Array.isArray(board.clientBookings) ? board.clientBookings : []).map((item, index) => sanitizeRecord(item, "cli", index)).filter(Boolean),
    reviews: (Array.isArray(board.reviews) ? board.reviews : []).map((item, index) => sanitizeRecord(item, "rev", index)).filter(Boolean),
    streak: typeof board.streak === "number" ? board.streak : 0,
    repairsDone: typeof board.repairsDone === "number" ? board.repairsDone : 0,
    reparacionesMesManual: positiveCount(board.reparacionesMesManual),
  };
}

function positiveCount(value) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) return null;
  return number;
}

function stageKey(stage) {
  return stage === "preview" ? "preview" : "production";
}

class MemoryStore {
  constructor() {
    this.rows = {};
  }

  async read(stage) {
    const key = stageKey(stage);
    if (!this.rows[key]) {
      this.rows[key] = { revision: 1, board: realSeedState() };
    }
    return { revision: this.rows[key].revision, board: clone(this.rows[key].board) };
  }

  async write(stage, revision, board) {
    this.rows[stageKey(stage)] = { revision, board: clone(board) };
  }
}

class SqliteStore {
  constructor(DatabaseSync) {
    mkdirSync(DATA_DIR, { recursive: true });
    this.db = new DatabaseSync(join(DATA_DIR, "tablero.sqlite"));
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS board_state (
        stage TEXT PRIMARY KEY,
        revision INTEGER NOT NULL,
        payload TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);
  }

  async read(stage) {
    const key = stageKey(stage);
    const row = this.db.prepare("SELECT revision, payload FROM board_state WHERE stage = ?").get(key);
    if (!row) {
      const board = realSeedState();
      await this.write(key, 1, board);
      return { revision: 1, board };
    }
    return { revision: Number(row.revision), board: normalizeBoard(JSON.parse(row.payload)) };
  }

  async write(stage, revision, board) {
    const key = stageKey(stage);
    this.db.prepare(`
      INSERT INTO board_state (stage, revision, payload, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(stage) DO UPDATE SET
        revision = excluded.revision,
        payload = excluded.payload,
        updated_at = excluded.updated_at
    `).run(key, revision, JSON.stringify(board), new Date().toISOString());
  }
}

class PostgresStore {
  constructor(url) {
    this.url = url;
    this.pool = null;
  }

  async ready() {
    if (this.pool) return;
    const pg = await import("pg");
    this.pool = new pg.default.Pool({ connectionString: this.url, max: 4 });
    await this.pool.query(INIT_SQL);
  }

  async read(stage) {
    await this.ready();
    const key = stageKey(stage);
    const found = await this.pool.query("SELECT revision, payload FROM board_state WHERE stage = $1", [key]);
    if (!found.rowCount) {
      const board = realSeedState();
      await this.write(key, 1, board);
      return { revision: 1, board };
    }
    return {
      revision: Number(found.rows[0].revision),
      board: normalizeBoard(found.rows[0].payload),
    };
  }

  async write(stage, revision, board) {
    await this.ready();
    const key = stageKey(stage);
    await this.pool.query(
      `INSERT INTO board_state (stage, revision, payload, updated_at)
       VALUES ($1, $2, $3::jsonb, NOW())
       ON CONFLICT (stage) DO UPDATE SET
         revision = EXCLUDED.revision,
         payload = EXCLUDED.payload,
         updated_at = NOW()`,
      [key, revision, JSON.stringify(board)],
    );
  }
}

let storePromise;

export function getStore() {
  if (!storePromise) {
    storePromise = Promise.resolve().then(async () => {
      if (process.env.DATABASE_URL) return new PostgresStore(process.env.DATABASE_URL);
      try {
        const sqlite = await import("node:sqlite");
        return new SqliteStore(sqlite.DatabaseSync);
      } catch {
        return new MemoryStore();
      }
    });
  }
  return storePromise;
}

export async function loadBoard(stage) {
  const store = await getStore();
  const current = await store.read(stage);
  return { revision: current.revision, board: clone(current.board) };
}

export async function saveBoard(stage, board, expectedRevision) {
  const store = await getStore();
  const current = await store.read(stage);
  if (expectedRevision != null && Number(expectedRevision) !== current.revision) {
    const error = new Error("conflict");
    error.status = 409;
    error.current = { revision: current.revision, board: clone(current.board) };
    throw error;
  }
  const nextRevision = current.revision + 1;
  const incoming = board && typeof board === "object" ? { ...board } : {};
  if (!Array.isArray(incoming.clientBookings)) incoming.clientBookings = current.board.clientBookings || [];
  if (!Array.isArray(incoming.reviews)) incoming.reviews = current.board.reviews || [];
  const nextBoard = normalizeBoard(incoming);
  await store.write(stage, nextRevision, nextBoard);
  return { revision: nextRevision, board: clone(nextBoard) };
}

export async function updateBoard(stage, mutator) {
  const store = await getStore();
  const current = await store.read(stage);
  const nextBoard = normalizeBoard(await mutator(clone(current.board)));
  const nextRevision = current.revision + 1;
  await store.write(stage, nextRevision, nextBoard);
  return { revision: nextRevision, board: clone(nextBoard) };
}

export function localTokenPath() {
  return join(DATA_DIR, "ingest-token.local");
}

export function readOrCreateLocalToken() {
  mkdirSync(DATA_DIR, { recursive: true });
  const path = localTokenPath();
  try {
    const existing = readFileSync(path, "utf8").trim();
    if (existing) return existing;
  } catch {}
  const token = "local-" + crypto.randomUUID() + crypto.randomUUID();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, token, { mode: 0o600 });
  return token;
}
