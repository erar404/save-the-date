"use server";

import { revalidatePath } from "next/cache";
import { ensureProfile } from "@/lib/accounts";
import { requireWebAdmin } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { isDate, normalizeEmail, slugError } from "@/lib/format";
import { sendMail } from "@/lib/mail";
import { PHOTO_BUCKET } from "@/lib/photos";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";
import { parseSections, sectionPaths } from "@/lib/sections";

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();

function refresh() {
  revalidatePath("/admin");
  revalidatePath("/events", "layout");
}

/** Appoints an admin and tells them. A failed email does not undo the appointment. */
async function appoint(eventId: string, eventName: string, email: string): Promise<FormState> {
  const userId = await ensureProfile(email);
  const supabase = await createClient();
  const { error } = await supabase.from("event_admins").insert({ event_id: eventId, user_id: userId });
  if (error?.code === "23505") return { error: `${email} already manages this event.` };
  if (error) return { error: "Couldn't add that admin. Try again." };
  try {
    await sendMail({
      from: eventName,
      to: email,
      subject: `You're an admin for ${eventName}`,
      text: `You can now manage the invitation and guest list for ${eventName}.\n\nSign in with this email address: ${requireEnv("APP_URL")}/signin`,
    });
  } catch (e) {
    console.error("Appointment email failed:", e);
    return { ok: `${email} added. The email didn't send, so tell them to sign in.` };
  }
  return { ok: `${email} added and emailed.` };
}

export async function createEvent(_: FormState, data: FormData): Promise<FormState> {
  await requireWebAdmin();
  const name = text(data, "name");
  const slug = text(data, "slug").toLowerCase();
  const date = text(data, "date");
  const email = normalizeEmail(text(data, "email"));
  if (!name || name.length > 80) return { error: "Enter a name of up to 80 characters." };
  const slugProblem = slugError(slug);
  if (slugProblem) return { error: slugProblem };
  if (!isDate(date)) return { error: "Choose a date." };
  if (!email) return { error: "Enter the first admin's email address." };

  const supabase = await createClient();
  const { data: event, error } = await supabase
    .from("events")
    .insert({ name, slug, event_date: date })
    .select("id")
    .single();
  if (error?.code === "23505") return { error: "That address is taken. Try another." };
  if (error) return { error: "Couldn't create the event. Try again." };

  const appointed = await appoint(event.id, name, email);
  refresh();
  return appointed.error
    ? { error: `Event created, but: ${appointed.error}` }
    : { ok: `${name} created. ${appointed.ok}` };
}

export async function addEventAdmin(eventId: string, _: FormState, data: FormData): Promise<FormState> {
  await requireWebAdmin();
  const email = normalizeEmail(text(data, "email"));
  if (!email) return { error: "Enter a valid email address." };
  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("name").eq("id", eventId).maybeSingle();
  if (!event) return { error: "That event no longer exists." };
  const result = await appoint(eventId, event.name, email);
  refresh();
  return result;
}

export async function removeEventAdmin(eventId: string, userId: string): Promise<FormState> {
  await requireWebAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("event_admins").delete().eq("event_id", eventId).eq("user_id", userId);
  refresh();
  return error ? { error: "Couldn't remove that admin." } : { ok: "Removed." };
}

export async function setArchived(eventId: string, archived: boolean): Promise<FormState> {
  await requireWebAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("events")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", eventId);
  refresh();
  return error ? { error: "Couldn't change the event." } : { ok: archived ? "Archived." : "Restored." };
}

export async function deleteEvent(eventId: string, _: FormState, data: FormData): Promise<FormState> {
  await requireWebAdmin();
  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("name, photo_path, decor_paths, sections").eq("id", eventId).maybeSingle();
  if (!event) return { error: "That event no longer exists." };
  if (text(data, "confirm") !== event.name) return { error: "The name doesn't match." };

  const files = [event.photo_path, ...event.decor_paths, ...sectionPaths(parseSections(event.sections, eventId))].filter((p): p is string => !!p);
  if (files.length) {
    const { error } = await createAdminClient().storage.from(PHOTO_BUCKET).remove(files);
    if (error) return { error: "Couldn't delete the photos, so nothing was deleted. Try again." };
  }
  const { error } = await supabase.from("events").delete().eq("id", eventId);
  refresh();
  return error ? { error: "Couldn't delete the event." } : { ok: "Deleted." };
}

export async function addWebAdmin(_: FormState, data: FormData): Promise<FormState> {
  await requireWebAdmin();
  const email = normalizeEmail(text(data, "email"));
  if (!email) return { error: "Enter a valid email address." };
  const id = await ensureProfile(email);
  const { error } = await createAdminClient().from("profiles").update({ is_web_admin: true }).eq("id", id);
  refresh();
  return error ? { error: "Couldn't add that web admin." } : { ok: `${email} is now a web admin.` };
}

export async function removeWebAdmin(userId: string): Promise<FormState> {
  await requireWebAdmin();
  const { error } = await createAdminClient().from("profiles").update({ is_web_admin: false }).eq("id", userId);
  refresh();
  if (error?.code === "23514") return { error: "The last web admin can't be removed." };
  return error ? { error: "Couldn't remove that web admin." } : { ok: "Removed." };
}
