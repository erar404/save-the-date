/** Tables and who sits at them. Pure, so it can be tested. */

export const MAX_TABLES = 60;
export const MAX_SEATS = 20;

export type Table = { id: string; name: string; seats: number };
export type Place = { table: string; seat: number };
export type Plan = { mode: "auto" | "manual"; tables: Table[]; seats: Record<string, Place> };

/** One body needing a chair: a guest, or one of their plus-ones. */
export type Person = { key: string; party: string; name: string; role: string | null; host: string | null };

export const EMPTY_PLAN: Plan = { mode: "auto", tables: [], seats: {} };

const chair = (p: Place) => `${p.table}#${p.seat}`;

/** Reads a stored or submitted plan, dropping anything malformed, out of range or double booked. */
export function parsePlan(raw: unknown): Plan {
  const input = (raw ?? {}) as { mode?: unknown; tables?: unknown; seats?: unknown };
  const tables: Table[] = [];
  for (const item of Array.isArray(input.tables) ? input.tables.slice(0, MAX_TABLES) : []) {
    const { id, name, seats } = (item ?? {}) as Record<string, unknown>;
    if (typeof id !== "string" || !/^[\w-]{1,40}$/.test(id) || tables.some((t) => t.id === id)) continue;
    if (!Number.isInteger(seats) || (seats as number) < 1 || (seats as number) > MAX_SEATS) continue;
    tables.push({ id, name: typeof name === "string" ? name.slice(0, 40) : "", seats: seats as number });
  }
  const seats: Record<string, Place> = {};
  const taken = new Set<string>();
  for (const [key, value] of Object.entries(typeof input.seats === "object" && input.seats ? input.seats : {})) {
    const { table, seat } = (value ?? {}) as Record<string, unknown>;
    const found = tables.find((t) => t.id === table);
    if (!/^[\w-]{1,40}:\d{1,2}$/.test(key) || !found) continue;
    if (!Number.isInteger(seat) || (seat as number) < 1 || (seat as number) > found.seats) continue;
    const place = { table: found.id, seat: seat as number };
    if (taken.has(chair(place))) continue;
    taken.add(chair(place));
    seats[key] = place;
  }
  return { mode: input.mode === "manual" ? "manual" : "auto", tables, seats };
}

/** Everyone who said yes, each plus-one counted as their own person. */
export function peopleOf(
  guests: { id: string; name: string; special_role: string | null; reply: { attending: boolean; plusOnes: string[] } | null }[],
): Person[] {
  return guests.flatMap((g) =>
    g.reply?.attending
      ? [
          { key: `${g.id}:0`, party: g.id, name: g.name, role: g.special_role, host: null },
          ...g.reply.plusOnes.map((name, i) => ({ key: `${g.id}:${i + 1}`, party: g.id, name, role: null, host: g.name })),
        ]
      : [],
  );
}

/** Frees the chairs of anyone who is no longer coming. */
export function reconcile(plan: Plan, people: Person[]): Plan {
  const coming = new Set(people.map((p) => p.key));
  return { ...plan, seats: Object.fromEntries(Object.entries(plan.seats).filter(([key]) => coming.has(key))) };
}

/** Free chair numbers at a table, preferring a run of neighbouring ones long enough for the group. */
function freeSeats(table: Table, seats: Plan["seats"], want: number) {
  const taken = new Set(Object.values(seats).filter((p) => p.table === table.id).map((p) => p.seat));
  const free = Array.from({ length: table.seats }, (_, i) => i + 1).filter((n) => !taken.has(n));
  const run = free.findIndex((n, i) => free[i + want - 1] === n + want - 1);
  return run < 0 ? free : [...free.slice(run), ...free.slice(0, run)];
}

/**
 * Seats everyone without a chair. A party stays together at the table it fills best; larger parties
 * go first, and people sharing a role are considered one after another so they tend to land nearby.
 * A party only splits when no single table can hold it.
 */
export function autoAssign(plan: Plan, people: Person[], { fromScratch = false } = {}): Plan {
  const seats = fromScratch ? {} : { ...reconcile(plan, people).seats };
  const parties = new Map<string, Person[]>();
  for (const person of people.filter((p) => !seats[p.key]))
    parties.set(person.party, [...(parties.get(person.party) ?? []), person]);
  const role = (party: Person[]) => party.find((p) => p.role)?.role ?? "\uffff";
  const queue = [...parties.values()].sort((a, b) => b.length - a.length || role(a).localeCompare(role(b)));

  for (const party of queue) {
    let waiting = party;
    while (waiting.length) {
      const room = plan.tables
        .map((table) => {
          const free = table.seats - Object.values(seats).filter((p) => p.table === table.id).length;
          // Beside others already in the same party.
          const kin = people.some((p) => p.party === waiting[0].party && seats[p.key]?.table === table.id);
          return { table, free, kin };
        })
        .filter((r) => r.free > 0);
      if (!room.length) break;
      const fits = room.filter((r) => r.free >= waiting.length).sort((a, b) => Number(b.kin) - Number(a.kin) || a.free - b.free);
      const pick = fits[0] ?? room.sort((a, b) => Number(b.kin) - Number(a.kin) || b.free - a.free)[0];
      const chairs = freeSeats(pick.table, seats, Math.min(waiting.length, pick.free));
      waiting.slice(0, chairs.length).forEach((person, i) => (seats[person.key] = { table: pick.table.id, seat: chairs[i] }));
      waiting = waiting.slice(chairs.length);
    }
  }
  return { ...plan, seats };
}

/** Guests whose party ended up at more than one table. */
export function splitParties(plan: Plan, people: Person[]) {
  const tables = new Map<string, Set<string>>();
  for (const p of people) {
    const place = plan.seats[p.key];
    if (place) tables.set(p.party, (tables.get(p.party) ?? new Set()).add(place.table));
  }
  return people.filter((p) => !p.host && (tables.get(p.party)?.size ?? 0) > 1).map((p) => p.name);
}
