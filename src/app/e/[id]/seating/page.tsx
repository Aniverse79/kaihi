import { redirect } from "next/navigation";
import { isOrganizerAuthenticated } from "@/lib/auth";
import { getEventDTO, getRawEventById } from "@/lib/db";
import { blank, type Plan } from "@/lib/seating";
import { SeatingPlanner } from "@/components/SeatingPlanner";
import { EventNotFound } from "@/components/EventNotFound";

export const dynamic = "force-dynamic";

export default async function SeatingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = await getRawEventById(id);
  if (!raw) return <EventNotFound />;
  const admin = await isOrganizerAuthenticated(id, raw.pin_hash);
  if (!admin) redirect("/e/" + id);
  const event = await getEventDTO(id, admin);
  if (!event) return <EventNotFound />;
  const plan: Plan = raw.seating_plan ? JSON.parse(raw.seating_plan) : blank;
  const roster = event.members.map(({ id, name, gender }) => ({
    id, name, gender: gender || "unknown" as const, pairId: null
  }));
  return <SeatingPlanner id={id} title={event.title} admin={admin}
    syncGender={event.collectGender} roster={roster} initial={plan} />;
}
