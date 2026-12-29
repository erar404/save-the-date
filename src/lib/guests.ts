import "server-only";
import type { createClient } from "./supabase/server";
import type { GuestRow } from "./types";

type Row = Omit<GuestRow, "reply"> & {
  replies: { attending: boolean; message: string | null; plus_ones: { position: number; name: string | null }[] } | null;
};

/** Reads with the admin's own client, so row level security applies. Paged past the 1000-row API limit. */
export async function loadGuests(supabase: Awaited<ReturnType<typeof createClient>>, eventId: string) {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("guests")
      .select("id, name, email, code, plus_one_limit, special_role, emailed_at, replies(attending, message, plus_ones(position, name))")
      .eq("event_id", eventId)
      .order("name")
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error("Couldn't load guests.");
    rows.push(...(data as unknown as Row[]));
    if (data.length < 1000) break;
  }
  return rows.map(({ replies, ...guest }): GuestRow => ({
    ...guest,
    reply: replies && {
      attending: replies.attending,
      message: replies.message,
      plusOnes: replies.plus_ones.sort((a, b) => a.position - b.position).map((p) => p.name ?? `Guest of ${guest.name}`),
    },
  }));
}
