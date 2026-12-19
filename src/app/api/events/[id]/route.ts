import { NextResponse } from "next/server";
import { getCookieName, isOrganizerAuthenticated } from "@/lib/auth";
import {
  deleteEventById,
  getEventDTO,
  getRawEventById,
  normalizeSectionOrder,
  updateEventDetails,
} from "@/lib/db";
import type { CurrencyCode, EventCoverId, EventTheme } from "@/lib/types";

const MAX_CUSTOM_COVER_LENGTH = 700_000;

function sanitizeCustomCover(raw: unknown): string {
  const str = String(raw ?? "").trim();
  if (!str) return "";
  if (str.length > MAX_CUSTOM_COVER_LENGTH) {
    throw new Error("IMAGE_TOO_LARGE");
  }
  if (!/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(str)) {
    throw new Error("INVALID_IMAGE");
  }
  return str;
}

const VALID_CURRENCIES = new Set<CurrencyCode>(["JPY", "KRW", "USD"]);
const VALID_THEMES = new Set<EventTheme>([
  "default",
  "sakura",
  "ocean",
  "sunset",
  "lavender",
  "sparkle",
]);
const VALID_COVERS = new Set<EventCoverId>([
  "none",
  "bonenkai",
  "dinner",
  "cafe",
  "bbq",
  "birthday",
  "trip",
]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const raw = await getRawEventById(id);
    if (!raw) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    const isOrganizer = await isOrganizerAuthenticated(id, raw.pin_hash);
    const event = await getEventDTO(id, isOrganizer);
    return NextResponse.json({ event });
  } catch (err) {
    console.error("GET /api/events/[id] error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const raw = await getRawEventById(id);
    if (!raw) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    const isOrganizer = await isOrganizerAuthenticated(id, raw.pin_hash);
    if (!isOrganizer) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await request.json();
    const updates: Parameters<typeof updateEventDetails>[1] = {};

    if (body.title !== undefined) {
      const title = String(body.title).trim().slice(0, 120);
      if (!title) {
        return NextResponse.json({ error: "TITLE_REQUIRED" }, { status: 400 });
      }
      updates.title = title;
    }
    if (body.eventDate !== undefined) {
      updates.eventDate = String(body.eventDate).trim().slice(0, 40);
    }
    if (body.eventTime !== undefined) {
      updates.eventTime = String(body.eventTime).trim().slice(0, 60);
    }
    if (body.location !== undefined) {
      updates.location = String(body.location).trim().slice(0, 200);
    }
    if (body.locationUrl !== undefined) {
      updates.locationUrl = String(body.locationUrl).trim().slice(0, 500);
    }
    if (body.description !== undefined) {
      updates.description = String(body.description).trim().slice(0, 1000);
    }
    if (body.theme !== undefined) {
      const th = String(body.theme).toLowerCase() as EventTheme;
      if (VALID_THEMES.has(th)) updates.theme = th;
    }
    if (body.coverIcon !== undefined) {
      const cv = String(body.coverIcon).toLowerCase() as EventCoverId;
      if (VALID_COVERS.has(cv)) updates.coverIcon = cv;
    }
    if (body.customCover !== undefined) {
      try {
        updates.customCover = sanitizeCustomCover(body.customCover);
      } catch (e) {
        const code = e instanceof Error ? e.message : "INVALID_IMAGE";
        return NextResponse.json({ error: code }, { status: 400 });
      }
    }
    if (typeof body.allowSelfCheckIn === "boolean") updates.allowSelfCheckIn = body.allowSelfCheckIn;
    if (typeof body.collectGender === "boolean") updates.collectGender = body.collectGender;
    if (body.hideAmounts !== undefined) {
      updates.hideAmounts = Boolean(body.hideAmounts);
    }
    if (body.sectionOrder !== undefined) {
      updates.sectionOrder = normalizeSectionOrder(body.sectionOrder);
    }
    if (body.currency !== undefined) {
      const c = String(body.currency).toUpperCase() as CurrencyCode;
      if (VALID_CURRENCIES.has(c)) updates.currency = c;
    }
    if (body.defaultAmount !== undefined) {
      updates.defaultAmount = Math.max(0, Math.round(Number(body.defaultAmount) || 0));
    }
    if (body.bankInfo !== undefined) {
      updates.bankInfo = String(body.bankInfo).trim().slice(0, 1000);
    }
    if (body.paypayInfo !== undefined) {
      updates.paypayInfo = String(body.paypayInfo).trim().slice(0, 500);
    }
    if (body.paymentNote !== undefined) {
      updates.paymentNote = String(body.paymentNote).trim().slice(0, 1000);
    }
    if (body.lineUrl !== undefined) {
      updates.lineUrl = String(body.lineUrl).trim().slice(0, 500);
    }
    if (body.lineNote !== undefined) {
      updates.lineNote = String(body.lineNote).trim().slice(0, 300);
    }

    await updateEventDetails(id, updates);
    const event = await getEventDTO(id, true);
    return NextResponse.json({ event });
  } catch (err) {
    console.error("PATCH /api/events/[id] error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const raw = await getRawEventById(id);
    if (!raw) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    const isOrganizer = await isOrganizerAuthenticated(id, raw.pin_hash);
    if (!isOrganizer) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    await deleteEventById(id);
    const response = NextResponse.json({ deleted: true });
    response.cookies.delete(getCookieName(id));
    return response;
  } catch (err) {
    console.error("DELETE /api/events/[id] error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
