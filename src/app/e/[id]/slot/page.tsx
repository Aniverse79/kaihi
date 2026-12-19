import React from "react";
import type { Metadata } from "next";
import { getEventDTO, getRawEventById } from "@/lib/db";
import { StopSlot } from "@/components/StopSlot";
import { EventNotFound } from "@/components/EventNotFound";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const raw = await getRawEventById(id);
  return { title: raw ? `${raw.title} | Stop Slot | Kaihi` : "Stop Slot | Kaihi" };
}

export default async function EventSlotPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await getEventDTO(id, false);
  if (!event) {
    return <EventNotFound />;
  }
  return <StopSlot event={event} />;
}
