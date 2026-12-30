import { AdminShell } from "@/components/AdminShell";
import { requireEvent } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { Checklist } from "./Checklist";
import { CopyAddress } from "./CopyAddress";
import { formatDate } from "@/lib/format";
import { Tabs } from "./Tabs";
import { colourProps } from "@/lib/themes";

export default async function EventLayout({ children, params }: LayoutProps<"/events/[id]">) {
  const { id } = await params;
  const { viewer, supabase, event } = await requireEvent(id);
  const count = () => supabase.from("guests").select("id", { count: "exact", head: true }).eq("event_id", id);
  const [guests, emailable, waiting, signups] = await Promise.all([
    count(),
    count().not("email", "is", null),
    count().not("email", "is", null).is("emailed_at", null),
    supabase.from("guest_signups").select("id", { count: "exact", head: true }).eq("event_id", id).eq("status", "pending"),
  ]);
  const home = `/events/${id}`;
  const steps = [
    { label: "Fill in the invitation", href: `${home}/invitation`, done: !!(event.venue || event.message || event.theme) },
    { label: "Add guests", href: home, done: !!guests.count },
    { label: "Publish", href: `${home}/invitation`, done: event.status === "published" },
    { label: "Send the links", href: home, done: !!emailable.count && !waiting.count },
  ];

  return (
    <AdminShell viewer={viewer}>
      <div className="flex flex-wrap items-center justify-between gap-x-8">
      <div className="flex min-w-0 items-start gap-3">
        <span {...colourProps(event)} aria-hidden className="mt-2 size-5 shrink-0 rounded-sm border border-edge bg-event" />
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl">{event.name}</h1>
          <p className="hint">
            {formatDate(event.event_date)}.{" "}
            {event.status === "published" ? "Published." : event.status === "draft" ? "Draft: guest links are blank until you publish." : "Cancelled."}
          </p>
        </div>
      </div>
        <CopyAddress url={`${requireEnv("APP_URL")}/${event.slug}`} />
      </div>
      {event.status !== "cancelled" && <Checklist steps={steps} />}
      <Tabs id={id} waiting={signups.count ?? 0} />
      {children}
    </AdminShell>
  );
}
