import { parseGender } from "@/lib/types";
import { NextResponse } from "next/server";
import { isOrganizerAuthenticated } from "@/lib/auth";
import { addMember, getEventDTO, getRawEventById } from "@/lib/db";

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

    const isOrganizer = await isOrganizerAuthenticated(id, raw.pin_hash);
    if (!isOrganizer) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await request.json();
    const list = Array.isArray(body.members)
      ? body.members
      : [{ gender: body.gender, name: body.name, amount: body.amount }];

    let addedCount = 0;
    for (const item of list) {
      const name = String(item?.name ?? "").trim().slice(0, 60);
      if (!name) continue;
      const amount = Math.max(
        0,
        Math.round(
          item?.amount !== undefined && item?.amount !== ""
            ? Number(item.amount)
            : Number(raw.default_amount)
        ) || 0
      );
      await addMember(id, name, amount, parseGender(raw.collect_gender && item.gender));
      addedCount += 1;
    }

    if (addedCount === 0) {
      return NextResponse.json({ error: "NAME_REQUIRED" }, { status: 400 });
    }

    const event = await getEventDTO(id, true);
    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error("POST /api/events/[id]/members error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
