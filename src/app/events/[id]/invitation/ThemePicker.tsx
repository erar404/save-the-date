"use client";

import { useState } from "react";
import { INK_COLOURS, lookOf, OCCASIONS, THEMES, themeOf, type Font, type Occasion } from "@/lib/themes";
import { INKS, type Ink } from "@/lib/types";

export type Look = { theme: string; ink: Ink; font: Font };

/** Premade designs by occasion, or a plain colour. Choosing a design also sets its lettering. */
export function ThemePicker({ value, onChange }: { value: Look; onChange: (next: Partial<Look>) => void }) {
  const [group, setGroup] = useState<Occasion | "plain">(themeOf(value)?.occasion ?? "plain");
  const groups = [...(Object.entries(OCCASIONS) as [Occasion, string][]), ["plain", "Plain colour"] as const];

  return (
    <fieldset className="grid min-w-0 gap-3">
      <legend className="mb-1 text-[0.9375rem] font-bold">Theme</legend>
      <div role="group" aria-label="Occasion" className="flex flex-wrap gap-2">
        {groups.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={group === key} className={`btn ${group === key ? "btn-primary" : "btn-secondary"}`} onClick={() => setGroup(key)}>
            {label}
          </button>
        ))}
      </div>

      {group === "plain" ? (
        <div className="flex flex-wrap gap-2">
          {INKS.map((ink) => (
            <label key={ink} data-ink={ink} className="flex min-h-12 items-center gap-2 rounded-pill border-2 border-plum-ink bg-event px-5 font-bold text-on-event capitalize">
              <input type="radio" name="look" checked={!value.theme && value.ink === ink} onChange={() => onChange({ theme: "", ink })} />
              {ink}
            </label>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
          {Object.entries(THEMES)
            .filter(([, theme]) => theme.occasion === group)
            .map(([id, theme]) => (
              <label key={id} data-font={theme.font} className="grid cursor-pointer content-start overflow-hidden rounded-md border-2 border-edge has-checked:border-plum-ink has-checked:ring-2 has-checked:ring-plum-ink">
                <span aria-hidden className="art art-small" style={{ background: theme.bg }} dangerouslySetInnerHTML={{ __html: lookOf({ theme: id }).art }} />
                <span className="flex min-h-12 items-center gap-2 px-3 py-1" style={{ background: theme.bg, color: theme.fg }}>
                  <input type="radio" name="look" checked={value.theme === id} onChange={() => onChange({ theme: id, font: theme.font })} />
                  <span className="poster-type text-lg leading-tight">{theme.name}</span>
                </span>
              </label>
            ))}
        </div>
      )}
      {value.theme && <p className="hint">Chosen: {themeOf(value)?.name}.</p>}
      {!value.theme && <p className="hint">Chosen: plain {value.ink in INK_COLOURS ? value.ink : "marigold"}.</p>}
    </fieldset>
  );
}
