import type { Person, Plan, Table } from "@/lib/seating";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join("");

/** Each table from above, its chairs around it. Tap a chair to move someone there. */
export function FloorView({
  plan,
  people,
  picked,
  onSeat,
}: {
  plan: Plan;
  people: Person[];
  /** The person waiting to be placed, if any. */
  picked: Person | null;
  onSeat: (table: Table, seat: number, occupant: Person | null) => void;
}) {
  const sitting = new Map(people.flatMap((p) => (plan.seats[p.key] ? [[`${plan.seats[p.key].table}#${plan.seats[p.key].seat}`, p] as const] : [])));

  return (
    <ul aria-label="Floor view" className="flex flex-wrap items-start justify-center gap-6">
      {plan.tables.map((table) => {
        const used = people.filter((p) => plan.seats[p.key]?.table === table.id).length;
        return (
          <li key={table.id} className="floor-table" style={{ "--size": `${Math.max(14, table.seats * 1.2 + 4)}rem`, "--chairs": table.seats } as React.CSSProperties}>
            <p className="floor-top">
              <span className="font-bold break-words">{table.name || "Table"}</span>
              <span className="text-sm tabular-nums">
                {used} of {table.seats}
              </span>
            </p>
            {Array.from({ length: table.seats }, (_, i) => {
              const seat = i + 1;
              const who = sitting.get(`${table.id}#${seat}`) ?? null;
              const angle = (i / table.seats) * Math.PI * 2 - Math.PI / 2;
              const where = `${table.name || "Table"}, seat ${seat}`;
              // Starts with what the chair shows, so it can be asked for by voice.
              const label = who ? `${initials(who.name)}, ${who.name}, ${where}` : `${where}: empty`;
              return (
                <button
                  key={seat}
                  type="button"
                  className="floor-seat"
                  data-taken={who ? "" : undefined}
                  aria-pressed={!!who && who.key === picked?.key}
                  aria-label={label}
                  // Rounded, so the server and the browser write the same numbers.
                  style={{ left: `${(50 + 40 * Math.cos(angle)).toFixed(2)}%`, top: `${(50 + 40 * Math.sin(angle)).toFixed(2)}%` }}
                  onClick={() => onSeat(table, seat, who)}
                  // Escape puts the name away without moving focus.
                  onKeyDown={(e) => e.key === "Escape" && e.currentTarget.setAttribute("data-quiet", "")}
                  onBlur={(e) => e.currentTarget.removeAttribute("data-quiet")}
                  onPointerLeave={(e) => e.currentTarget.removeAttribute("data-quiet")}
                >
                  {who ? initials(who.name) : seat}{" "}
                  {/* Chairs on either side open their name inwards, so it stays on screen. */}
                  <span aria-hidden className="seat-name" data-side={Math.cos(angle) < -0.3 ? "left" : Math.cos(angle) > 0.3 ? "right" : undefined}>
                    {who ? who.name : "Empty"}
                  </span>
                </button>
              );
            })}
          </li>
        );
      })}
    </ul>
  );
}
