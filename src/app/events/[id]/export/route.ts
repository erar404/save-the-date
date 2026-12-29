import { requireEvent } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { toCsv } from "@/lib/format";
import { loadGuests } from "@/lib/guests";

export async function GET(_: Request, { params }: RouteContext<"/events/[id]/export">) {
  const { id } = await params;
  const { supabase, event } = await requireEvent(id);
  const guests = await loadGuests(supabase, id);
  const rows = guests.map((g) => [
    g.name,
    g.email ?? "",
    g.plus_one_limit,
    g.special_role ?? "",
    !g.reply ? "No reply" : g.reply.attending ? "Coming" : "Not coming",
    g.reply?.plusOnes.join("; ") ?? "",
    g.reply?.message ?? "",
    `${requireEnv("APP_URL")}/${event.slug}/${g.code}`,
  ]);

  return new Response(toCsv([["name", "email", "plus-one limit", "role", "reply", "plus-ones", "message", "link"], ...rows]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}-guests.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
