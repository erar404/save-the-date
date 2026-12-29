"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireEvent } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { formatDate, mailFailure, normalizeEmail, readGuestCsv } from "@/lib/format";
import { mailTransport, sendMail } from "@/lib/mail";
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

const BATCH_SIZE = 10;
const DAY = 24 * 60 * 60 * 1000;

type Recipient = { name: string; email: string; code: string };

/** How many guest emails may still go out in this rolling 24 hours, counted across all events. */
async function allowance() {
  const limit = Number(process.env.SMTP_DAILY_LIMIT) || 400;
  const { data, count, error } = await createAdminClient()
    .from("guests")
    .select("emailed_at", { count: "exact" })
    .gte("emailed_at", new Date(Date.now() - DAY).toISOString())
    .order("emailed_at")
    .limit(1);
  if (error) throw new Error("Couldn't check the daily email limit.");
  const oldest = data[0]?.emailed_at;
  return { left: Math.max(0, limit - (count ?? 0)), limit, freesAt: oldest ? new Date(Date.parse(oldest) + DAY) : null };
}

function limitReached({ limit, freesAt }: Awaited<ReturnType<typeof allowance>>) {
  const when = freesAt
    ? new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" }).format(freesAt)
    : "tomorrow";
  return `The daily limit of ${limit} emails is reached. Send the rest after ${when}.`;
}

const PROVIDER_LIMIT = "Your email provider's sending limit is reached. Send the rest tomorrow.";

function invite(event: { name: string; slug: string; event_date: string }, guest: Recipient, transport?: ReturnType<typeof mailTransport>) {
  return sendMail(
    {
      from: event.name,
      to: guest.email,
      subject: `You're invited: ${event.name}`,
      text: [
        `Hi ${guest.name},`,
        `You're invited to ${event.name} on ${formatDate(event.event_date)}.`,
        `See the invitation and reply here:\n${requireEnv("APP_URL")}/${event.slug}/${guest.code}`,
        "This link is just for you, so please don't forward it.",
      ].join("\n\n"),
    },
    transport,
  );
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
  const quota = await allowance();
  if (quota.left === 0) return { error: limitReached(quota) };
  try {
    await invite(event, guest as Recipient);
  } catch (error) {
    console.error("Guest email failed", error);
    return {
      error: mailFailure(error) === "limit" ? PROVIDER_LIMIT : "The email didn't send. Try again, or copy the link instead.",
    };
  }
  await supabase.from("guests").update({ emailed_at: new Date().toISOString() }).eq("id", guestId).eq("event_id", eventId);
  refresh(eventId);
  return { ok: `Sent to ${guest.email}.` };
}

export type BatchResult = {
  sent: number;
  failed: { id: string; name: string }[];
  /** Guests still waiting, not counting the ones that failed. */
  remaining: number;
  stopped?: string;
};

/** Sends the next few unsent links. The page calls this until nothing remains or it is told to stop. */
export async function emailBatch(eventId: string, skip: string[]): Promise<BatchResult> {
  const { supabase, event } = await requireEvent(eventId);
  const result: BatchResult = { sent: 0, failed: [], remaining: 0 };
  if (event.status !== "published") return { ...result, stopped: "Publish the invitation before emailing links." };
  const skipped = new Set(Array.isArray(skip) ? skip.map(String) : []);

  const waiting: (Recipient & { id: string })[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("guests")
      .select("id, name, email, code")
      .eq("event_id", eventId)
      .not("email", "is", null)
      .is("emailed_at", null)
      .order("name")
      .order("id")
      .range(from, from + 999);
    if (error) return { ...result, stopped: "Couldn't load guests. Try again." };
    waiting.push(...(data as (Recipient & { id: string })[]).filter((g) => !skipped.has(g.id)));
    if (data.length < 1000) break;
  }

  const quota = await allowance();
  const batch = waiting.slice(0, Math.min(BATCH_SIZE, quota.left));
  let done = 0;
  const transport = mailTransport(true);
  try {
    for (const guest of batch) {
      // Claim the guest first, so two people pressing Send don't email them twice.
      const { data: claimed } = await supabase
        .from("guests")
        .update({ emailed_at: new Date().toISOString() })
        .eq("id", guest.id)
        .eq("event_id", eventId)
        .is("emailed_at", null)
        .select("id");
      if (!claimed?.length) {
        done++;
        continue;
      }
      try {
        await invite(event, guest, transport);
        result.sent++;
        done++;
      } catch (error) {
        console.error("Guest email failed", error);
        await supabase.from("guests").update({ emailed_at: null }).eq("id", guest.id).eq("event_id", eventId);
        const reason = mailFailure(error);
        if (reason === "recipient") {
          result.failed.push({ id: guest.id, name: guest.name });
          done++;
          continue;
        }
        result.stopped = reason === "limit" ? PROVIDER_LIMIT : "Couldn't reach the mail server. Nothing more was sent.";
        break;
      }
    }
  } finally {
    transport.close();
  }

  result.remaining = waiting.length - done;
  if (!result.stopped && result.remaining > 0 && quota.left <= result.sent) result.stopped = limitReached(await allowance());
  refresh(eventId);
  return result;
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
