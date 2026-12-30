"use client";

import { useState, useTransition } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Stepper, Suggested } from "@/components/fields";
import { Busy } from "@/components/Loading";
import { Notice } from "@/components/ui";
import { readGuestCsv, type ImportRow } from "@/lib/format";
import type { FormState, GuestRow } from "@/lib/types";
import { addGuest, emailBatch, emailLink, importGuests, regenerateLink, removeGuest, updateGuest } from "./actions";

const FILTERS = {
  All: () => true,
  Coming: (g: GuestRow) => g.reply?.attending === true,
  "Not coming": (g: GuestRow) => g.reply?.attending === false,
  "No reply": (g: GuestRow) => !g.reply,
} as const;

function GuestFields({ guest, roles }: { guest?: GuestRow; roles: string[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="field content-start">
        Name
        <input className="input" name="name" defaultValue={guest?.name} maxLength={120} placeholder="Maria Santos" autoComplete="off" data-refocus={guest ? undefined : true} required />
      </label>
      <label className="field content-start">
        Email (optional)
        <input className="input" type="email" name="email" defaultValue={guest?.email ?? ""} placeholder="maria@example.com" autoComplete="off" />
        <span className="hint">Needed only if you want to email their link.</span>
      </label>
      <Suggested label="Special role (optional)" options={roles.slice(0, 6)} name="role" list="guest-roles" defaultValue={guest?.special_role ?? ""} maxLength={60} autoComplete="off" />
      <Stepper label="Plus-ones" name="limit" min={0} max={10} defaultValue={guest?.plus_one_limit ?? 1} />
    </div>
  );
}

/** Two presses in the row, instead of a dialog. */
function Confirmed({ label, name, question, run }: { label: string; name?: string; question: string; run: () => Promise<FormState> }) {
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();

  return (
    <span className="flex flex-wrap items-center gap-2">
      {asking ? (
        <>
          <span className="font-bold">{question}</span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending}
            aria-busy={pending}
            onClick={() => start(async () => { setState(await run()); setAsking(false); })}
          >
            Yes
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setAsking(false)}>No</button>
        </>
      ) : (
        <button type="button" className="link" aria-label={name} onClick={() => { setState({}); setAsking(true); }}>{label}</button>
      )}
      <Notice {...state} />
    </span>
  );
}

/** On narrow screens each row stacks, and every cell names itself. */
const CELL = "px-3 py-2 align-top max-md:block max-md:px-0 max-md:py-1 max-md:before:block max-md:before:text-sm max-md:before:text-soft-plum max-md:before:content-[attr(data-label)]";

function Row({ eventId, guest, link, canEmail, roles }: { eventId: string; guest: GuestRow; link: string; canEmail: boolean; roles: string[] }) {
  const [copied, setCopied] = useState<FormState>({});
  const [editing, setEditing] = useState(false);
  const status = !guest.reply ? "No reply" : guest.reply.attending ? "Coming" : "Not coming";
  const names = guest.reply?.plusOnes ?? [];

  return (
    <>
      <tr role="row" className="border-b border-edge max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:py-3">
        <th role="rowheader" scope="row" className="px-3 py-2 text-left align-top break-words max-md:col-span-2 max-md:px-0 max-md:py-0 max-md:text-lg">
          {guest.name}
          {guest.email && <span className="hint block break-all">{guest.email}</span>}
        </th>
        <td role="cell" data-label="Role" className={`${CELL} ${guest.special_role ? "" : "max-md:hidden"}`}>
          <span className={guest.special_role ? "font-bold break-words" : "text-soft-plum"}>{guest.special_role ?? "None"}</span>
        </td>
        <td role="cell" data-label="Reply" className={CELL}>
          <div>
            <span className={guest.reply?.attending ? "font-bold text-success" : "text-soft-plum"}>{status}</span>
            {guest.reply?.message && <p className="hint break-words">&ldquo;{guest.reply.message}&rdquo;</p>}
          </div>
        </td>
        <td role="cell" data-label="Plus-ones" className={CELL}>
          <div>
            {names.length} of {guest.plus_one_limit}
            {names.length > 0 && (
              <ul aria-label={`${guest.name}'s plus-ones`}>
                {names.map((n, i) => <li key={i} className="font-bold break-words">{n}</li>)}
              </ul>
            )}
          </div>
        </td>
        <td role="cell" data-label="Emailed" className={CELL}>
          <span className={guest.emailed_at ? "" : "text-soft-plum"}>
            {guest.emailed_at
              ? new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" }).format(new Date(guest.emailed_at))
              : "Not yet"}
          </span>
        </td>
        <td role="cell" className="px-3 py-1 align-top max-md:col-span-2 max-md:px-0">
          <div className="flex flex-wrap items-center gap-x-4 md:flex-nowrap md:whitespace-nowrap">
            <button
              type="button"
              className="link"
              aria-label={`Copy link for ${guest.name}`}
              onClick={() =>
                navigator.clipboard.writeText(link).then(
                  () => setCopied({ ok: "Link copied." }),
                  () => setCopied({ error: `Couldn't copy. The link is ${link}` }),
                )
              }
            >
              Copy link
            </button>
            {canEmail && guest.email && (
              <Confirmed
                label="Email link"
                name={`Email link to ${guest.email}`}
                question={`Email ${guest.name} their link?`}
                run={() => emailLink(eventId, guest.id)}
              />
            )}
            <button type="button" className="link min-w-11 justify-center" aria-expanded={editing} aria-label={`${editing ? "Close" : "Edit"} ${guest.name}`} onClick={() => setEditing(!editing)}>
              {editing ? "Close" : "Edit"}
            </button>
          </div>
          <Notice {...copied} />
        </td>
      </tr>
      {editing && (
        <tr role="row" className="border-b border-edge bg-mist max-md:block">
          <td role="cell" colSpan={6} className="p-3 max-md:block">
            <div className="grid gap-4">
              <ActionForm action={updateGuest.bind(null, eventId, guest.id)} submit="Save" resetOnOk={false}>
                <GuestFields guest={guest} roles={roles} />
              </ActionForm>
              <div className="flex flex-wrap gap-x-6">
                <Confirmed label="Make a new link" question="The old link will stop working. Continue?" run={() => regenerateLink(eventId, guest.id)} />
                <Confirmed label="Remove guest" question={`Remove ${guest.name} and their reply?`} run={() => removeGuest(eventId, guest.id)} />
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/** Emails everyone not yet sent their link, a few at a time so long lists don't time out. */
function BulkEmail({ eventId, pending }: { eventId: string; pending: number }) {
  const [asking, setAsking] = useState(false);
  const [progress, setProgress] = useState("");
  const [state, setState] = useState<FormState>({});
  const [failed, setFailed] = useState<string[]>([]);
  const [sending, start] = useTransition();

  const send = () =>
    start(async () => {
      setAsking(false);
      setState({});
      setFailed([]);
      let sent = 0;
      const skip: string[] = [];
      const names: string[] = [];
      try {
        for (;;) {
          setProgress(`Sending… ${sent} sent so far. Keep this page open.`);
          const batch = await emailBatch(eventId, skip);
          sent += batch.sent;
          skip.push(...batch.failed.map((f) => f.id));
          names.push(...batch.failed.map((f) => f.name));
          setFailed([...names]);
          const summary = `${sent} sent.${batch.remaining > 0 ? ` ${batch.remaining} still to send.` : ""}`;
          if (batch.stopped) return setState({ error: `${summary} ${batch.stopped}` });
          if (batch.remaining === 0) return setState({ ok: summary });
        }
      } catch {
        setState({ error: `${sent} sent. Sending stopped. Press the button again to send the rest.` });
      } finally {
        setProgress("");
      }
    });

  return (
    <div className="grid gap-2 max-sm:col-span-2">
      {sending ? (
        <Busy label={progress} />
      ) : (
        pending > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {asking ? (
              <>
                <span className="font-bold">Email {pending} {pending === 1 ? "guest" : "guests"} their link?</span>
                <button type="button" className="btn btn-primary" onClick={send}>Send</button>
                <button type="button" className="btn btn-secondary" onClick={() => setAsking(false)}>Cancel</button>
              </>
            ) : (
              <button type="button" className="btn btn-secondary max-sm:w-full" onClick={() => setAsking(true)}>
                Email everyone not yet sent ({pending})
              </button>
            )}
          </div>
        )
      )}
      <Notice {...state} />
      {failed.length > 0 && <p className="text-error">Couldn&apos;t send to: {failed.join(", ")}. Check their addresses.</p>}
    </div>
  );
}

function Importer({ eventId, existing }: { eventId: string; existing: GuestRow[] }) {
  const [csv, setCsv] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  const names = new Set(existing.map((g) => g.name.toLowerCase()));
  const good = rows.filter((r) => r.guest);
  const bad = rows.filter((r) => r.error);
  const repeats = good.filter((r) => names.has(r.guest!.name.toLowerCase()));

  return (
    <div className="grid gap-3 py-3">
      <a className="link justify-self-start" download="guests-example.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent("name,email,plus-ones,role\nMaria Santos,maria@example.com,2,Bridesmaid\nJose Cruz,,0,\n")}`}>
        Download an example file
      </a>
      <label className="field">
        CSV file with columns name, email, plus-ones, role
        <input
          className="input"
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setState({});
            if (file.size > 500_000) return setState({ error: "That file is too large." });
            const content = await file.text();
            setCsv(content);
            setRows(readGuestCsv(content));
            e.target.value = "";
          }}
        />
      </label>
      {rows.length > 0 && (
        <>
          <p>
            {good.length} ready to add{bad.length > 0 && `, ${bad.length} skipped`}.
            {repeats.length > 0 && ` ${repeats.length} have the same name as someone already on the list.`}
          </p>
          {bad.length > 0 && (
            <ul className="text-error">
              {bad.slice(0, 20).map((r) => <li key={r.line}>Line {r.line}: {r.error}</li>)}
            </ul>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              className="btn btn-primary"
              disabled={pending || good.length === 0}
              aria-busy={pending}
              onClick={() =>
                start(async () => {
                  const result = await importGuests(eventId, csv);
                  setState(result);
                  if (result.ok) setRows([]);
                })
              }
            >
              {pending ? "Adding…" : `Add ${good.length} guests`}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setRows([])}>Cancel</button>
          </div>
        </>
      )}
      <Notice {...state} />
    </div>
  );
}

export function GuestList({
  eventId,
  guests,
  base,
  published,
  roles,
}: {
  eventId: string;
  guests: GuestRow[];
  base: string;
  published: boolean;
  roles: string[];
}) {
  const [filter, setFilter] = useState<keyof typeof FILTERS>("All");
  const [search, setSearch] = useState("");
  // Open from the start on an empty list, and stays as the organizer leaves it.
  const [adding, setAdding] = useState(guests.length === 0);
  const coming = guests.filter(FILTERS.Coming);
  const extra = coming.reduce((sum, g) => sum + g.reply!.plusOnes.length, 0);
  const waiting = guests.filter(FILTERS["No reply"]).length;
  const needle = search.trim().toLowerCase();
  const shown = guests.filter(
    (g) => FILTERS[filter](g) && (!needle || `${g.name} ${g.email ?? ""} ${g.special_role ?? ""} ${g.reply?.plusOnes.join(" ") ?? ""}`.toLowerCase().includes(needle)),
  );

  return (
    <div className="grid gap-4">
      {/* Offered under every role field; any other wording is fine too. */}
      <datalist id="guest-roles">
        {roles.map((role) => <option key={role} value={role} />)}
      </datalist>
      <p className="max-w-prose font-display text-2xl font-bold">
        {guests.length === 0
          ? "No guests yet. Add someone, or import a list."
          : `${coming.length + extra} coming, including ${extra} ${extra === 1 ? "plus-one" : "plus-ones"}. ${waiting} ${waiting === 1 ? "guest hasn't" : "guests haven't"} replied.`}
      </p>

      <div className="flex flex-wrap items-start gap-3 max-sm:grid max-sm:grid-cols-2 max-sm:[&>a]:justify-center">
        <details className="open:w-full max-sm:open:col-span-2" open={adding} onToggle={(e) => setAdding(e.currentTarget.open)}>
          <summary className="btn btn-primary max-sm:w-full">Add a guest</summary>
          <ActionForm action={addGuest.bind(null, eventId)} submit="Add guest" className="grid gap-3 py-3">
            <GuestFields roles={roles} />
          </ActionForm>
        </details>
        <details className="open:w-full max-sm:open:col-span-2">
          <summary className="btn btn-secondary max-sm:w-full">Import a list</summary>
          <Importer eventId={eventId} existing={guests} />
        </details>
        {guests.length > 0 && <a className="btn btn-secondary" href={`/events/${eventId}/export`}>Export CSV</a>}
        {published && <BulkEmail eventId={eventId} pending={guests.filter((g) => g.email && !g.emailed_at).length} />}
      </div>


      {guests.length > 0 && (
        <>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <div role="group" aria-label="Filter by reply" className="flex flex-wrap gap-2">
              {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((key) => (
                <button key={key} type="button" aria-pressed={filter === key} className="chip" onClick={() => setFilter(key)}>
                  {key} ({guests.filter(FILTERS[key]).length})
                </button>
              ))}
            </div>
            <label className="field w-full sm:w-72">
              Search
              <input className="input" type="search" placeholder="Name, email or role" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
          </div>
          {shown.length === 0 && <p>No guests match.</p>}
          {shown.length > 0 && (
            // Roles are spelled out because the stacked phone layout would otherwise drop them.
            <table role="table" className="w-full border-collapse text-left max-md:block">
              <caption className="sr-only">Guests</caption>
              <thead role="rowgroup" className="max-md:sr-only">
                <tr role="row" className="bg-mist">
                  {["Guest", "Role", "Reply", "Plus-ones", "Emailed", "Actions"].map((heading) => (
                    <th key={heading} role="columnheader" scope="col" className="px-3 py-2 text-[0.9375rem]">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody role="rowgroup" className="max-md:block">
                {shown.map((g) => <Row key={g.id} eventId={eventId} guest={g} link={`${base}/${g.code}`} canEmail={published} roles={roles} />)}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}
