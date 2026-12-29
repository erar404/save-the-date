"use client";

import { useEffect, useState, useTransition } from "react";
import { Busy } from "@/components/Loading";
import { Notice } from "@/components/ui";
import { autoAssign, MAX_SEATS, MAX_TABLES, splitParties, type Person, type Place, type Plan, type Table } from "@/lib/seating";
import type { FormState } from "@/lib/types";
import { saveSeating } from "./actions";
import { FloorView } from "./FloorView";

export function SeatingPlanner({ eventId, people, initial }: { eventId: string; people: Person[]; initial: Plan }) {
  const [plan, setPlan] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [floor, setFloor] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [count, setCount] = useState("5");
  const [size, setSize] = useState("8");
  const [state, setState] = useState<FormState>({});
  const [saving, start] = useTransition();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (next: Plan) => {
    setPlan(next);
    setDirty(true);
    setState({});
  };

  const seated = people.filter((p) => plan.seats[p.key]).length;
  const chairs = plan.tables.reduce((sum, t) => sum + t.seats, 0);
  const split = splitParties(plan, people);
  const holder = picked ? (people.find((p) => p.key === picked) ?? null) : null;
  const tableName = (id: string) => plan.tables.find((t) => t.id === id)?.name || "Table";

  function addTables() {
    const many = Math.min(Math.max(Math.trunc(Number(count)) || 0, 0), MAX_TABLES - plan.tables.length);
    const seats = Math.min(Math.max(Math.trunc(Number(size)) || 0, 1), MAX_SEATS);
    let number = plan.tables.length;
    const added = Array.from({ length: many }, () => {
      number++;
      while (plan.tables.some((t) => t.name === `Table ${number}`)) number++;
      return { id: crypto.randomUUID(), name: `Table ${number}`, seats };
    });
    change({ ...plan, tables: [...plan.tables, ...added] });
  }

  function editTable(id: string, part: Partial<Table>) {
    const tables = plan.tables.map((t) => (t.id === id ? { ...t, ...part } : t));
    const limit = tables.find((t) => t.id === id)!.seats;
    // A smaller table gives up its highest chairs.
    change({ ...plan, tables, seats: Object.fromEntries(Object.entries(plan.seats).filter(([, p]) => p.table !== id || p.seat <= limit)) });
  }

  function removeTable(id: string) {
    change({ ...plan, tables: plan.tables.filter((t) => t.id !== id), seats: Object.fromEntries(Object.entries(plan.seats).filter(([, p]) => p.table !== id)) });
  }

  /** Puts a person in a chair; whoever was there swaps into their old one. */
  function place(key: string, to: Place | null) {
    const seats = { ...plan.seats };
    const from = seats[key];
    const other = to && Object.keys(seats).find((k) => k !== key && seats[k].table === to.table && seats[k].seat === to.seat);
    if (other) {
      if (from) seats[other] = from;
      else delete seats[other];
    }
    if (to) seats[key] = to;
    else delete seats[key];
    change({ ...plan, seats });
  }

  const openSeats = (table: string, key: string) => {
    const taken = new Set(Object.entries(plan.seats).filter(([k, p]) => k !== key && p.table === table).map(([, p]) => p.seat));
    return Array.from({ length: plan.tables.find((t) => t.id === table)?.seats ?? 0 }, (_, i) => i + 1).filter((n) => !taken.has(n));
  };

  const needle = search.trim().toLowerCase();
  const listed = people.filter((p) => !needle || `${p.name} ${p.host ?? ""} ${p.role ?? ""}`.toLowerCase().includes(needle));

  return (
    <div className="grid gap-8">
      <p className="max-w-prose font-display text-2xl font-bold">
        {seated} of {people.length} seated. {chairs} {chairs === 1 ? "chair" : "chairs"} at {plan.tables.length} {plan.tables.length === 1 ? "table" : "tables"}.
      </p>
      {people.length > chairs && plan.tables.length > 0 && (
        <p className="font-bold text-error">You need {people.length - chairs} more {people.length - chairs === 1 ? "chair" : "chairs"}.</p>
      )}

      <section aria-labelledby="tables-heading" className="grid gap-3">
        <h2 id="tables-heading" className="text-xl">Tables</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="field w-32">
            Tables to add
            <input className="input" type="number" min={1} max={MAX_TABLES} value={count} onChange={(e) => setCount(e.target.value)} />
          </label>
          <label className="field w-32">
            Seats at each
            <input className="input" type="number" min={1} max={MAX_SEATS} value={size} onChange={(e) => setSize(e.target.value)} />
          </label>
          <button type="button" className="btn btn-secondary" disabled={plan.tables.length >= MAX_TABLES} onClick={addTables}>Add tables</button>
        </div>
        {plan.tables.length > 0 && (
          <ul aria-label="Tables" className="grid gap-x-6 gap-y-3 md:grid-cols-2">
            {plan.tables.map((table, i) => (
              <li key={table.id} className="flex flex-wrap items-end gap-3">
                <label className="field min-w-32 flex-1">
                  Name of table {i + 1}
                  <input className="input" maxLength={40} value={table.name} onChange={(e) => editTable(table.id, { name: e.target.value })} />
                </label>
                <label className="field w-24">
                  Seats<span className="sr-only"> at table {i + 1}</span>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    max={MAX_SEATS}
                    value={table.seats}
                    onChange={(e) => {
                      const seats = Math.trunc(Number(e.target.value));
                      if (seats >= 1 && seats <= MAX_SEATS) editTable(table.id, { seats });
                    }}
                  />
                </label>
                <button type="button" className="link" onClick={() => removeTable(table.id)}>
                  Remove<span className="sr-only"> table {i + 1}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <label className="flex min-h-12 items-center gap-2 font-bold">
          <input type="checkbox" checked={floor} onChange={(e) => setFloor(e.target.checked)} />
          Show the floor view
        </label>
      </section>

      {floor && plan.tables.length > 0 && (
        <section aria-label="Floor" className="grid gap-3">
          <p className="hint">
            {holder ? `Tap a chair for ${holder.name}. A taken chair swaps the two.` : "Tap someone's chair to pick them up, or choose a person below."}
          </p>
          <FloorView
            plan={plan}
            people={people}
            picked={holder}
            onSeat={(table, seat, occupant) => {
              if (holder && holder.key !== occupant?.key) {
                place(holder.key, { table: table.id, seat });
                setPicked(null);
              } else setPicked(occupant && occupant.key !== picked ? occupant.key : null);
            }}
          />
        </section>
      )}

      <section aria-labelledby="seats-heading" className="grid gap-4">
        <h2 id="seats-heading" className="text-xl">Who sits where</h2>
        <fieldset className="flex flex-wrap gap-x-6">
          <legend className="sr-only">How to assign seats</legend>
          {(["auto", "manual"] as const).map((mode) => (
            <label key={mode} className="flex min-h-12 items-center gap-2 font-bold">
              <input type="radio" name="mode" checked={plan.mode === mode} onChange={() => change({ ...plan, mode })} />
              {mode === "auto" ? "Assign tables automatically" : "Pick each seat myself"}
            </label>
          ))}
        </fieldset>

        {people.length === 0 && <p>No one has said yes yet. People appear here as they reply.</p>}

        {plan.mode === "auto" && people.length > 0 && (
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" disabled={!plan.tables.length || seated === people.length} onClick={() => change(autoAssign(plan, people))}>
              Seat everyone without a chair
            </button>
            <button type="button" className="btn btn-secondary" disabled={!plan.tables.length || seated === 0} onClick={() => change(autoAssign(plan, people, { fromScratch: true }))}>
              Start over
            </button>
          </div>
        )}
        {split.length > 0 && <p className="font-bold">Split across tables: {split.join(", ")}.</p>}

        {people.length > 0 && (
          <>
            <label className="field max-w-sm">
              Find a person
              <input className="input" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <ul aria-label="People coming" className="grid">
              {listed.map((person) => {
                const at = plan.seats[person.key];
                return (
                  <li key={person.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-edge py-2">
                    <p className="min-w-40 flex-1">
                      <span className="font-bold break-words">{person.name}</span>
                      <span className="hint block">{person.host ? `With ${person.host}` : (person.role ?? "Guest")}</span>
                    </p>
                    {plan.mode === "auto" ? (
                      <p className={at ? "font-bold" : "text-soft-plum"}>{at ? `${tableName(at.table)}, seat ${at.seat}` : "Not seated"}</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <select
                          aria-label={`Table for ${person.name}`}
                          className="input w-44"
                          value={at?.table ?? ""}
                          onChange={(e) => {
                            const table = e.target.value;
                            place(person.key, table ? { table, seat: openSeats(table, person.key)[0] } : null);
                          }}
                        >
                          <option value="">Not seated</option>
                          {plan.tables.map((t) => (
                            <option key={t.id} value={t.id} disabled={!openSeats(t.id, person.key).length}>{t.name || "Table"}</option>
                          ))}
                        </select>
                        <select
                          aria-label={`Seat for ${person.name}`}
                          className="input w-28"
                          value={at?.seat ?? ""}
                          disabled={!at}
                          onChange={(e) => place(person.key, { table: at!.table, seat: Number(e.target.value) })}
                        >
                          {!at && <option value="">Seat</option>}
                          {at && openSeats(at.table, person.key).map((n) => <option key={n} value={n}>Seat {n}</option>)}
                        </select>
                      </div>
                    )}
                    {floor && (
                      <button type="button" className="link" aria-pressed={picked === person.key} onClick={() => setPicked(picked === person.key ? null : person.key)}>
                        {picked === person.key ? "Cancel" : "Move"}
                        <span className="sr-only"> {person.name}</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-4 border-t border-edge bg-paper py-3">
        <button
          type="button"
          className="btn btn-primary"
          disabled={saving}
          aria-busy={saving}
          onClick={() =>
            start(async () => {
              try {
                const result = await saveSeating(eventId, plan);
                setState(result);
                if (result.ok) setDirty(false);
              } catch {
                setState({ error: "Couldn't save the seating. Check your connection and try again." });
              }
            })
          }
        >
          {saving ? "Saving…" : "Save seating"}
        </button>
        {saving ? <Busy label="Saving…" /> : dirty ? <p className="font-bold">You have unsaved changes.</p> : <Notice {...state} />}
        {dirty && state.error && <Notice error={state.error} />}
      </div>
    </div>
  );
}
