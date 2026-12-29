"use client";

import { colourName, MAX_ATTIRE, type AttireColour } from "@/lib/attire";

export function AttireFields({
  dressCode,
  colours,
  onChange,
}: {
  dressCode: string;
  colours: AttireColour[];
  onChange: (next: { dress_code?: string; attire?: AttireColour[] }) => void;
}) {
  const set = (index: number, part: Partial<AttireColour>) => onChange({ attire: colours.map((c, i) => (i === index ? { ...c, ...part } : c)) });

  return (
    <fieldset className="grid min-w-0 gap-3">
      <legend className="mb-1 text-[0.9375rem] font-bold">Attire (optional)</legend>
      <label className="field">
        Dress code
        <input className="input" name="dress_code" maxLength={200} placeholder="Semi-formal, garden party…" value={dressCode} onChange={(e) => onChange({ dress_code: e.target.value })} />
      </label>
      {colours.length > 0 && (
        <ol className="grid gap-3">
          {colours.map((c, i) => (
            <li key={i} className="flex flex-wrap items-end gap-3">
              <label className="field">
                Colour {i + 1}
                <input type="color" className="h-12 w-20 cursor-pointer rounded-sm border border-edge bg-paper p-1" value={c.colour} onChange={(e) => set(i, { colour: e.target.value })} />
              </label>
              <label className="field min-w-40 flex-1">
                Who wears it (optional)
                <input className="input" maxLength={40} placeholder="Bridesmaids" value={c.label} onChange={(e) => set(i, { label: e.target.value })} />
              </label>
              <span className="hint flex min-h-12 items-center capitalize">{colourName(c.colour)}</span>
              <button type="button" className="link" onClick={() => onChange({ attire: colours.filter((_, at) => at !== i) })}>
                Remove<span className="sr-only"> colour {i + 1}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {colours.length < MAX_ATTIRE && (
        <button type="button" className="btn btn-secondary justify-self-start" onClick={() => onChange({ attire: [...colours, { colour: "#9caf88", label: "" }] })}>
          Add attire colour
        </button>
      )}
      <input type="hidden" name="attire" value={JSON.stringify(colours)} />
    </fieldset>
  );
}
