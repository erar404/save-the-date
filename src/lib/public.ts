import "server-only";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { createAdminClient } from "./supabase/admin";
import type { EventRow } from "./types";

/**
 * Guests have no database access of their own. These reads use the secret key, so they must only
 * return what the address in hand entitles the visitor to see.
 */
export const getEventBySlug = cache(async (slug: string, suffix = ""): Promise<EventRow> => {
  if (!/^[a-z0-9-]{3,50}$/.test(slug)) notFound();
  const admin = createAdminClient();
  const { data, error } = await admin.from("events").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error("Couldn't load the invitation.");
  if (data) {
    if (data.archived_at) notFound();
    return data as EventRow;
  }
  const { data: past } = await admin.from("past_slugs").select("events(slug)").eq("slug", slug).maybeSingle();
  const current = (past as unknown as { events: { slug: string } } | null)?.events.slug;
  if (current) permanentRedirect(`/${current}${suffix}`);
  notFound();
});

export type Invited = {
  id: string;
  name: string;
  plus_one_limit: number;
  special_role: string | null;
  reply: { attending: boolean; message: string; names: string[] } | null;
};

export async function getGuest(eventId: string, code: string): Promise<Invited> {
  if (!/^[a-z0-9]{8}$/.test(code)) notFound();
  const { data, error } = await createAdminClient()
    .from("guests")
    .select("id, name, plus_one_limit, special_role, replies(attending, message, plus_ones(position, name))")
    .eq("event_id", eventId)
    .eq("code", code)
    .maybeSingle();
  if (error) throw new Error("Couldn't load the invitation.");
  if (!data) notFound();
  const reply = data.replies as unknown as {
    attending: boolean;
    message: string | null;
    plus_ones: { position: number; name: string | null }[];
  } | null;
  return {
    id: data.id,
    name: data.name,
    plus_one_limit: data.plus_one_limit,
    special_role: data.special_role,
    reply: reply && {
      attending: reply.attending,
      message: reply.message ?? "",
      names: reply.plus_ones.sort((a, b) => a.position - b.position).map((p) => p.name ?? ""),
    },
  };
}
