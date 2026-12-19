import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import {
  type Gender,
  DEFAULT_SECTION_ORDER,
  type CurrencyCode,
  type EventCoverId,
  type EventDTO,
  type EventSectionKey,
  type EventSummary,
  type EventTheme,
  type MemberDTO,
  type PaymentMethod,
  type PaymentStatus,
} from "./types";

const VALID_SECTIONS = new Set<EventSectionKey>(DEFAULT_SECTION_ORDER);

export function normalizeSectionOrder(raw: unknown): EventSectionKey[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      // ignore invalid JSON
    }
  }
  const seen = new Set<EventSectionKey>();
  const result: EventSectionKey[] = [];
  for (const item of list) {
    const key = String(item) as EventSectionKey;
    if (VALID_SECTIONS.has(key) && !seen.has(key)) {
      seen.add(key);
      result.push(key);
    }
  }
  for (const def of DEFAULT_SECTION_ORDER) {
    if (!seen.has(def)) {
      seen.add(def);
      result.push(def);
    }
  }
  return result;
}

const DATA_DIR = process.env.KAIHI_DATA_DIR || path.join(process.cwd(), "data");
const DB_PATH = process.env.KAIHI_DB_PATH || path.join(DATA_DIR, "kaihi.db");

function getPostgresUrl(): string | null {
  const url =
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    "";
  return url.trim() || null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SqliteDb = any;

declare global {
  // eslint-disable-next-line no-var
  var __kaihiSqlite: SqliteDb | undefined;
  // eslint-disable-next-line no-var
  var __kaihiPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __kaihiPgInit: Promise<void> | undefined;
}

async function getPgPool(): Promise<Pool> {
  const url = getPostgresUrl();
  if (!url) {
    throw new Error("POSTGRES_URL_MISSING");
  }

  if (!global.__kaihiPgPool) {
    const isLocal =
      url.includes("localhost") ||
      url.includes("127.0.0.1") ||
      url.includes("sslmode=disable");

    global.__kaihiPgPool = new Pool({
      connectionString: url,
      max: 5,
      idleTimeoutMillis: 20_000,
      ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
    });
  }

  if (!global.__kaihiPgInit) {
    const pool = global.__kaihiPgPool;
    global.__kaihiPgInit = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS events (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          event_date TEXT NOT NULL DEFAULT '',
          event_time TEXT NOT NULL DEFAULT '',
          location TEXT NOT NULL DEFAULT '',
          location_url TEXT NOT NULL DEFAULT '',
          description TEXT NOT NULL DEFAULT '',
          theme TEXT NOT NULL DEFAULT 'default',
          cover_icon TEXT NOT NULL DEFAULT 'none',
          custom_cover TEXT NOT NULL DEFAULT '',
          hide_amounts INTEGER NOT NULL DEFAULT 0,
          section_order TEXT NOT NULL DEFAULT '',
          currency TEXT NOT NULL DEFAULT 'JPY',
          default_amount INTEGER NOT NULL DEFAULT 0,
          bank_info TEXT NOT NULL DEFAULT '',
          paypay_info TEXT NOT NULL DEFAULT '',
          payment_note TEXT NOT NULL DEFAULT '',
          line_url TEXT NOT NULL DEFAULT '',
          line_note TEXT NOT NULL DEFAULT '',
          pin_hash TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        ALTER TABLE events ADD COLUMN IF NOT EXISTS event_time TEXT NOT NULL DEFAULT '';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT '';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS location_url TEXT NOT NULL DEFAULT '';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS theme TEXT NOT NULL DEFAULT 'default';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS cover_icon TEXT NOT NULL DEFAULT 'none';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS custom_cover TEXT NOT NULL DEFAULT '';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS hide_amounts INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE events ADD COLUMN IF NOT EXISTS section_order TEXT NOT NULL DEFAULT '';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS line_url TEXT NOT NULL DEFAULT '';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS line_note TEXT NOT NULL DEFAULT '';

        CREATE TABLE IF NOT EXISTS members (
          id SERIAL PRIMARY KEY,
          event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          amount INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'unpaid',
          payment_method TEXT NOT NULL DEFAULT '',
          comment TEXT NOT NULL DEFAULT '',
          reported_at TEXT,
          confirmed_at TEXT,
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        ALTER TABLE events ADD COLUMN IF NOT EXISTS seating_plan TEXT NOT NULL DEFAULT '';
        ALTER TABLE events ADD COLUMN IF NOT EXISTS allow_self_check_in INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE events ADD COLUMN IF NOT EXISTS collect_gender INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE members ADD COLUMN IF NOT EXISTS attended INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE members ADD COLUMN IF NOT EXISTS gender TEXT NOT NULL DEFAULT '';

        CREATE INDEX IF NOT EXISTS idx_members_event_id ON members(event_id, sort_order, id);
      `);
    })().catch((err) => {
      global.__kaihiPgInit = undefined;
      throw err;
    });
  }

  await global.__kaihiPgInit;
  return global.__kaihiPgPool;
}

async function getSqliteDb(): Promise<SqliteDb> {
  if (process.env.VERCEL === "1") {
    throw new Error(
      "DATABASE_NOT_CONFIGURED: Please connect a Postgres database (e.g. Neon or Supabase) in Vercel Storage and set DATABASE_URL / POSTGRES_URL."
    );
  }

  if (global.__kaihiSqlite) {
    return global.__kaihiSqlite;
  }

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Dynamic import so Vercel Node runtimes using Postgres never load node:sqlite
  const sqliteModule = await import("node:sqlite");
  const db = new sqliteModule.DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      event_date TEXT NOT NULL DEFAULT '',
      event_time TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      location_url TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      theme TEXT NOT NULL DEFAULT 'default',
      cover_icon TEXT NOT NULL DEFAULT 'none',
      custom_cover TEXT NOT NULL DEFAULT '',
      hide_amounts INTEGER NOT NULL DEFAULT 0,
      section_order TEXT NOT NULL DEFAULT '',
      currency TEXT NOT NULL DEFAULT 'JPY',
      default_amount INTEGER NOT NULL DEFAULT 0,
      bank_info TEXT NOT NULL DEFAULT '',
      paypay_info TEXT NOT NULL DEFAULT '',
      payment_note TEXT NOT NULL DEFAULT '',
      line_url TEXT NOT NULL DEFAULT '',
      line_note TEXT NOT NULL DEFAULT '',
      pin_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT NOT NULL,
      name TEXT NOT NULL,
      amount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'unpaid',
      payment_method TEXT NOT NULL DEFAULT '',
      comment TEXT NOT NULL DEFAULT '',
      reported_at TEXT,
      confirmed_at TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_members_event_id ON members(event_id, sort_order, id);
  `);

  // Safe auto-migration for existing SQLite databases
  const cols = db.prepare("PRAGMA table_info(events)").all() as Array<{ name: string }>;
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has("event_time")) {
    db.exec("ALTER TABLE events ADD COLUMN event_time TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has("location")) {
    db.exec("ALTER TABLE events ADD COLUMN location TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has("location_url")) {
    db.exec("ALTER TABLE events ADD COLUMN location_url TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has("description")) {
    db.exec("ALTER TABLE events ADD COLUMN description TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has("theme")) {
    db.exec("ALTER TABLE events ADD COLUMN theme TEXT NOT NULL DEFAULT 'default'");
  }
  if (!colNames.has("cover_icon")) {
    db.exec("ALTER TABLE events ADD COLUMN cover_icon TEXT NOT NULL DEFAULT 'none'");
  }
  if (!colNames.has("custom_cover")) {
    db.exec("ALTER TABLE events ADD COLUMN custom_cover TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has("seating_plan")) {
    db.exec("ALTER TABLE events ADD COLUMN seating_plan TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has("allow_self_check_in")) {
    db.exec("ALTER TABLE events ADD COLUMN allow_self_check_in INTEGER NOT NULL DEFAULT 0");
  }
  if (!colNames.has("collect_gender")) {
    db.exec("ALTER TABLE events ADD COLUMN collect_gender INTEGER NOT NULL DEFAULT 0");
  }
  const memberCols = db.prepare("PRAGMA table_info(members)").all();
  if (!memberCols.some(col => col.name === "attended")) {
    db.exec("ALTER TABLE members ADD COLUMN attended INTEGER NOT NULL DEFAULT 0");
  }
  if (!memberCols.some(col => col.name === "gender")) {
    db.exec("ALTER TABLE members ADD COLUMN gender TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has("hide_amounts")) {
    db.exec("ALTER TABLE events ADD COLUMN hide_amounts INTEGER NOT NULL DEFAULT 0");
  }
  if (!colNames.has("section_order")) {
    db.exec("ALTER TABLE events ADD COLUMN section_order TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has("line_url")) {
    db.exec("ALTER TABLE events ADD COLUMN line_url TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has("line_note")) {
    db.exec("ALTER TABLE events ADD COLUMN line_note TEXT NOT NULL DEFAULT ''");
  }

  global.__kaihiSqlite = db;
  return db;
}

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function generateEventSlug(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let result = "";
  for (let i = 0; i < length; i++) {
    result += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return result;
}

export interface RawEventRow {
  seating_plan: string;
  id: string;
  title: string;
  event_date: string;
  event_time: string;
  location: string;
  location_url: string;
  description: string;
  theme: string;
  cover_icon: string;
  custom_cover: string;
  allow_self_check_in: number;
  collect_gender: number;
  hide_amounts: number;
  section_order: string;
  currency: string;
  default_amount: number;
  bank_info: string;
  paypay_info: string;
  payment_note: string;
  line_url: string;
  line_note: string;
  pin_hash: string;
  created_at: string;
  updated_at: string;
}

interface RawMemberRow {
  id: number;
  event_id: string;
  attended: number;
  gender: Gender;
  name: string;
  amount: number;
  status: string;
  payment_method: string;
  comment: string;
  reported_at: string | null;
  confirmed_at: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

function mapMember(row: RawMemberRow): MemberDTO {
  return {
    id: Number(row.id),
    eventId: row.event_id,
    attended: Boolean(row.attended),
    gender: row.gender,
    name: row.name,
    amount: Number(row.amount),
    status: row.status as PaymentStatus,
    paymentMethod: (row.payment_method || "") as PaymentMethod,
    comment: row.comment || "",
    reportedAt: row.reported_at,
    confirmedAt: row.confirmed_at,
    sortOrder: Number(row.sort_order),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function computeSummary(members: MemberDTO[]): EventSummary {
  let totalAmount = 0;
  let confirmedAmount = 0;
  let reportedAmount = 0;
  let unpaidAmount = 0;
  let confirmedCount = 0;
  let reportedCount = 0;
  let unpaidCount = 0;

  for (const m of members) {
    totalAmount += m.amount;
    if (m.status === "confirmed") {
      confirmedAmount += m.amount;
      confirmedCount += 1;
    } else if (m.status === "reported") {
      reportedAmount += m.amount;
      reportedCount += 1;
    } else {
      unpaidAmount += m.amount;
      unpaidCount += 1;
    }
  }

  return {
    totalAmount,
    confirmedAmount,
    reportedAmount,
    unpaidAmount,
    totalCount: members.length,
    confirmedCount,
    reportedCount,
    unpaidCount,
  };
}

export async function getRawEventById(
  eventId: string
): Promise<RawEventRow | null> {
  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const res = await pool.query<RawEventRow>(
      "SELECT * FROM events WHERE id = $1",
      [eventId]
    );
    return res.rows[0] ?? null;
  }

  const db = await getSqliteDb();
  const row = db
    .prepare("SELECT * FROM events WHERE id = ?")
    .get(eventId) as RawEventRow | undefined;
  return row ?? null;
}

export async function getEventDTO(
  eventId: string,
  isOrganizer: boolean
): Promise<EventDTO | null> {
  const raw = await getRawEventById(eventId);
  if (!raw) return null;

  let memberRows: RawMemberRow[];
  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const res = await pool.query<RawMemberRow>(
      "SELECT * FROM members WHERE event_id = $1 ORDER BY sort_order ASC, id ASC",
      [eventId]
    );
    memberRows = res.rows;
  } else {
    const db = await getSqliteDb();
    memberRows = db
      .prepare(
        "SELECT * FROM members WHERE event_id = ? ORDER BY sort_order ASC, id ASC"
      )
      .all(eventId) as unknown as RawMemberRow[];
  }

  const allowSelfCheckIn = Boolean(Number(raw.allow_self_check_in));
  const collectGender = Boolean(Number(raw.collect_gender));
  const members = memberRows.map(row => {
    const member = mapMember(row);
    if (!isOrganizer && !allowSelfCheckIn) delete member.attended;
    if (!isOrganizer || !collectGender) delete member.gender;
    return member;
  });

  return {
    id: raw.id,
    title: raw.title,
    eventDate: raw.event_date,
    eventTime: raw.event_time || "",
    location: raw.location || "",
    locationUrl: raw.location_url || "",
    description: raw.description || "",
    theme: (raw.theme || "default") as EventTheme,
    coverIcon: (raw.cover_icon || "none") as EventCoverId,
    customCover: raw.custom_cover || "",
    allowSelfCheckIn,
    collectGender,
    hideAmounts: Boolean(Number(raw.hide_amounts || 0)),
    sectionOrder: normalizeSectionOrder(raw.section_order),
    currency: (raw.currency || "JPY") as CurrencyCode,
    defaultAmount: Number(raw.default_amount),
    bankInfo: raw.bank_info,
    paypayInfo: raw.paypay_info,
    paymentNote: raw.payment_note,
    lineUrl: raw.line_url || "",
    lineNote: raw.line_note || "",
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    isOrganizer,
    members,
    summary: computeSummary(members),
  };
}

export interface CreateEventInput {
  title: string;
  eventDate: string;
  eventTime: string;
  location: string;
  locationUrl: string;
  description: string;
  theme: EventTheme;
  coverIcon: EventCoverId;
  customCover: string;
  allowSelfCheckIn: boolean;
  collectGender: boolean;
  hideAmounts: boolean;
  sectionOrder: EventSectionKey[];
  currency: CurrencyCode;
  defaultAmount: number;
  bankInfo: string;
  paypayInfo: string;
  paymentNote: string;
  lineUrl: string;
  lineNote: string;
  pinHash: string;
  members: Array<{ gender: Gender; name: string; amount: number }>;
}

export async function createEvent(input: CreateEventInput): Promise<string> {
  const now = new Date().toISOString();
  const sectionOrderJson = JSON.stringify(normalizeSectionOrder(input.sectionOrder));
  const hideAmountsInt = input.hideAmounts ? 1 : 0;

  let slug = generateEventSlug(8);
  while (await getRawEventById(slug)) {
    slug = generateEventSlug(8);
  }

  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `INSERT INTO events (
          id, title, event_date, event_time, location, location_url, description,
          theme, cover_icon, custom_cover, hide_amounts, section_order,
          currency, default_amount, bank_info, paypay_info, payment_note,
          line_url, line_note, pin_hash, created_at, updated_at, collect_gender, allow_self_check_in
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)`,
        [
          slug,
          input.title,
          input.eventDate,
          input.eventTime,
          input.location,
          input.locationUrl,
          input.description,
          input.theme,
          input.coverIcon,
          input.customCover,
          hideAmountsInt,
          sectionOrderJson,
          input.currency,
          input.defaultAmount,
          input.bankInfo,
          input.paypayInfo,
          input.paymentNote,
          input.lineUrl,
          input.lineNote,
          input.pinHash,
          now,
          now,
          input.collectGender ? 1 : 0,
          input.allowSelfCheckIn ? 1 : 0,
        ]
      );

      for (let i = 0; i < input.members.length; i++) {
        const m = input.members[i];
        await client.query(
          `INSERT INTO members (
            event_id, name, amount, status, payment_method, comment,
            sort_order, created_at, updated_at, gender
          ) VALUES ($1, $2, $3, 'unpaid', '', '', $4, $5, $6, $7)`,
          [slug, m.name, m.amount, i, now, now, m.gender]
        );
      }

      await client.query("COMMIT");
      return slug;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  const db = await getSqliteDb();
  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO events (
        id, title, event_date, event_time, location, location_url, description,
        theme, cover_icon, custom_cover, hide_amounts, section_order,
        currency, default_amount, bank_info, paypay_info, payment_note,
        line_url, line_note, pin_hash, created_at, updated_at, collect_gender, allow_self_check_in
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      slug,
      input.title,
      input.eventDate,
      input.eventTime,
      input.location,
      input.locationUrl,
      input.description,
      input.theme,
      input.coverIcon,
      input.customCover,
      hideAmountsInt,
      sectionOrderJson,
      input.currency,
      input.defaultAmount,
      input.bankInfo,
      input.paypayInfo,
      input.paymentNote,
      input.lineUrl,
      input.lineNote,
      input.pinHash,
      now,
      now,
      input.collectGender ? 1 : 0,
      input.allowSelfCheckIn ? 1 : 0
    );

    const insertMember = db.prepare(
      `INSERT INTO members (
        event_id, name, amount, status, payment_method, comment,
        sort_order, created_at, updated_at, gender
      ) VALUES (?, ?, ?, 'unpaid', '', '', ?, ?, ?, ?)`
    );

    input.members.forEach((m, index) => {
      insertMember.run(slug, m.name, m.amount, index, now, now, m.gender);
    });

    db.exec("COMMIT");
    return slug;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export async function updateEventDetails(
  eventId: string,
  updates: {
    title?: string;
    eventDate?: string;
    eventTime?: string;
    location?: string;
    locationUrl?: string;
    description?: string;
    theme?: EventTheme;
    coverIcon?: EventCoverId;
    customCover?: string;
    allowSelfCheckIn?: boolean;
    collectGender?: boolean;
    hideAmounts?: boolean;
    sectionOrder?: EventSectionKey[];
    currency?: CurrencyCode;
    defaultAmount?: number;
    bankInfo?: string;
    paypayInfo?: string;
    paymentNote?: string;
    lineUrl?: string;
    lineNote?: string;
  }
): Promise<void> {
  const existing = await getRawEventById(eventId);
  if (!existing) return;

  const now = new Date().toISOString();
  const nextTitle = updates.title ?? existing.title;
  const nextDate = updates.eventDate ?? existing.event_date;
  const nextTime = updates.eventTime ?? (existing.event_time || "");
  const nextLocation = updates.location ?? (existing.location || "");
  const nextLocationUrl = updates.locationUrl ?? (existing.location_url || "");
  const nextDesc = updates.description ?? (existing.description || "");
  const nextTheme = updates.theme ?? (existing.theme || "default");
  const nextCover = updates.coverIcon ?? (existing.cover_icon || "none");
  const nextCustomCover =
    updates.customCover !== undefined
      ? updates.customCover
      : existing.custom_cover || "";
  const nextHideAmounts =
    updates.hideAmounts !== undefined
      ? updates.hideAmounts
        ? 1
        : 0
      : Number(existing.hide_amounts || 0);
  const nextSectionOrder =
    updates.sectionOrder !== undefined
      ? JSON.stringify(normalizeSectionOrder(updates.sectionOrder))
      : existing.section_order || "";
  const nextCurrency = updates.currency ?? existing.currency;
  const nextAmount = updates.defaultAmount ?? Number(existing.default_amount);
  const nextBank = updates.bankInfo ?? existing.bank_info;
  const nextPaypay = updates.paypayInfo ?? existing.paypay_info;
  const nextNote = updates.paymentNote ?? existing.payment_note;
  const nextLineUrl = updates.lineUrl ?? (existing.line_url || "");
  const nextLineNote = updates.lineNote ?? (existing.line_note || "");

  if (getPostgresUrl()) {
    const pool = await getPgPool();
    await pool.query(
      `UPDATE events
       SET title = $1, event_date = $2, event_time = $3, location = $4,
           location_url = $5, description = $6, theme = $7, cover_icon = $8,
           custom_cover = $9, hide_amounts = $10, section_order = $11, currency = $12,
           default_amount = $13, bank_info = $14, paypay_info = $15,
           payment_note = $16, line_url = $17, line_note = $18, updated_at = $19, collect_gender = $21, allow_self_check_in = $22
       WHERE id = $20`,
      [
        nextTitle,
        nextDate,
        nextTime,
        nextLocation,
        nextLocationUrl,
        nextDesc,
        nextTheme,
        nextCover,
        nextCustomCover,
        nextHideAmounts,
        nextSectionOrder,
        nextCurrency,
        nextAmount,
        nextBank,
        nextPaypay,
        nextNote,
        nextLineUrl,
        nextLineNote,
        now,
        eventId,
        Number(updates.collectGender ?? existing.collect_gender),
        Number(updates.allowSelfCheckIn ?? existing.allow_self_check_in),
      ]
    );
    return;
  }

  const db = await getSqliteDb();
  db.prepare(
    `UPDATE events
     SET title = ?, event_date = ?, event_time = ?, location = ?,
         location_url = ?, description = ?, theme = ?, cover_icon = ?,
         custom_cover = ?, hide_amounts = ?, section_order = ?, currency = ?,
         default_amount = ?, bank_info = ?, paypay_info = ?,
         payment_note = ?, line_url = ?, line_note = ?, updated_at = ?, collect_gender = ?, allow_self_check_in = ?
     WHERE id = ?`
  ).run(
    nextTitle,
    nextDate,
    nextTime,
    nextLocation,
    nextLocationUrl,
    nextDesc,
    nextTheme,
    nextCover,
    nextCustomCover,
    nextHideAmounts,
    nextSectionOrder,
    nextCurrency,
    nextAmount,
    nextBank,
    nextPaypay,
    nextNote,
    nextLineUrl,
    nextLineNote,
    now,
    Number(updates.collectGender ?? existing.collect_gender),
    Number(updates.allowSelfCheckIn ?? existing.allow_self_check_in),
    eventId
  );
}

/** Permanently deletes an event, its uploaded custom_cover data, and all members (CASCADE). */
export async function deleteEventById(eventId: string): Promise<boolean> {
  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const res = await pool.query("DELETE FROM events WHERE id = $1", [eventId]);
    return (res.rowCount ?? 0) > 0;
  }

  const db = await getSqliteDb();
  const result = db.prepare("DELETE FROM events WHERE id = ?").run(eventId);
  return Number(result.changes) > 0;
}

export async function getMemberById(
  eventId: string,
  memberId: number
): Promise<MemberDTO | null> {
  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const res = await pool.query<RawMemberRow>(
      "SELECT * FROM members WHERE event_id = $1 AND id = $2",
      [eventId, memberId]
    );
    return res.rows[0] ? mapMember(res.rows[0]) : null;
  }

  const db = await getSqliteDb();
  const row = db
    .prepare("SELECT * FROM members WHERE event_id = ? AND id = ?")
    .get(eventId, memberId) as RawMemberRow | undefined;
  return row ? mapMember(row) : null;
}

export async function addMember(
  eventId: string,
  name: string,
  amount: number,
  gender: Gender = ""
): Promise<MemberDTO> {
  const now = new Date().toISOString();

  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const maxRes = await pool.query<{ maxorder: number }>(
      "SELECT COALESCE(MAX(sort_order), -1) AS maxorder FROM members WHERE event_id = $1",
      [eventId]
    );
    const nextOrder = Number(maxRes.rows[0]?.maxorder ?? -1) + 1;
    const res = await pool.query<RawMemberRow>(
      `INSERT INTO members (
        event_id, name, amount, status, payment_method, comment,
        sort_order, created_at, updated_at, gender
      ) VALUES ($1, $2, $3, 'unpaid', '', '', $4, $5, $6, $7)
      RETURNING *`,
      [eventId, name, amount, nextOrder, now, now, gender]
    );
    return mapMember(res.rows[0]);
  }

  const db = await getSqliteDb();
  const maxRow = db
    .prepare(
      "SELECT COALESCE(MAX(sort_order), -1) as maxOrder FROM members WHERE event_id = ?"
    )
    .get(eventId) as { maxOrder: number };

  const result = db
    .prepare(
      `INSERT INTO members (
        event_id, name, amount, status, payment_method, comment,
        sort_order, created_at, updated_at, gender
      ) VALUES (?, ?, ?, 'unpaid', '', '', ?, ?, ?, ?)`
    )
    .run(eventId, name, amount, maxRow.maxOrder + 1, now, now, gender);

  return (await getMemberById(eventId, Number(result.lastInsertRowid)))!;
}

export async function registerSelfMember(
  eventId: string,
  input: {
    gender: Gender;
    name: string;
    amount: number;
    status: "unpaid" | "reported";
    paymentMethod: PaymentMethod;
    comment: string;
  }
): Promise<MemberDTO> {
  const now = new Date().toISOString();
  const reportedAt = input.status === "reported" ? now : null;
  const paymentMethod = input.status === "reported" ? input.paymentMethod : "";
  const comment = input.comment;

  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const maxRes = await pool.query<{ maxorder: number }>(
      "SELECT COALESCE(MAX(sort_order), -1) AS maxorder FROM members WHERE event_id = $1",
      [eventId]
    );
    const nextOrder = Number(maxRes.rows[0]?.maxorder ?? -1) + 1;
    const res = await pool.query<RawMemberRow>(
      `INSERT INTO members (
        event_id, name, amount, status, payment_method, comment,
        reported_at, sort_order, created_at, updated_at, gender
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        eventId,
        input.name,
        input.amount,
        input.status,
        paymentMethod,
        comment,
        reportedAt,
        nextOrder,
        now,
        now,
        input.gender,
      ]
    );
    return mapMember(res.rows[0]);
  }

  const db = await getSqliteDb();
  const maxRow = db
    .prepare(
      "SELECT COALESCE(MAX(sort_order), -1) as maxOrder FROM members WHERE event_id = ?"
    )
    .get(eventId) as { maxOrder: number };

  const result = db
    .prepare(
      `INSERT INTO members (
        event_id, name, amount, status, payment_method, comment,
        reported_at, sort_order, created_at, updated_at, gender
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      eventId,
      input.name,
      input.amount,
      input.status,
      paymentMethod,
      comment,
      reportedAt,
      maxRow.maxOrder + 1,
      now,
      now,
      input.gender
    );

  return (await getMemberById(eventId, Number(result.lastInsertRowid)))!;
}

export async function reportMemberPayment(
  eventId: string,
  memberId: number,
  paymentMethod: PaymentMethod,
  comment: string
): Promise<MemberDTO | null> {
  const member = await getMemberById(eventId, memberId);
  if (!member) return null;
  if (member.status === "confirmed") {
    return member;
  }
  const now = new Date().toISOString();

  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const res = await pool.query<RawMemberRow>(
      `UPDATE members
       SET status = 'reported', payment_method = $1, comment = $2,
           reported_at = COALESCE(reported_at, $3), updated_at = $4
       WHERE event_id = $5 AND id = $6
       RETURNING *`,
      [paymentMethod, comment, now, now, eventId, memberId]
    );
    return res.rows[0] ? mapMember(res.rows[0]) : null;
  }

  const db = await getSqliteDb();
  db.prepare(
    `UPDATE members
     SET status = 'reported', payment_method = ?, comment = ?,
         reported_at = COALESCE(reported_at, ?), updated_at = ?
     WHERE event_id = ? AND id = ?`
  ).run(paymentMethod, comment, now, now, eventId, memberId);

  return getMemberById(eventId, memberId);
}

export async function cancelMemberReport(
  eventId: string,
  memberId: number
): Promise<MemberDTO | null> {
  const member = await getMemberById(eventId, memberId);
  if (!member) return null;
  if (member.status !== "reported") {
    return member;
  }
  const now = new Date().toISOString();

  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const res = await pool.query<RawMemberRow>(
      `UPDATE members
       SET status = 'unpaid', payment_method = '', comment = '',
           reported_at = NULL, updated_at = $1
       WHERE event_id = $2 AND id = $3
       RETURNING *`,
      [now, eventId, memberId]
    );
    return res.rows[0] ? mapMember(res.rows[0]) : null;
  }

  const db = await getSqliteDb();
  db.prepare(
    `UPDATE members
     SET status = 'unpaid', payment_method = '', comment = '',
         reported_at = NULL, updated_at = ?
     WHERE event_id = ? AND id = ?`
  ).run(now, eventId, memberId);

  return getMemberById(eventId, memberId);
}
// Check the setting in the write itself so a stale page cannot bypass a disabled switch.
export async function checkInParticipant(eventId: string, memberId: number) {
  const sql = `UPDATE members SET attended = 1, updated_at = ?
    WHERE event_id = ? AND id = ? AND attended = 0
    AND EXISTS (SELECT 1 FROM events WHERE id = members.event_id AND allow_self_check_in = 1)`;
  const params = [new Date().toISOString(), eventId, memberId];
  if (getPostgresUrl()) {
    const pool = await getPgPool();
    let index = 0;
    await pool.query(sql.replace(/\?/g, () => "$" + ++index), params);
  } else {
    const db = await getSqliteDb();
    db.prepare(sql).run(...params);
  }
}


export async function updateMemberByOrganizer(
  eventId: string,
  memberId: number,
  updates: {
    attended?: boolean;
    gender?: Gender;
    name?: string;
    amount?: number;
    status?: PaymentStatus;
    paymentMethod?: PaymentMethod;
    comment?: string;
  }
): Promise<MemberDTO | null> {
  // Quick edits must not overwrite payment changes made by another client.
  if (Object.keys(updates).length === 1 &&
      (updates.attended !== undefined || updates.gender !== undefined)) {
    const column = updates.attended !== undefined ? "attended" : "gender";
    const value = updates.attended !== undefined ? Number(updates.attended) : updates.gender!;
    const now = new Date().toISOString();
    if (getPostgresUrl()) {
      const pool = await getPgPool();
      const result = await pool.query<RawMemberRow>(
        `UPDATE members SET ${column} = $1, updated_at = $2 WHERE event_id = $3 AND id = $4 RETURNING *`,
        [value, now, eventId, memberId]
      );
      return result.rows[0] ? mapMember(result.rows[0]) : null;
    }
    const db = await getSqliteDb();
    const row = db.prepare(
      `UPDATE members SET ${column} = ?, updated_at = ? WHERE event_id = ? AND id = ? RETURNING *`
    ).get(value, now, eventId, memberId) as RawMemberRow | undefined;
    return row ? mapMember(row) : null;
  }

  const existing = await getMemberById(eventId, memberId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextStatus = updates.status ?? existing.status;

  let reportedAt = existing.reportedAt;
  let confirmedAt = existing.confirmedAt;

  if (nextStatus === "confirmed") {
    confirmedAt = existing.confirmedAt ?? now;
  } else if (nextStatus === "reported") {
    reportedAt = existing.reportedAt ?? now;
    confirmedAt = null;
  } else if (nextStatus === "unpaid") {
    reportedAt = null;
    confirmedAt = null;
  }

  const nextName = updates.name ?? existing.name;
  const nextAmount = updates.amount ?? existing.amount;
  const nextMethod = updates.paymentMethod ?? existing.paymentMethod;
  const nextComment = updates.comment ?? existing.comment;

  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const res = await pool.query<RawMemberRow>(
      `UPDATE members
       SET name = $1, amount = $2, status = $3, payment_method = $4, comment = $5,
           reported_at = $6, confirmed_at = $7, updated_at = $8, gender = $11
       WHERE event_id = $9 AND id = $10
       RETURNING *`,
      [
        nextName,
        nextAmount,
        nextStatus,
        nextMethod,
        nextComment,
        reportedAt,
        confirmedAt,
        now,
        eventId,
        memberId,
        updates.gender ?? existing.gender ?? "",
      ]
    );
    return res.rows[0] ? mapMember(res.rows[0]) : null;
  }

  const db = await getSqliteDb();
  db.prepare(
    `UPDATE members
     SET name = ?, amount = ?, status = ?, payment_method = ?, comment = ?,
         reported_at = ?, confirmed_at = ?, updated_at = ?, gender = ?
     WHERE event_id = ? AND id = ?`
  ).run(
    nextName,
    nextAmount,
    nextStatus,
    nextMethod,
    nextComment,
    reportedAt,
    confirmedAt,
    now,
    updates.gender ?? existing.gender ?? "",
    eventId,
    memberId
  );

  return getMemberById(eventId, memberId);
}

export async function deleteMember(
  eventId: string,
  memberId: number
): Promise<boolean> {
  if (getPostgresUrl()) {
    const pool = await getPgPool();
    const res = await pool.query(
      "DELETE FROM members WHERE event_id = $1 AND id = $2",
      [eventId, memberId]
    );
    return (res.rowCount ?? 0) > 0;
  }

  const db = await getSqliteDb();
  const result = db
    .prepare("DELETE FROM members WHERE event_id = ? AND id = ?")
    .run(eventId, memberId);
  return Number(result.changes) > 0;
}

export async function saveSeating(id: string, json: string) {
  if (getPostgresUrl()) {
    const pool = await getPgPool();
    await pool.query("UPDATE events SET seating_plan = $1 WHERE id = $2", [json,id]);
  } else {
    const db = await getSqliteDb();
    db.prepare("UPDATE events SET seating_plan = ? WHERE id = ?").run(json,id);
  }
}
