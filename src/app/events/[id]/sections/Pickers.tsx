"use client";

import { bySuit, DESIGNS, SHAPES, type Design, type Shape } from "@/lib/designs";
import { OCCASIONS, type Occasion } from "@/lib/themes";

function Choices<K extends string>({
  legend,
  name,
  all,
  value,
  occasion,
  swatch,
}: {
  legend: string;
  name: string;
  all: Record<K, { name: string; suits: readonly Occasion[] }>;
  value: K;
  occasion?: Occasion;
  swatch: (key: K) => React.ReactNode;
}) {
  const { suited, others } = bySuit(all, occasion);
  const group = (keys: K[], title?: string) => (
    <div className="grid gap-1">
      {title && <span className="hint">{title}</span>}
      <div className="flex flex-wrap gap-2">
        {keys.map((key) => (
          <label key={key} className="pick">
            <input type="radio" name={name} value={key} defaultChecked={value === key} className="sr-only" />
            {swatch(key)}
            <span>{all[key].name}</span>
          </label>
        ))}
      </div>
    </div>
  );

  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-1 text-[0.9375rem] font-bold">{legend}</legend>
      {suited.length > 0 && group(suited, `Made for a ${OCCASIONS[occasion!].toLowerCase()}`)}
      {group(others, suited.length ? "Also works" : undefined)}
    </fieldset>
  );
}

export function DesignPicker({ value, occasion }: { value: Design; occasion?: Occasion }) {
  return <Choices legend="Layout design" name="design" all={DESIGNS} value={value} occasion={occasion} swatch={(key) => <span aria-hidden data-mini={key} className="mini" />} />;
}

export function ShapePicker({ value, occasion, forVideo }: { value: Shape; occasion?: Occasion; forVideo?: boolean }) {
  // A video can only be framed, never cut to a shape.
  const all = forVideo ? (Object.fromEntries(Object.entries(SHAPES).filter(([, s]) => s.video)) as typeof SHAPES) : SHAPES;
  return (
    <Choices legend={forVideo ? "Frame around the player" : "Picture shape"} name="shape" all={all} value={value} occasion={occasion} swatch={(key) => <span aria-hidden data-mini-shape={key} className="mini-shape" />} />
  );
}
