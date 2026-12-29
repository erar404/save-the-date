"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireEvent } from "@/lib/auth";
import { isDate, slugError } from "@/lib/format";
import { imageType, MAX_PHOTO_BYTES, PHOTO_BUCKET } from "@/lib/photos";
import { createAdminClient } from "@/lib/supabase/admin";
import { INKS, type FormState, type Ink } from "@/lib/types";

const refresh = (id: string) => {
  revalidatePath(`/events/${id}`, "layout");
  revalidatePath("/admin");
};

/** True if no other event uses or used this address. */
async function isFree(slug: string, eventId: string) {
  const admin = createAdminClient();
  const [current, past] = await Promise.all([
    admin.from("events").select("id").eq("slug", slug).neq("id", eventId),
    admin.from("past_slugs").select("slug").eq("slug", slug).neq("event_id", eventId),
  ]);
  return !current.error && !past.error && current.data.length === 0 && past.data.length === 0;
}

export async function checkSlug(eventId: string, slug: string): Promise<FormState> {
  await requireEvent(eventId);
  const problem = slugError(slug);
  if (problem) return { error: problem };
  return (await isFree(slug, eventId)) ? { ok: "Address available." } : { error: "That address is taken. Try another." };
}

export async function saveInvitation(eventId: string, _: FormState, data: FormData): Promise<FormState> {
  const { supabase, event } = await requireEvent(eventId);
  const get = (key: string) => String(data.get(key) ?? "").replace(/\r\n/g, "\n").trim();
  const [name, slug, date, time, venue, message, alt, ink, replyBy] = [
    "name", "slug", "event_date", "event_time", "venue", "message", "photo_alt", "ink", "reply_by",
  ].map(get);

  if (!name || name.length > 80) return { error: "Enter a name of up to 80 characters." };
  const slugProblem = slugError(slug);
  if (slugProblem) return { error: slugProblem };
  if (!(await isFree(slug, eventId))) return { error: "That address is taken. Try another." };
  if (!isDate(date)) return { error: "Choose a date." };
  if (time && !/^([01]\d|2[0-3]):[0-5]\d(:\d\d)?$/.test(time)) return { error: "Enter a valid time." };
  if (venue.length > 160) return { error: "Keep the venue under 160 characters." };
  if (message.length > 400) return { error: "Keep the message under 400 characters." };
  if (!INKS.includes(ink as Ink)) return { error: "Choose an ink." };
  if (replyBy && (!isDate(replyBy) || replyBy > date)) return { error: "The reply-by date can't be after the event." };

  const storage = createAdminClient().storage.from(PHOTO_BUCKET);
  const file = data.get("photo");
  let photoPath = data.get("remove_photo") ? null : event.photo_path;
  let uploaded: string | null = null;

  const hasFile = file instanceof File && file.size > 0;
  if ((hasFile || photoPath) && !alt) return { error: "Describe the photo for guests who can't see it." };
  if (hasFile) {
    if (file.size > MAX_PHOTO_BYTES) return { error: "The photo must be 3 MB or smaller." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = imageType(bytes);
    if (!type) return { error: "Use a JPEG, PNG or WebP image." };
    uploaded = `${eventId}/${randomUUID()}.${type.ext}`;
    const { error } = await storage.upload(uploaded, bytes, { contentType: type.mime });
    if (error) return { error: "The photo didn't upload. Try again." };
    photoPath = uploaded;
  }

  const { error } = await supabase
    .from("events")
    .update({
      name, slug, event_date: date, event_time: time || null, venue: venue || null, message: message || null,
      photo_path: photoPath, photo_alt: photoPath ? alt : null, ink, reply_by: replyBy || null,
    })
    .eq("id", eventId);

  if (error) {
    if (uploaded) await storage.remove([uploaded]);
    return { error: error.code === "23505" ? "That address is taken. Try another." : "Couldn't save. Try again." };
  }
  if (event.photo_path && event.photo_path !== photoPath) await storage.remove([event.photo_path]);
  refresh(eventId);
  return { ok: "Saved." };
}

export async function setStatus(eventId: string, status: "draft" | "published" | "cancelled"): Promise<FormState> {
  const { supabase } = await requireEvent(eventId);
  if (!["draft", "published", "cancelled"].includes(status)) return { error: "Unknown status." };
  const { error } = await supabase.from("events").update({ status }).eq("id", eventId);
  refresh(eventId);
  return error ? { error: "Couldn't change the status." } : { ok: "Done." };
}
