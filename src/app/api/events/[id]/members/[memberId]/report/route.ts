import { NextResponse } from "next/server";
import { isOrganizerAuthenticated } from "@/lib/auth";
import {
  cancelMemberReport,
  getEventDTO,
  getMemberById,
  getRawEventById,
  reportMemberPayment,
} from "@/lib/db";
import type { PaymentMethod } from "@/lib/types";

const VALID_METHODS = new Set<PaymentMethod>(["", "paypay", "bank", "cash", "other"]);

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const { id, memberId } = await context.params;
    const raw = await getRawEventById(id);
    if (!raw) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const numId = Number(memberId);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: "INVALID_MEMBER_ID" }, { status: 400 });
    }

    const existing = await getMemberById(id, numId);
    if (!existing) {
      return NextResponse.json({ error: "MEMBER_NOT_FOUND" }, { status: 404 });
    }
    if (existing.status === "confirmed") {
      return NextResponse.json({ error: "ALREADY_CONFIRMED" }, { status: 409 });
    }

    const body = await request.json();
    const requestedStatus = body.status === "unpaid" ? "unpaid" : "reported";
    const pmRaw = String(body.paymentMethod ?? "") as PaymentMethod;
    const paymentMethod: PaymentMethod = VALID_METHODS.has(pmRaw) ? pmRaw : "";
    const comment = String(body.comment ?? "").trim().slice(0, 200);

    if (requestedStatus === "unpaid") {
      await cancelMemberReport(id, numId);
    } else {
      await reportMemberPayment(id, numId, paymentMethod, comment);
    }

    const isOrganizer = await isOrganizerAuthenticated(id, raw.pin_hash);
    const event = await getEventDTO(id, isOrganizer);
    return NextResponse.json({ event });
  } catch (err) {
    console.error("POST /api/events/[id]/members/[memberId]/report error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const { id, memberId } = await context.params;
    const raw = await getRawEventById(id);
    if (!raw) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const numId = Number(memberId);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: "INVALID_MEMBER_ID" }, { status: 400 });
    }

    const existing = await getMemberById(id, numId);
    if (!existing) {
      return NextResponse.json({ error: "MEMBER_NOT_FOUND" }, { status: 404 });
    }
    if (existing.status === "confirmed") {
      return NextResponse.json({ error: "ALREADY_CONFIRMED" }, { status: 409 });
    }

    await cancelMemberReport(id, numId);

    const isOrganizer = await isOrganizerAuthenticated(id, raw.pin_hash);
    const event = await getEventDTO(id, isOrganizer);
    return NextResponse.json({ event });
  } catch (err) {
    console.error("DELETE /api/events/[id]/members/[memberId]/report error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
