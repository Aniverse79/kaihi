import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";

const DATA_DIR = process.env.KAIHI_DATA_DIR || path.join(process.cwd(), "data");
const SECRET_FILE = path.join(DATA_DIR, ".session_secret");

let cachedSecret: string | null = null;

function getSessionSecret(): string {
  if (process.env.KAIHI_SESSION_SECRET) {
    return process.env.KAIHI_SESSION_SECRET;
  }
  if (cachedSecret) {
    return cachedSecret;
  }

  // On serverless platforms (e.g. Vercel), derive a stable secret from DB URL
  // so organizer sessions stay valid across cold starts without extra config.
  const dbUrl =
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL;
  if (dbUrl) {
    cachedSecret = crypto
      .createHash("sha256")
      .update(`kaihi-session-v1:${dbUrl}`)
      .digest("hex");
    return cachedSecret;
  }

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(SECRET_FILE)) {
      const fromFile = fs.readFileSync(SECRET_FILE, "utf8").trim();
      if (fromFile.length >= 32) {
        cachedSecret = fromFile;
        return cachedSecret;
      }
    }
    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
    cachedSecret = generated;
    return generated;
  } catch {
    // Fallback if filesystem is read-only
    cachedSecret = crypto.randomBytes(32).toString("hex");
    return cachedSecret;
  }
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(pin, salt, 32);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function getCookieName(eventId: string): string {
  return `kaihi_org_${eventId}`;
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) {
    return proto.split(",")[0].trim().toLowerCase() === "https";
  }
  return request.url.startsWith("https://");
}

export function createOrganizerToken(eventId: string, pinHash: string): string {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days
  const pinSig = pinHash.slice(0, 12);
  const payload = `${eventId}.${exp}.${pinSig}`;
  const hmac = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${hmac}`;
}

export function verifyOrganizerToken(
  token: string | undefined,
  eventId: string,
  pinHash: string
): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 4) return false;
  const [tokenEventId, expStr, pinSig, sig] = parts;
  if (tokenEventId !== eventId) return false;
  if (pinSig !== pinHash.slice(0, 12)) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  const payload = `${tokenEventId}.${expStr}.${pinSig}`;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
  const sigBuf = Buffer.from(sig, "hex");
  const expBuf = Buffer.from(expected, "hex");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function isOrganizerAuthenticated(
  eventId: string,
  pinHash: string
): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(getCookieName(eventId))?.value;
  return verifyOrganizerToken(token, eventId, pinHash);
}

// Simple in-memory rate limiter for PIN attempts
const pinAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkPinRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = pinAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    return true;
  }
  return entry.count < 10;
}

export function recordFailedPinAttempt(key: string): void {
  const now = Date.now();
  const entry = pinAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    pinAttempts.set(key, { count: 1, resetAt: now + 5 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

export function clearPinAttempts(key: string): void {
  pinAttempts.delete(key);
}
