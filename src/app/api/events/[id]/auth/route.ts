import { NextResponse } from "next/server";
import {
  checkPinRateLimit,
  clearPinAttempts,
  createOrganizerToken,
  getCookieName,
  isHttpsRequest,
  isValidPin,
  recordFailedPinAttempt,
  verifyPin,
} from "@/lib/auth";
import { getEventDTO, getRawEventById } from "@/lib/db";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const raw = await getRawEventById(id);
    if (!raw) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rateKey = `${id}:${ip}`;
    if (!checkPinRateLimit(rateKey)) {
      return NextResponse.json({ error: "TOO_MANY_ATTEMPTS" }, { status: 429 });
    }

    const body = await request.json();
    const pin = String(body.pin ?? "").trim();

    if (!isValidPin(pin) || !verifyPin(pin, raw.pin_hash)) {
      recordFailedPinAttempt(rateKey);
      return NextResponse.json({ error: "INVALID_PIN" }, { status: 401 });
    }

    clearPinAttempts(rateKey);
    const event = await getEventDTO(id, true);
    const response = NextResponse.json({ event });
    const token = createOrganizerToken(id, raw.pin_hash);

    response.cookies.set(getCookieName(id), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttpsRequest(request),
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (err) {
    console.error("POST /api/events/[id]/auth error:", err);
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
    const event = await getEventDTO(id, false);
    const response = NextResponse.json({ event });
    response.cookies.delete(getCookieName(id));
    return response;
  } catch (err) {
    console.error("DELETE /api/events/[id]/auth error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
