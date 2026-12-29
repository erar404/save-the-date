"use client";

import { useId, useRef, useState } from "react";

/** A number with a button on each side, so nobody has to type or aim at tiny arrows. */
export function Stepper({
  label,
  className = "w-40",
  onValue,
  ...input
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> & { label: React.ReactNode; onValue?: (value: string) => void }) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const step = (by: 1 | -1) => {
    const box = ref.current!;
    if (by === 1) box.stepUp();
    else box.stepDown();
    onValue?.(box.value);
  };

  return (
    <div className={`field content-start ${className}`}>
      <label id={`${id}-label`} htmlFor={id}>{label}</label>
      <div className="stepper">
        <button type="button" aria-label="Decrease" aria-describedby={`${id}-label`} onClick={() => step(-1)}>&minus;</button>
        <input {...input} id={id} ref={ref} type="number" inputMode="numeric" onChange={(e) => onValue?.(e.target.value)} />
        <button type="button" aria-label="Increase" aria-describedby={`${id}-label`} onClick={() => step(1)}>+</button>
      </div>
    </div>
  );
}

/** How much room is left, shown only once it starts to matter. */
export function Room({ used, max }: { used: number; max: number }) {
  return used < max * 0.6 ? null : <span className="hint">{max - used} characters left</span>;
}

/** A text box with tappable suggestions under it. Anything else can still be typed. */
export function Suggested({ label, options, ...input }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; options: string[] }) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div className="field content-start">
      <label htmlFor={id}>{label}</label>
      <input {...input} id={id} ref={ref} className="input" />
      {options.length > 0 && (
        <div role="group" aria-label="Suggestions" className="flex flex-wrap gap-2 pt-1">
          {options.map((option) => (
            <button key={option} type="button" className="chip" onClick={() => { ref.current!.value = option; }}>
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type Item = { id: string; words: string; group: string; node: React.ReactNode };

/** Search and group filters over rows the server has already drawn. */
export function Finder({ items, groups, label, empty }: { items: Item[]; groups?: string[]; label: string; empty: string }) {
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState(groups?.[0] ?? "");
  const needle = search.trim().toLowerCase();
  const shown = items.filter((i) => (!groups || i.group === group) && (!needle || i.words.toLowerCase().includes(needle)));

  return (
    <div className="grid gap-3">
      {items.length > 5 && (
        <label className="field max-w-sm">
          {label}
          <input className="input" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      )}
      {groups && items.some((i) => i.group !== groups[0]) && (
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button key={g} type="button" aria-pressed={group === g} className="chip" onClick={() => setGroup(g)}>
              {g} ({items.filter((i) => i.group === g).length})
            </button>
          ))}
        </div>
      )}
      {items.length > 0 && shown.length === 0 && <p>{empty}</p>}
      <ul>
        {shown.map((i) => <li key={i.id} className="border-b border-edge py-4">{i.node}</li>)}
      </ul>
    </div>
  );
}
