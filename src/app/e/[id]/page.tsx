import React, { Suspense } from "react";
import type { Metadata } from "next";
import { isOrganizerAuthenticated } from "@/lib/auth";
import { getEventDTO, getRawEventById } from "@/lib/db";
import { EventBoard } from "@/components/EventBoard";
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
    return { title: "Kaihi" };
  }
  return {
    title: `${raw.title} | Kaihi`,
    description: `${raw.title} — 会費回収・支払い報告ページ`,
  };
}

export default async function EventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const raw = await getRawEventById(id);
  if (!raw) {
    return <EventNotFound />;
  }

  const isOrganizer = await isOrganizerAuthenticated(id, raw.pin_hash);
  const event = await getEventDTO(id, isOrganizer);
  if (!event) {
    return <EventNotFound />;
  }

  return (
    <Suspense fallback={null}>
      <EventBoard initialEvent={event} />
    </Suspense>
  );
}
