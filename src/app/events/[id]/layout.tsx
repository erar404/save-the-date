import { AdminShell } from "@/components/AdminShell";
import { requireEvent } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { Tabs } from "./Tabs";
import { colourProps } from "@/lib/themes";

export default async function EventLayout({ children, params }: LayoutProps<"/events/[id]">) {
  const { id } = await params;
  const { viewer, event } = await requireEvent(id);

  return (
    <AdminShell viewer={viewer}>
      <div className="flex items-start gap-3">
        <span {...colourProps(event)} aria-hidden className="mt-2 size-5 shrink-0 rounded-sm border border-edge bg-event" />
        <div className="min-w-0">
          <h1 className="text-3xl">{event.name}</h1>
          <p className="hint">
            {formatDate(event.event_date)}.{" "}
            {event.status === "published" ? "Published." : event.status === "draft" ? "Draft: guest links are blank until you publish." : "Cancelled."}
          </p>
        </div>
      </div>
      <Tabs id={id} />
      {children}
    </AdminShell>
  );
}
