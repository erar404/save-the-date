import type { Metadata } from "next";
import Link from "next/link";
import { LinkPending } from "@/components/LinkPending";
import { ActionForm } from "@/components/ActionForm";
import { AdminList } from "@/components/AdminList";
import { AdminShell } from "@/components/AdminShell";
import { requireWebAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { addWebAdmin, deleteEvent, removeWebAdmin, setArchived } from "./actions";
import { NewEventForm } from "./forms";
import { colourProps } from "@/lib/themes";

export const metadata: Metadata = { title: "Web admin" };

type Listed = {
  id: string;
  name: string;
  slug: string;
  event_date: string;
  ink: string;
  status: string;
  archived_at: string | null;
  event_admins: { profiles: { id: string; email: string } }[];
  guests: { replies: { attending: boolean; plus_ones: { position: number }[] } | null }[];
};

function summary(guests: Listed["guests"]) {
  const coming = guests.filter((g) => g.replies?.attending);
  const people = coming.length + coming.reduce((sum, g) => sum + g.replies!.plus_ones.length, 0);
  return `${people} coming, ${guests.filter((g) => !g.replies).length} of ${guests.length} guests haven't replied`;
}

export default async function WebAdminPage() {
  const viewer = await requireWebAdmin();
  const supabase = await createClient();
  const [events, webAdmins] = await Promise.all([
    supabase
      .from("events")
      .select("id, name, slug, event_date, ink, theme, palette, status, archived_at, event_admins(profiles(id, email)), guests(replies(attending, plus_ones(position)))")
      .order("event_date"),
    supabase.from("profiles").select("id, email").eq("is_web_admin", true).order("email"),
  ]);
  if (events.error || webAdmins.error) throw new Error("Couldn't load web admin data.");
  const list = events.data as unknown as Listed[];

  return (
    <AdminShell viewer={viewer}>
      <div className="grid gap-12 lg:grid-cols-[1fr_20rem]">
        <section className="grid content-start gap-4">
          <h1 className="text-3xl">Events</h1>
          {list.length === 0 && <p>No events yet. Create the first one.</p>}
          <ul>
            {list.map((event) => (
              <li key={event.id} className="border-b border-edge py-4">
                <div className="flex items-start gap-3">
                  <span {...colourProps(event)} aria-hidden className="mt-1.5 size-4 shrink-0 rounded-sm border border-edge bg-event" />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl">{event.name}</h2>
                    <p>
                      {formatDate(event.event_date)} · /{event.slug} · {event.archived_at ? "archived" : event.status}
                    </p>
                    <p className="hint">{summary(event.guests)}</p>
                    {!event.archived_at && <Link className="link gap-2" href={`/events/${event.id}`}>Open event<LinkPending /></Link>}
                    <details>
                      <summary className="link">Admins, archive and delete</summary>
                      <div className="grid gap-6 py-3">
                        <AdminList eventId={event.id} canChange admins={event.event_admins.map((a) => a.profiles)} />
                        <ActionForm
                          action={setArchived.bind(null, event.id, !event.archived_at)}
                          submit={event.archived_at ? "Restore event" : "Archive event"}
                          variant="secondary"
                        />
                        <ActionForm action={deleteEvent.bind(null, event.id)} submit="Delete for good" variant="secondary">
                          <label className="field">
                            To delete, type the event name: {event.name}
                            <input className="input" name="confirm" autoComplete="off" required />
                            <span className="hint">This removes its guests, replies and photo. It can&apos;t be undone.</span>
                          </label>
                        </ActionForm>
                      </div>
                    </details>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid content-start gap-10">
          <section className="grid gap-3">
            <h2 className="text-xl">New event</h2>
            <NewEventForm />
          </section>
          <section className="grid gap-3">
            <h2 className="text-xl">Web admins</h2>
            <ul className="grid gap-2">
              {webAdmins.data.map((admin) => (
                <li key={admin.id} className="grid gap-1 border-b border-edge pb-2">
                  <span className="break-all">{admin.email}</span>
                  {webAdmins.data.length > 1 && (
                    <ActionForm action={removeWebAdmin.bind(null, admin.id)} submit="Remove" variant="secondary" />
                  )}
                </li>
              ))}
            </ul>
            <ActionForm action={addWebAdmin} submit="Add web admin" variant="secondary">
              <label className="field">
                Email
                <input className="input" type="email" name="email" required />
              </label>
            </ActionForm>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
