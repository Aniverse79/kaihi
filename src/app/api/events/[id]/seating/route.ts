import { getRawEventById, getEventDTO, saveSeating } from "@/lib/db";
import { isOrganizerAuthenticated } from "@/lib/auth";
import { validPlan, type Plan } from "@/lib/seating";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = await getRawEventById(id);
  if (!raw) return new Response(null, { status: 404 });
  if (!await isOrganizerAuthenticated(id, raw.pin_hash)) return new Response(null, { status: 403 });
  const event = await getEventDTO(id, true);
  const plan: Plan = await request.json().catch(() => null);
  if (!event || !validPlan(plan, event.members.map(m => m.id))) {
    return new Response(null, { status: 409 });
  }
  const { size, byCount, together, balance, tables, pairs, genders } = plan;
  await saveSeating(id, JSON.stringify({ excluded: plan.excluded, clusterPairs: plan.clusterPairs, layout: plan.layout && {axis:plan.layout.axis, count:plan.layout.count}, capacities: plan.capacities, size, byCount, together, balance, tables, pairs,
    genders: event.collectGender ? {} : genders }));
  return new Response(null, { status: 204 });
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = await getRawEventById(id);
  const allowed = raw && await isOrganizerAuthenticated(id, raw.pin_hash);
  return new Response(null, { status: allowed ? 204 : 403, headers: { "Cache-Control": "no-store" } });
}
