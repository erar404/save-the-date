import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { LinkPending } from "@/components/LinkPending";
import { requireEvent } from "@/lib/auth";
import { formatDate, manilaToday } from "@/lib/format";
import { eventTitle } from "../title";
import { emailLink } from "../actions";
import { approveSignup, declineSignup } from "./actions";

export const generateMetadata = eventTitle("Approvals");

type Signup = {
  id: string;
  name: string;
  email: string;
  plus_ones: string[];
  message: string | null;
  status: "pending" | "approved" | "declined";
  created_at: string;
  guests: { id: string; emailed_at: string | null } | null;
};

export default async function ApprovalsPage({ params }: PageProps<"/events/[id]/approvals">) {
  const { id } = await params;
  const { supabase, event } = await requireEvent(id);
  const query = () => supabase.from("guest_signups").select("id, name, email, plus_ones, message, status, created_at, guests(id, emailed_at)").eq("event_id", id);
  const [pending, reviewed, listed] = await Promise.all([
    query().eq("status", "pending").order("created_at").limit(500),
    query().neq("status", "pending").order("reviewed_at", { ascending: false }).limit(30),
    supabase.from("guests").select("email").eq("event_id", id).not("email", "is", null).limit(1000),
  ]);
  if (pending.error || reviewed.error || listed.error) throw new Error("Couldn't load sign-ups.");
  const waiting = pending.data as unknown as Signup[];
  const done = reviewed.data as unknown as Signup[];
  const known = new Set(listed.data.map((g) => (g.email as string).toLowerCase()));

  return (
    <div className="grid max-w-2xl gap-10">
      <section className="grid gap-4">
        <h2 className="text-2xl">Waiting for approval</h2>
        {waiting.length === 0 && (
          <p>
            Nobody is waiting.{" "}
            {!event.public_signup && <Link className="link gap-2" href={`/events/${id}/public`}>Turn on sign-ups<LinkPending /></Link>}
          </p>
        )}
        <ul className="grid gap-6">
          {waiting.map((s) => (
            <li key={s.id} className="grid gap-2 border-b border-edge pb-6">
              <div>
                <h3 className="text-xl break-words">{s.name}</h3>
                <p className="hint break-all">{s.email} · asked {formatDate(manilaToday(new Date(s.created_at)))}</p>
              </div>
              {s.plus_ones.length > 0 && <p className="break-words">Bringing {s.plus_ones.join(", ")}</p>}
              {s.message && <p className="break-words">&ldquo;{s.message}&rdquo;</p>}
              {known.has(s.email) && <p className="font-bold">This email is already on your guest list. Approving only sends their link.</p>}
              <ActionForm action={approveSignup.bind(null, id, s.id)} submit="Approve and email link" pendingLabel="Approving…" />
              <details>
                <summary className="link">Decline</summary>
                <div className="grid gap-2 py-3">
                  <p>{s.name} isn&apos;t told. This can&apos;t be undone.</p>
                  <ActionForm action={declineSignup.bind(null, id, s.id)} submit={`Decline ${s.name}`} pendingLabel="Declining…" variant="secondary" />
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>

      {done.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-xl">Recently reviewed</h2>
          <ul className="grid gap-3">
            {done.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-edge pb-3">
                <div className="min-w-0">
                  <p className="font-bold break-words">{s.status === "approved" ? "Approved" : "Declined"}: {s.name}</p>
                  <p className="hint break-all">
                    {s.email}
                    {s.status === "approved" && (!s.guests ? " · since removed" : s.guests.emailed_at ? " · emailed" : " · not emailed")}
                  </p>
                </div>
                {s.status === "approved" && s.guests && !s.guests.emailed_at && (
                  <ActionForm action={emailLink.bind(null, id, s.guests.id)} submit="Send their link" pendingLabel="Sending…" variant="secondary" />
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
