"use server";

import { revalidatePath } from "next/cache";
import { requireEvent } from "@/lib/auth";
import { DEFAULT_MESSAGE, DEFAULT_SUBJECT } from "@/lib/email";
import type { FormState } from "@/lib/types";

export async function saveEmail(eventId: string, _: FormState, data: FormData): Promise<FormState> {
  const { supabase } = await requireEvent(eventId);
  const get = (key: string) => String(data.get(key) ?? "").replace(/\r\n/g, "\n").trim();
  const subject = get("subject");
  const message = get("message");
  if (subject.length > 120) return { error: "Keep the subject under 120 characters." };
  if (message.length > 1000) return { error: "Keep the message under 1000 characters." };

  // The standard wording is stored as nothing, so it can improve later.
  const { error } = await supabase
    .from("events")
    .update({
      email_subject: !subject || subject === DEFAULT_SUBJECT ? null : subject,
      email_message: !message || message === DEFAULT_MESSAGE ? null : message,
    })
    .eq("id", eventId);
  revalidatePath(`/events/${eventId}`, "layout");
  return error ? { error: "Couldn't save. Try again." } : { ok: "Saved." };
}
