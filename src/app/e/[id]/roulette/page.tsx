import { isOrganizerAuthenticated } from "@/lib/auth";
import React from "react";
import type { Metadata } from "next";
import { getEventDTO, getRawEventById } from "@/lib/db";
import { MarbleRoulette } from "@/components/MarbleRoulette";
import type { Plan } from "@/lib/seating";
import { EventNotFound } from "@/components/EventNotFound";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const raw = await getRawEventById(id);
  if (!raw) {
    return { title: "Marble Roulette | Kaihi" };
  }
  return {
    title: `${raw.title} — Marble Roulette | Kaihi`,
    description: `${raw.title} の参加者で遊べるマーブルルーレット`,
  };
}

export default async function EventRoulettePage({
  params, searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const raw = await getRawEventById(id);
  if (!raw) return <EventNotFound />;
  const admin = await isOrganizerAuthenticated(id, raw.pin_hash);
  const event = await getEventDTO(id, admin);
  if (!event) {
    return <EventNotFound />;
  }

  if (admin && !event.collectGender && raw.seating_plan) {
    let genders: Plan["genders"] | undefined;
    try {
      const plan: Partial<Plan> | null = JSON.parse(raw.seating_plan);
      genders = plan?.genders;
    } catch {
      // A saved plan that cannot be read should not prevent the game from opening.
    }
    for (const member of event.members) {
      const gender = genders?.[member.id];
      if (gender === "male" || gender === "female") member.gender = gender;
    }
  }

  return <MarbleRoulette event={event} all={(await searchParams).mode === "all"} />;
}
