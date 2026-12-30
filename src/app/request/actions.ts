"use server";

import { headers } from "next/headers";
import { isDate, manilaToday, normalizeEmail } from "@/lib/format";
import { REQUEST_TYPES, type RequestType } from "@/lib/requests";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormState } from "@/lib/types";

const DAY_MS = 86_400_000;
const SENT = { ok: "Request sent. We'll email you once it has been reviewed." };

/** Open to anyone, so it only ever files a request. Nothing is emailed until a web admin reviews it. */
export async function requestEvent(_: FormState, data: FormData): Promise<FormState> {
  const text = (key: string) => String(data.get(key) ?? "").trim();
  const name = text("name");
  const email = normalizeEmail(text("email"));
  const type = text("type");
  const date = text("date");
  if (!name || name.length > 120) return { error: "Enter your name, up to 120 characters.", field: "name" };
  if (!email) return { error: "Enter a valid email address.", field: "email" };
  if (!Object.hasOwn(REQUEST_TYPES, type)) return { error: "Choose the kind of event.", field: "type" };
  if (!isDate(date) || date < manilaToday()) return { error: "Choose a date from today onwards.", field: "date" };

  const failed = { error: "Couldn't send your request. Try again." };
  const admin = createAdminClient();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const [mine, waiting] = await Promise.all([
    admin.from("event_requests").select("id", { count: "exact", head: true }).eq("ip", ip).gte("created_at", new Date(Date.now() - DAY_MS).toISOString()),
    admin.from("event_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  if (mine.error || waiting.error) return failed;
  if ((mine.count ?? 0) >= 5) return { error: "That's enough requests for today. Try again tomorrow." };
  if ((waiting.count ?? 0) >= 200) return { error: "We can't take new requests right now. Try again later." };

  const { error } = await admin.from("event_requests").insert({ name, email, event_type: type as RequestType, event_date: date, ip });
  // One waiting request per address. A repeat gets the same answer, so nobody learns who has asked.
  return error && error.code !== "23505" ? failed : SENT;
}
