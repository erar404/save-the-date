import { eventTitle } from "../title";
import { requireEvent } from "@/lib/auth";
import { loadGuests } from "@/lib/guests";
import { parsePlan, peopleOf, reconcile } from "@/lib/seating";
import { SeatingPlanner } from "./SeatingPlanner";

export const generateMetadata = eventTitle("Seating");

export default async function SeatingPage({ params }: PageProps<"/events/[id]/seating">) {
  const { id } = await params;
  const { supabase } = await requireEvent(id);
  const [guests, { data, error }] = await Promise.all([
    loadGuests(supabase, id),
    supabase.from("seating").select("plan").eq("event_id", id).maybeSingle(),
  ]);
  if (error) throw new Error("Couldn't load the seating.");
  const people = peopleOf(guests);

  return <SeatingPlanner eventId={id} people={people} initial={reconcile(parsePlan(data?.plan), people)} />;
}
