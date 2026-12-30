import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { LinkPending } from "@/components/LinkPending";
import { formatDate, manilaToday } from "@/lib/format";
import { REQUEST_TYPES, suggestedName, type RequestType } from "@/lib/requests";
import { declineRequest, resendReview } from "./actions";
import { ApproveForm } from "./ApproveForm";

export type Request = {
  id: string;
  name: string;
  email: string;
  event_type: RequestType;
  event_date: string;
  status: "pending" | "approved" | "declined";
  note: string | null;
  notified_at: string | null;
  created_at: string;
  event_id: string | null;
};

const day = (stamp: string) => formatDate(manilaToday(new Date(stamp)));

export function RequestList({ pending, reviewed, site }: { pending: Request[]; reviewed: Request[]; site: string }) {
  return (
    <div className="grid max-w-3xl gap-10">
      <section className="grid gap-4">
        <h1 className="text-3xl">Waiting for review</h1>
        {pending.length === 0 && <p>Nothing is waiting. New requests from the home page show up here.</p>}
        <ul className="grid gap-8">
          {pending.map((r) => (
            <li key={r.id} className="grid gap-3 border-b border-edge pb-8">
              <div>
                <h2 className="text-xl">{r.name}</h2>
                <p>{REQUEST_TYPES[r.event_type]} on {formatDate(r.event_date)}</p>
                <p className="hint break-all">{r.email} · asked {day(r.created_at)}</p>
              </div>
              <ApproveForm id={r.id} site={site} suggested={suggestedName(r.name, r.event_type)} />
              <details>
                <summary className="link">Decline this request</summary>
                <div className="py-3">
                  <ActionForm action={declineRequest.bind(null, r.id)} submit="Decline" pendingLabel="Declining…" variant="secondary">
                    <label className="field">
                      Note to include in the email (optional)
                      <textarea className="input" name="note" rows={3} maxLength={500} />
                    </label>
                    <label className="flex min-h-12 items-center gap-3 font-bold">
                      <input type="checkbox" name="sure" className="size-6 shrink-0" required />
                      Decline and email {r.name}. This can&apos;t be undone.
                    </label>
                  </ActionForm>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>

      {reviewed.length > 0 && (
        <section className="grid gap-4">
          <h2 className="text-xl">Recently reviewed</h2>
          <ul className="grid gap-3">
            {reviewed.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-edge pb-3">
                <div className="min-w-0">
                  <p className="font-bold">{r.status === "approved" ? "Approved" : "Declined"}: {r.name}</p>
                  <p className="hint break-all">
                    {REQUEST_TYPES[r.event_type]} on {formatDate(r.event_date)} · {r.email} · {r.notified_at ? "emailed" : "not emailed"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  {r.event_id && <Link className="link gap-2" href={`/events/${r.event_id}`}>Open event<LinkPending /></Link>}
                  {!r.notified_at && (
                    <ActionForm action={resendReview.bind(null, r.id)} submit="Send the email" pendingLabel="Sending…" variant="secondary" />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
