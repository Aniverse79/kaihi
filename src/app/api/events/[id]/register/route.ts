import { parseGender } from "@/lib/types";
import { NextResponse } from "next/server";
import { isOrganizerAuthenticated } from "@/lib/auth";
import { getEventDTO, getRawEventById, registerSelfMember } from "@/lib/db";
import type { PaymentMethod } from "@/lib/types";

const VALID_METHODS = new Set<PaymentMethod>(["", "paypay", "bank", "cash", "other"]);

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

    const body = await request.json();
    const name = String(body.name ?? "").trim().slice(0, 60);
    if (!name) {
      return NextResponse.json({ error: "NAME_REQUIRED" }, { status: 400 });
    }

    const status: "unpaid" | "reported" =
      body.status === "reported" ? "reported" : "unpaid";
    const pmRaw = String(body.paymentMethod ?? "") as PaymentMethod;
    const paymentMethod: PaymentMethod = VALID_METHODS.has(pmRaw) ? pmRaw : "";
    const comment = String(body.comment ?? "").trim().slice(0, 200);

    await registerSelfMember(id, {
      gender: parseGender(raw.collect_gender && body.gender),
      name,
      amount: Number(raw.default_amount),
      status,
      paymentMethod,
      comment,
    });

    const isOrganizer = await isOrganizerAuthenticated(id, raw.pin_hash);
    const event = await getEventDTO(id, isOrganizer);
    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error("POST /api/events/[id]/register error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
