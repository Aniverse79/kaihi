import { parseGender } from "@/lib/types";
import { NextResponse } from "next/server";
import {
  createOrganizerToken,
  getCookieName,
  hashPin,
  isHttpsRequest,
  isValidPin,
} from "@/lib/auth";
import { createEvent, getEventDTO, normalizeSectionOrder } from "@/lib/db";
import type { CurrencyCode, EventCoverId, EventTheme } from "@/lib/types";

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

const MAX_CUSTOM_COVER_LENGTH = 700_000; // ~500KB decoded image max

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

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const title = String(body.title ?? "").trim().slice(0, 120);
    const eventDate = String(body.eventDate ?? "").trim().slice(0, 40);
    const eventTime = String(body.eventTime ?? "").trim().slice(0, 60);
    const location = String(body.location ?? "").trim().slice(0, 200);
    const locationUrl = String(body.locationUrl ?? "").trim().slice(0, 500);
    const description = String(body.description ?? "").trim().slice(0, 1000);
    const themeRaw = String(body.theme ?? "default").toLowerCase() as EventTheme;
    const theme: EventTheme = VALID_THEMES.has(themeRaw) ? themeRaw : "default";
    const coverRaw = String(body.coverIcon ?? "none").toLowerCase() as EventCoverId;
    const coverIcon: EventCoverId = VALID_COVERS.has(coverRaw) ? coverRaw : "none";
    let customCover = "";
    try {
      customCover = sanitizeCustomCover(body.customCover);
    } catch (e) {
      const code = e instanceof Error ? e.message : "INVALID_IMAGE";
      return NextResponse.json({ error: code }, { status: 400 });
    }
    const collectGender = body.collectGender === true;
    const hideAmounts = Boolean(body.hideAmounts);
    const sectionOrder = normalizeSectionOrder(body.sectionOrder);
    const currencyRaw = String(body.currency ?? "JPY").toUpperCase() as CurrencyCode;
    const currency: CurrencyCode = VALID_CURRENCIES.has(currencyRaw)
      ? currencyRaw
      : "JPY";
    const defaultAmount = Math.max(0, Math.round(Number(body.defaultAmount) || 0));
    const bankInfo = String(body.bankInfo ?? "").trim().slice(0, 1000);
    const paypayInfo = String(body.paypayInfo ?? "").trim().slice(0, 500);
    const paymentNote = String(body.paymentNote ?? "").trim().slice(0, 1000);
    const lineUrl = String(body.lineUrl ?? "").trim().slice(0, 500);
    const lineNote = String(body.lineNote ?? "").trim().slice(0, 300);
    const pin = String(body.pin ?? "").trim();

    if (!title) {
      return NextResponse.json(
        { error: "TITLE_REQUIRED" },
        { status: 400 }
      );
    }

    if (!isValidPin(pin)) {
      return NextResponse.json(
        { error: "INVALID_PIN" },
        { status: 400 }
      );
    }

    const rawMembers = Array.isArray(body.members) ? body.members : [];
    const members = rawMembers
      .map((m: { gender?: unknown; name?: unknown; amount?: unknown }) => ({
        gender: parseGender(collectGender && m?.gender),
        name: String(m?.name ?? "").trim().slice(0, 60),
        amount: Math.max(
          0,
          Math.round(
            m?.amount !== undefined && m?.amount !== ""
              ? Number(m.amount)
              : defaultAmount
          ) || 0
        ),
      }))
      .filter((m: { name: string }) => m.name.length > 0);

    const pinHash = hashPin(pin);
    const slug = await createEvent({
      title,
      eventDate,
      eventTime,
      location,
      locationUrl,
      description,
      theme,
      coverIcon,
      customCover,
      allowSelfCheckIn: body.allowSelfCheckIn === true,
      collectGender,
      hideAmounts,
      sectionOrder,
      currency,
      defaultAmount,
      bankInfo,
      paypayInfo,
      paymentNote,
      lineUrl,
      lineNote,
      pinHash,
      members,
    });

    const event = await getEventDTO(slug, true);
    const response = NextResponse.json({ event }, { status: 201 });
    const token = createOrganizerToken(slug, pinHash);

    response.cookies.set(getCookieName(slug), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttpsRequest(request),
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (err) {
    console.error("POST /api/events error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
