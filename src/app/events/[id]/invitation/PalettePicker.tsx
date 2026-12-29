"use client";

import { formatPalette, PALETTES, parsePalette, type Palette } from "@/lib/palette";
import { lookOf } from "@/lib/themes";

const PARTS = { bg: "Background", fg: "Text", accent: "Accent" } as const;

/** Colours on top of the chosen design: its own, a ready-made set, or three picked by hand. */
export function PalettePicker({
  look,
  value,
  onChange,
}: {
  look: { theme: string; ink: string };
  value: string;
  onChange: (palette: string) => void;
}) {
  const own = lookOf(look);
  const current = parsePalette(value) ?? { bg: own.bg, fg: own.fg, accent: own.accent };
  const asked = value.split(",")[1];
  const adjusted = !!value && asked !== current.fg;
  const set = (part: keyof Palette, colour: string) => {
    const [bg, fg, accent] = value ? value.split(",") : [own.bg, own.fg, own.accent];
    onChange(formatPalette({ bg, fg, accent, [part]: colour }));
  };

  return (
    <fieldset className="grid min-w-0 gap-3">
      <legend className="mb-1 text-[0.9375rem] font-bold">Colour palette</legend>
      <div className="flex flex-wrap gap-2">
        {[["Design's own", null] as const, ...Object.entries(PALETTES)].map(([name, palette]) => {
          const colours = palette ?? own;
          return (
            <label
              key={name}
              className="flex min-h-12 cursor-pointer items-center gap-2 rounded-pill border-2 border-edge px-4 font-bold has-checked:border-plum-ink has-checked:ring-2 has-checked:ring-plum-ink"
              style={{ background: colours.bg, color: colours.fg }}
            >
              <input type="radio" name="palette-choice" checked={palette ? value === formatPalette(palette) : !value} onChange={() => onChange(palette ? formatPalette(palette) : "")} />
              {name}
              <span aria-hidden className="size-4 rounded-pill" style={{ background: colours.accent }} />
            </label>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-4">
        {(Object.keys(PARTS) as (keyof Palette)[]).map((part) => (
          <label key={part} className="field">
            {PARTS[part]}
            <input
              type="color"
              className="h-12 w-24 cursor-pointer rounded-sm border border-edge bg-paper p-1"
              value={part === "fg" && value ? asked : current[part]}
              onChange={(e) => set(part, e.target.value)}
            />
          </label>
        ))}
      </div>
      <p role="status" className="hint">
        {adjusted ? "That text colour was hard to read on this background, so guests see a stronger shade of it." : "Pick any colours. Text is kept readable for you."}
      </p>
      <input type="hidden" name="palette" value={value} />
    </fieldset>
  );
}
