"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireEvent } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { formatDate, normalizeEmail, readGuestCsv } from "@/lib/format";
import { sendMail } from "@/lib/mail";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormState } from "@/lib/types";

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const refresh = (eventId: string) => revalidatePath(`/events/${eventId}`);

function guestFields(data: FormData) {
  const name = text(data, "name");
  const rawEmail = text(data, "email");
  const email = rawEmail ? normalizeEmail(rawEmail) : null;
  const limit = Number(text(data, "limit") || "1");
  if (!name || name.length > 120) return { error: "Enter a name of up to 120 characters." };
  if (rawEmail && !email) return { error: "That email address isn't valid." };
  if (!Number.isInteger(limit) || limit < 0 || limit > 10) return { error: "Plus-ones must be 0 to 10." };
  return { guest: { name, email, plus_one_limit: limit } };
}

export async function addGuest(eventId: string, _: FormState, data: FormData): Promise<FormState> {
  const { supabase } = await requireEvent(eventId);
  const { guest, error: problem } = guestFields(data);
  if (!guest) return { error: problem };
  const { error } = await supabase.from("guests").insert({ ...guest, event_id: eventId });
  refresh(eventId);
  return error ? { error: "Couldn't add that guest." } : { ok: `${guest.name} added.` };
}

export async function updateGuest(eventId: string, guestId: string, _: FormState, data: FormData): Promise<FormState> {
  const { supabase } = await requireEvent(eventId);
  const { guest, error: problem } = guestFields(data);
  if (!guest) return { error: problem };
  const { data: updated, error } = await supabase
    .from("guests")
    .update(guest)
    .eq("id", guestId)
    .eq("event_id", eventId)
    .select("id");
  if (error || !updated.length) return { error: "Couldn't save that guest." };
  // A lower limit drops the extra plus-ones. The update above proved this guest belongs to the event.
  await createAdminClient().from("plus_ones").delete().eq("guest_id", guestId).gt("position", guest.plus_one_limit);
  refresh(eventId);
  return { ok: "Saved." };
}

export async function removeGuest(eventId: string, guestId: string): Promise<FormState> {
  const { supabase } = await requireEvent(eventId);
  const { error } = await supabase.from("guests").delete().eq("id", guestId).eq("event_id", eventId);
  refresh(eventId);
  return error ? { error: "Couldn't remove that guest." } : { ok: "Removed." };
}

export async function regenerateLink(eventId: string, guestId: string): Promise<FormState> {
  const { supabase } = await requireEvent(eventId);
  // 32 characters, so each random byte maps evenly.
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789x";
  const code = Array.from(randomBytes(8), (b) => alphabet[b % 32]).join("");
  const { error } = await supabase.from("guests").update({ code }).eq("id", guestId).eq("event_id", eventId);
  refresh(eventId);
  return error ? { error: "Couldn't make a new link." } : { ok: "New link made. The old one no longer works." };
}

export async function emailLink(eventId: string, guestId: string): Promise<FormState> {
  const { supabase, event } = await requireEvent(eventId);
  // A draft link shows nothing about the event, so there is nothing to send yet.
  if (event.status !== "published") return { error: "Publish the invitation before emailing links." };
  const { data: guest } = await supabase
    .from("guests")
    .select("name, email, code")
    .eq("id", guestId)
    .eq("event_id", eventId)
    .maybeSingle();
  if (!guest?.email) return { error: "This guest has no email address." };
  try {
    await sendMail({
      from: event.name,
      to: guest.email,
      subject: `You're invited: ${event.name}`,
      text: [
        `Hi ${guest.name},`,
        `You're invited to ${event.name} on ${formatDate(event.event_date)}.`,
        `See the invitation and reply here:\n${requireEnv("APP_URL")}/${event.slug}/${guest.code}`,
        "This link is just for you, so please don't forward it.",
      ].join("\n\n"),
    });
  } catch (error) {
    console.error("Guest email failed", error);
    return { error: "The email didn't send. Try again, or copy the link instead." };
  }
  return { ok: `Sent to ${guest.email}.` };
}

export async function importGuests(eventId: string, csv: string): Promise<FormState> {
  const { supabase } = await requireEvent(eventId);
  if (csv.length > 500_000) return { error: "That file is too large." };
  const good = readGuestCsv(csv).flatMap((row) => (row.guest ? [{ ...row.guest, event_id: eventId }] : []));
  if (good.length === 0) return { error: "No rows could be imported." };
  if (good.length > 2000) return { error: "Import at most 2000 guests at a time." };
  const { error } = await supabase.from("guests").insert(good);
  refresh(eventId);
  return error ? { error: "Import failed. Nothing was added." } : { ok: `${good.length} guests added.` };
}
