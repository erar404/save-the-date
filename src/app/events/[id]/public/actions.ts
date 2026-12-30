"use server";

import { revalidatePath } from "next/cache";
import { requireEvent } from "@/lib/auth";
import { isPublicDetail } from "@/lib/public-page";
import type { FormState } from "@/lib/types";

export async function savePublicPage(eventId: string, _: FormState, data: FormData): Promise<FormState> {
  const { supabase, event } = await requireEvent(eventId);
  const note = String(data.get("note") ?? "").trim().replace(/\r\n/g, "\n");
  const plusOnes = Number(data.get("plusOnes") || 0);
  if (note.length > 400) return { error: "Keep the note under 400 characters.", field: "note" };
  if (!Number.isInteger(plusOnes) || plusOnes < 0 || plusOnes > 10) return { error: "Others must be 0 to 10.", field: "plusOnes" };
  const { data: saved, error } = await supabase
    .from("events")
    .update({
      public_show: [...new Set(data.getAll("show").filter(isPublicDetail))],
      public_note: note || null,
      public_signup: data.get("signup") === "on",
      public_plus_ones: plusOnes,
    })
    .eq("id", eventId)
    .select("id");
  if (error || !saved.length) return { error: "Couldn't save the public page." };
  revalidatePath(`/${event.slug}`);
  revalidatePath(`/events/${eventId}/public`);
  return { ok: "Saved." };
}
