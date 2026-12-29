"use client";

import { useState, useTransition } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Notice } from "@/components/ui";
import { readGuestCsv, type ImportRow } from "@/lib/format";
import type { FormState, GuestRow } from "@/lib/types";
import { addGuest, emailLink, importGuests, regenerateLink, removeGuest, updateGuest } from "./actions";

const FILTERS = {
  All: () => true,
  Coming: (g: GuestRow) => g.reply?.attending === true,
  "Not coming": (g: GuestRow) => g.reply?.attending === false,
  "No reply": (g: GuestRow) => !g.reply,
} as const;

function GuestFields({ guest }: { guest?: GuestRow }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_1fr_8rem]">
      <label className="field">
        Name
        <input className="input" name="name" defaultValue={guest?.name} maxLength={120} required />
      </label>
      <label className="field">
        Email (optional)
        <input className="input" type="email" name="email" defaultValue={guest?.email ?? ""} />
      </label>
      <label className="field">
        Plus-ones
        <input className="input" type="number" name="limit" min={0} max={10} defaultValue={guest?.plus_one_limit ?? 1} />
      </label>
    </div>
  );
}

/** Two presses in the row, instead of a dialog. */
function Confirmed({ label, question, run }: { label: string; question: string; run: () => Promise<FormState> }) {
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
            onClick={() => start(async () => { setState(await run()); setAsking(false); })}
          >
            Yes
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setAsking(false)}>No</button>
        </>
      ) : (
        <button type="button" className="link" onClick={() => { setState({}); setAsking(true); }}>{label}</button>
      )}
      <Notice {...state} />
    </span>
  );
}

function Row({ eventId, guest, link, canEmail }: { eventId: string; guest: GuestRow; link: string; canEmail: boolean }) {
  const [copied, setCopied] = useState<FormState>({});
  const status = !guest.reply ? "No reply" : guest.reply.attending ? "Coming" : "Not coming";

  return (
    <li className="grid gap-1 border-b border-edge py-3">
      <div className="flex flex-wrap items-center gap-x-4">
        <span className="min-w-0 font-bold break-words">{guest.name}</span>
        <span className={guest.reply?.attending ? "font-bold text-success" : "text-soft-plum"}>{status}</span>
        <button
          type="button"
          className="link ml-auto"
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
      </div>
      <Notice {...copied} />
      {canEmail && guest.email && (
        <div>
          <Confirmed
            label={`Email link to ${guest.email}`}
            question={`Email ${guest.name} their link?`}
            run={() => emailLink(eventId, guest.id)}
          />
        </div>
      )}
      {guest.reply && guest.reply.plusOnes.length > 0 && <p className="hint">With {guest.reply.plusOnes.join(", ")}</p>}
      {guest.reply?.message && <p className="hint">&ldquo;{guest.reply.message}&rdquo;</p>}
      <details>
        <summary className="link">Edit<span className="sr-only"> {guest.name}</span></summary>
        <div className="grid gap-4 py-3">
          <ActionForm action={updateGuest.bind(null, eventId, guest.id)} submit="Save" resetOnOk={false}>
            <GuestFields guest={guest} />
          </ActionForm>
          <div className="flex flex-wrap gap-x-6">
            <Confirmed label="Make a new link" question="The old link will stop working. Continue?" run={() => regenerateLink(eventId, guest.id)} />
            <Confirmed label="Remove guest" question={`Remove ${guest.name} and their reply?`} run={() => removeGuest(eventId, guest.id)} />
          </div>
        </div>
      </details>
    </li>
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
      <label className="field">
        CSV file with columns name, email, plus-ones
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

export function GuestList({ eventId, guests, base, published }: { eventId: string; guests: GuestRow[]; base: string; published: boolean }) {
  const [filter, setFilter] = useState<keyof typeof FILTERS>("All");
  const [search, setSearch] = useState("");
  const coming = guests.filter(FILTERS.Coming);
  const extra = coming.reduce((sum, g) => sum + g.reply!.plusOnes.length, 0);
  const waiting = guests.filter(FILTERS["No reply"]).length;
  const needle = search.trim().toLowerCase();
  const shown = guests.filter(
    (g) => FILTERS[filter](g) && (!needle || `${g.name} ${g.email ?? ""}`.toLowerCase().includes(needle)),
  );

  return (
    <div className="grid gap-4">
      <p className="max-w-prose font-display text-2xl font-bold">
        {guests.length === 0
          ? "No guests yet. Add someone, or import a list."
          : `${coming.length + extra} coming, including ${extra} ${extra === 1 ? "plus-one" : "plus-ones"}. ${waiting} ${waiting === 1 ? "guest hasn't" : "guests haven't"} replied.`}
      </p>

      <div className="flex flex-wrap gap-x-6">
        <details className="w-full">
          <summary className="link">Add a guest</summary>
          <ActionForm action={addGuest.bind(null, eventId)} submit="Add guest" className="grid gap-3 py-3">
            <GuestFields />
          </ActionForm>
        </details>
        <details className="w-full">
          <summary className="link">Import a list</summary>
          <Importer eventId={eventId} existing={guests} />
        </details>
        <a className="link" href={`/events/${eventId}/export`}>Export CSV</a>
      </div>

      {guests.length > 0 && (
        <>
          <label className="field max-w-sm">
            Search
            <input className="input" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <div role="group" aria-label="Filter by reply" className="flex flex-wrap gap-2">
            {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                className={`btn ${filter === key ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setFilter(key)}
              >
                {key} ({guests.filter(FILTERS[key]).length})
              </button>
            ))}
          </div>
          {shown.length === 0 && <p>No guests match.</p>}
          <ul>
            {shown.map((g) => <Row key={g.id} eventId={eventId} guest={g} link={`${base}/${g.code}`} canEmail={published} />)}
          </ul>
        </>
      )}
    </div>
  );
}
