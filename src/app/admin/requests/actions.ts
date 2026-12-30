"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ensureProfile } from "@/lib/accounts";
import { requireWebAdmin } from "@/lib/auth";
import { reviewEmail } from "@/lib/email";
import { requireEnv } from "@/lib/env";
import { formatDate, slugError } from "@/lib/format";
import { sendMail } from "@/lib/mail";
import { REQUEST_TYPES, type RequestType } from "@/lib/requests";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const gone = { error: "That request has already been reviewed." };

type Request = {
  id: string;
  name: string;
  email: string;
  event_type: RequestType;
  event_date: string;
  status: "pending" | "approved" | "declined";
  note: string | null;
  events: { name: string } | null;
};

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/events", "layout");
}

/** Emails the outcome and records that it went. Returns false if it didn't send. */
async function tell(id: string) {
  const admin = createAdminClient();
  const { data } = await admin.from("event_requests").select("*, events(name)").eq("id", id).maybeSingle();
  const request = data as unknown as Request | null;
  if (!request || request.status === "pending") return false;
  try {
    await sendMail({
      from: "Save the Date",
      to: request.email,
      ...reviewEmail({
        name: request.name,
        type: request.event_type === "other" ? "event" : REQUEST_TYPES[request.event_type],
        date: formatDate(request.event_date),
        approved:
          request.status === "approved"
            ? { event: request.events?.name ?? "your event", link: `${requireEnv("APP_URL")}/signin?welcome=1` }
            : null,
        note: request.note,
      }),
    });
  } catch (e) {
    console.error("Review email failed:", e);
    return false;
  }
  await admin.from("event_requests").update({ notified_at: new Date().toISOString() }).eq("id", id);
  return true;
}

/** Takes a waiting request out of the queue, so two admins can't both act on it. */
async function claim(id: string, reviewer: string, status: "approved" | "declined", note: string | null = null) {
  const { data } = await createAdminClient()
    .from("event_requests")
    .update({ status, note, reviewed_by: reviewer, reviewed_at: new Date().toISOString(), ip: null })
    .eq("id", id)
    .eq("status", "pending")
    .select("name, email, event_date")
    .maybeSingle();
  return data as Pick<Request, "name" | "email" | "event_date"> | null;
}

export async function approveRequest(id: string, _: FormState, data: FormData): Promise<FormState> {
  const viewer = await requireWebAdmin();
  const name = text(data, "name");
  const slug = text(data, "slug").toLowerCase();
  if (!name || name.length > 80) return { error: "Enter a name of up to 80 characters.", field: "name" };
  const slugProblem = slugError(slug);
  if (slugProblem) return { error: slugProblem, field: "slug" };

  const request = await claim(id, viewer.id, "approved");
  if (!request) return gone;

  const admin = createAdminClient();
  const reopen = () => admin.from("event_requests").update({ status: "pending", reviewed_by: null, reviewed_at: null }).eq("id", id);
  const supabase = await createClient();
  const { data: event, error } = await supabase.from("events").insert({ name, slug, event_date: request.event_date }).select("id").single();
  if (error) {
    await reopen();
    return error.code === "23505" ? { error: "That address is taken. Try another.", field: "slug" } : { error: "Couldn't create the event. Try again." };
  }
  try {
    const userId = await ensureProfile(request.email);
    const appointed = await supabase.from("event_admins").insert({ event_id: event.id, user_id: userId });
    if (appointed.error) throw appointed.error;
  } catch (e) {
    console.error("Approval failed:", e);
    await supabase.from("events").delete().eq("id", event.id);
    await reopen();
    return { error: "Couldn't make them the organizer, so nothing was created. Try again." };
  }

  await admin.from("event_requests").update({ event_id: event.id }).eq("id", id);
  await tell(id);
  refresh();
  redirect(`/admin/requests?done=${id}`);
}

export async function declineRequest(id: string, _: FormState, data: FormData): Promise<FormState> {
  const viewer = await requireWebAdmin();
  const note = text(data, "note");
  if (note.length > 500) return { error: "Keep the note under 500 characters.", field: "note" };
  if (!data.get("sure")) return { error: "Tick the box to confirm.", field: "sure" };
  if (!(await claim(id, viewer.id, "declined", note || null))) return gone;
  await tell(id);
  refresh();
  redirect(`/admin/requests?done=${id}`);
}

export async function resendReview(id: string): Promise<FormState> {
  await requireWebAdmin();
  const sent = await tell(id);
  refresh();
  return sent ? { ok: "Email sent." } : { error: "The email didn't send. Try again later." };
}
