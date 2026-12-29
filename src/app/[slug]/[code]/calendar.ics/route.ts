import { notFound } from "next/navigation";
import { requireEnv } from "@/lib/env";
import { icsFile } from "@/lib/format";
import { getEventBySlug, getGuest } from "@/lib/public";

export async function GET(_: Request, { params }: RouteContext<"/[slug]/[code]/calendar.ics">) {
  const { slug, code } = await params;
  const event = await getEventBySlug(slug, `/${encodeURIComponent(code)}/calendar.ics`);
  if (event.status !== "published") notFound();
  await getGuest(event.id, code);

  return new Response(icsFile(event, event.id, `${requireEnv("APP_URL")}/${slug}/${code}`), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
