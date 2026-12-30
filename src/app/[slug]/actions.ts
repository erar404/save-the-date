"use server";

import { headers } from "next/headers";
import { manilaToday, normalizeEmail } from "@/lib/format";
import { signupsOpen } from "@/lib/public-page";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EventRow, FormState } from "@/lib/types";

const DAY_MS = 86_400_000;
const SENT = { ok: "Sent. If the host approves it, your personal link will arrive by email." };

/** Open to anyone, so it only ever files a request. Nothing is emailed until an organizer approves it. */
export async function askToJoin(slug: string, _: FormState, data: FormData): Promise<FormState> {
  const failed = { error: "Couldn't send that. Try again." };
  const admin = createAdminClient();
  const { data: found, error: lookup } = await admin.from("events").select("*").eq("slug", slug).maybeSingle();
  if (lookup) return failed;
  const event = found as EventRow | null;
  if (!event || !signupsOpen(event, manilaToday())) return { error: "This event isn't taking sign-ups." };

  const text = (key: string) => String(data.get(key) ?? "").trim();
  const name = text("name");
  const email = normalizeEmail(text("email"));
  const message = text("message");
  const companions = data.getAll("companion").map((v) => String(v).trim()).filter(Boolean);
  if (!name || name.length > 120) return { error: "Enter your name, up to 120 characters.", field: "name" };
  if (!email) return { error: "Enter a valid email address.", field: "email" };
  if (companions.length > event.public_plus_ones || companions.some((n) => n.length > 120))
    return { error: `Bring up to ${event.public_plus_ones} others, with names of up to 120 characters.` };
  if (message.length > 300) return { error: "Keep your note under 300 characters.", field: "message" };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const [mine, waiting] = await Promise.all([
    admin.from("guest_signups").select("id", { count: "exact", head: true }).eq("ip", ip).gte("created_at", new Date(Date.now() - DAY_MS).toISOString()),
    admin.from("guest_signups").select("id", { count: "exact", head: true }).eq("event_id", event.id).eq("status", "pending"),
  ]);
  if (mine.error || waiting.error) return failed;
  if ((mine.count ?? 0) >= 10) return { error: "That's enough sign-ups from here for today. Try again tomorrow." };
  if ((waiting.count ?? 0) >= 500) return { error: "The host has too many sign-ups to review. Try again later." };

  const { error } = await admin
    .from("guest_signups")
    .insert({ event_id: event.id, name, email, plus_ones: companions, message: message || null, ip });
  // One waiting request per address. A repeat gets the same answer, so nobody learns who has asked.
  return error && error.code !== "23505" ? failed : SENT;
}
