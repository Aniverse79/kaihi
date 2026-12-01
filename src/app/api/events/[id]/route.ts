import { NextResponse } from "next/server";
import { isOrganizerAuthenticated } from "@/lib/auth";
import { getEventDTO, getRawEventById, updateEventDetails } from "@/lib/db";
import type { CurrencyCode } from "@/lib/types";

const VALID_CURRENCIES = new Set<CurrencyCode>(["JPY", "KRW", "USD"]);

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

    await updateEventDetails(id, updates);
    const event = await getEventDTO(id, true);
    return NextResponse.json({ event });
  } catch (err) {
    console.error("PATCH /api/events/[id] error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
