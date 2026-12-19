import React from "react";
import type { Metadata } from "next";
import { getEventDTO, getRawEventById } from "@/lib/db";
import { MarbleRoulette } from "@/components/MarbleRoulette";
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
  const event = await getEventDTO(id, false);
  if (!event) {
    return <EventNotFound />;
  }

  return <MarbleRoulette event={event} all={(await searchParams).mode === "all"} />;
}
