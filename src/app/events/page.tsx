import type { Metadata } from "next";
import Link from "next/link";
import { LinkPending } from "@/components/LinkPending";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { Finder } from "@/components/fields";
import { requireViewer } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { colourProps } from "@/lib/themes";

export const metadata: Metadata = { title: "My events" };

export default async function EventsPage() {
  const viewer = await requireViewer();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("id, name, event_date, ink, theme, palette, status")
    .is("archived_at", null)
    .order("event_date");
  if (error) throw new Error("Couldn't load events.");
  if (data.length === 1 && !viewer.isWebAdmin) redirect(`/events/${data[0].id}`);

  return (
    <AdminShell viewer={viewer}>
      <h1 className="text-3xl">My events</h1>
      {data.length === 0 && <p className="mt-4">You aren&apos;t managing any events yet.</p>}
      <div className="mt-4">
        <Finder
          label="Find an event"
          empty="No events match."
          items={data.map((event) => ({
            id: event.id,
            group: "",
            words: event.name,
            node: (
              <div className="flex items-center gap-3">
                <span {...colourProps(event)} aria-hidden className="size-4 shrink-0 rounded-sm border border-edge bg-event" />
                <Link href={`/events/${event.id}`} className="link gap-2">{event.name}<LinkPending /></Link>
                <span className="hint ml-auto text-right">{formatDate(event.event_date)}, {event.status}</span>
              </div>
            ),
          }))}
        />
      </div>
    </AdminShell>
  );
}
