"use server";

import { revalidatePath } from "next/cache";
import { requireEvent } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormState } from "@/lib/types";
import { emailLink } from "../actions";

const failed = { error: "Couldn't do that. Try again." };

/** Takes a waiting sign-up, so two organizers pressing at once can't both act on it. */
async function claim(eventId: string, signupId: string, status: "approved" | "declined") {
  const { supabase } = await requireEvent(eventId);
  const { data } = await supabase
    .from("guest_signups")
    .update({ status, reviewed_at: new Date().toISOString() })
    .eq("id", signupId)
    .eq("event_id", eventId)
    .eq("status", "pending")
    .select("name, email, plus_ones, message");
  return { supabase, signup: data?.[0] as { name: string; email: string; plus_ones: string[]; message: string | null } | undefined };
}

export async function approveSignup(eventId: string, signupId: string): Promise<FormState> {
  const { supabase, signup } = await claim(eventId, signupId, "approved");
  if (!signup) return { error: "That sign-up has already been reviewed." };

  // Someone already on the list keeps their invitation and reply, and is only sent their link.
  const { data: known } = await supabase.from("guests").select("id").eq("event_id", eventId).ilike("email", signup.email.replace(/[\\%_]/g, "\\$&")).limit(1);
  let guestId = known?.[0]?.id as string | undefined;

  if (!guestId) {
    const { data: guest } = await supabase
      .from("guests")
      .insert({ event_id: eventId, name: signup.name, email: signup.email, plus_one_limit: signup.plus_ones.length })
      .select("id")
      .single();
    // Organizers can't write replies themselves. The insert above proved this event is theirs.
    const admin = createAdminClient();
    let problem = !guest;
    if (guest) {
      const reply = await admin.from("replies").insert({ guest_id: guest.id, attending: true, message: signup.message });
      const others = reply.error || !signup.plus_ones.length
        ? reply
        : await admin.from("plus_ones").insert(signup.plus_ones.map((name, i) => ({ guest_id: guest.id, position: i + 1, name })));
      problem = !!others.error;
      if (problem) await admin.from("guests").delete().eq("id", guest.id);
    }
    if (problem) {
      await supabase.from("guest_signups").update({ status: "pending", reviewed_at: null }).eq("id", signupId).eq("event_id", eventId);
      return failed;
    }
    guestId = guest!.id as string;
  }

  await supabase.from("guest_signups").update({ guest_id: guestId }).eq("id", signupId).eq("event_id", eventId);
  // Failure here leaves them approved; the list shows "not emailed" and offers to try again.
  const sent = await emailLink(eventId, guestId);
  revalidatePath(`/events/${eventId}`, "layout");
  return sent.error ? { error: `Approved, but: ${sent.error}` } : { ok: "Approved and emailed." };
}

export async function declineSignup(eventId: string, signupId: string): Promise<FormState> {
  const { signup } = await claim(eventId, signupId, "declined");
  revalidatePath(`/events/${eventId}`, "layout");
  return signup ? { ok: "Declined." } : { error: "That sign-up has already been reviewed." };
}
