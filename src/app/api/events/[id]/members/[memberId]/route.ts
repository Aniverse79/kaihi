import { parseGender } from "@/lib/types";
import { NextResponse } from "next/server";
import { isOrganizerAuthenticated } from "@/lib/auth";
import {
  deleteMember,
  getEventDTO,
  getRawEventById,
  updateMemberByOrganizer,
} from "@/lib/db";
import type { PaymentMethod, PaymentStatus } from "@/lib/types";

const VALID_STATUSES = new Set<PaymentStatus>(["unpaid", "reported", "confirmed"]);
const VALID_METHODS = new Set<PaymentMethod>(["", "paypay", "bank", "cash", "other"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const { id, memberId } = await context.params;
    const raw = await getRawEventById(id);
    if (!raw) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const isOrganizer = await isOrganizerAuthenticated(id, raw.pin_hash);
    if (!isOrganizer) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const numId = Number(memberId);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: "INVALID_MEMBER_ID" }, { status: 400 });
    }

    const body = await request.json();
    const updates: Parameters<typeof updateMemberByOrganizer>[2] = {};

    if (body.attended !== undefined) {
      if (typeof body.attended !== "boolean" || Object.keys(body).length !== 1) {
        return NextResponse.json({ error: "INVALID_ATTENDANCE" }, { status: 400 });
      }
      updates.attended = body.attended;
    }
    if (raw.collect_gender && body.gender !== undefined) updates.gender = parseGender(body.gender);
    if (body.name !== undefined) {
      const name = String(body.name).trim().slice(0, 60);
      if (!name) {
        return NextResponse.json({ error: "NAME_REQUIRED" }, { status: 400 });
      }
      updates.name = name;
    }
    if (body.amount !== undefined) {
      updates.amount = Math.max(0, Math.round(Number(body.amount) || 0));
    }
    if (body.status !== undefined) {
      const s = String(body.status) as PaymentStatus;
      if (!VALID_STATUSES.has(s)) {
        return NextResponse.json({ error: "INVALID_STATUS" }, { status: 400 });
      }
      updates.status = s;
    }
    if (body.paymentMethod !== undefined) {
      const pm = String(body.paymentMethod) as PaymentMethod;
      if (VALID_METHODS.has(pm)) {
        updates.paymentMethod = pm;
      }
    }
    if (body.comment !== undefined) {
      updates.comment = String(body.comment).trim().slice(0, 200);
    }

    const updated = await updateMemberByOrganizer(id, numId, updates);
    if (!updated) {
      return NextResponse.json({ error: "MEMBER_NOT_FOUND" }, { status: 404 });
    }

    const event = await getEventDTO(id, true);
    return NextResponse.json({ event });
  } catch (err) {
    console.error("PATCH /api/events/[id]/members/[memberId] error:", err);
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

    const isOrganizer = await isOrganizerAuthenticated(id, raw.pin_hash);
    if (!isOrganizer) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const numId = Number(memberId);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: "INVALID_MEMBER_ID" }, { status: 400 });
    }

    const deleted = await deleteMember(id, numId);
    if (!deleted) {
      return NextResponse.json({ error: "MEMBER_NOT_FOUND" }, { status: 404 });
    }

    const event = await getEventDTO(id, true);
    return NextResponse.json({ event });
  } catch (err) {
    console.error("DELETE /api/events/[id]/members/[memberId] error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
