"use server";

import { revalidatePath } from "next/cache";
import { requireEvent } from "@/lib/auth";
import { loadGuests } from "@/lib/guests";
import { parsePlan, peopleOf, reconcile, type Plan } from "@/lib/seating";
import type { FormState } from "@/lib/types";

export async function saveSeating(eventId: string, plan: Plan): Promise<FormState> {
  const { supabase } = await requireEvent(eventId);
  // Only this event's guests can be given a chair.
  const clean = reconcile(parsePlan(plan), peopleOf(await loadGuests(supabase, eventId)));
  const { error } = await supabase
    .from("seating")
    .upsert({ event_id: eventId, plan: clean, updated_at: new Date().toISOString() });
  if (error) return { error: "Couldn't save the seating. Try again." };
  revalidatePath(`/events/${eventId}/seating`);
  return { ok: "Saved." };
}
