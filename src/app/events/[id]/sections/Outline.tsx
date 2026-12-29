"use client";

import { useEffect, useRef, useState } from "react";
import { PLACES, type Place } from "@/lib/designs";
import { SECTION_NAMES, type Section } from "@/lib/sections";

type Spot = { place: Place; before: string | null };

/** What the invitation already shows just above each spot, so organizers can picture it. */
const AFTER: Partial<Record<Place, string>> = {
  headline: "Headline and date",
  message: "Your message",
  map: "Venue map",
  attire: "Attire",
  end: "Photos",
  reply: "Reply card",
};

export const nameOf = (section: Section, sections: Section[]) => section.title || `${SECTION_NAMES[section.type]} ${sections.findIndex((s) => s.id === section.id) + 1}`;

/** The page from top to bottom. Drag a section by its handle, or step it with the arrows. */
export function Outline({ sections, busy, onPlace }: { sections: Section[]; busy: boolean; onPlace: (id: string, place: Place, before: string | null) => void }) {
  const [drag, setDrag] = useState<{ id: string; over: Spot | null } | null>(null);
  const places = Object.keys(PLACES) as Place[];
  const pointer = useRef({ x: 0, y: 0 });
  const dragging = drag?.id;
  const here = (place: Place) => sections.filter((s) => s.place === place);

  /** Every position a section could take, top to bottom, leaving itself out. */
  const spots = (id: string): Spot[] =>
    places.flatMap((place) => [...here(place).filter((s) => s.id !== id).map((s) => ({ place, before: s.id })), { place, before: null }]);

  const step = (section: Section, by: 1 | -1) => {
    const all = spots(section.id);
    const list = here(section.place);
    const next = list[list.findIndex((s) => s.id === section.id) + 1]?.id ?? null;
    const at = all.findIndex((s) => s.place === section.place && s.before === next);
    const to = all[at + by];
    if (to) onPlace(section.id, to.place, to.before);
  };

  /** The position under the pointer: above a section's middle goes before it, below goes after. */
  const under = (id: string, x: number, y: number): Spot | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-place]");
    if (!el) return null;
    const place = el.dataset.place as Place;
    const target = el.dataset.id;
    if (!target) return { place, before: null };
    const others = here(place).filter((s) => s.id !== id);
    const at = others.findIndex((s) => s.id === target);
    if (at < 0) return null;
    const box = el.getBoundingClientRect();
    return { place, before: y < box.top + box.height / 2 ? target : (others[at + 1]?.id ?? null) };
  };

  // The outline can be taller than the screen, so the page scrolls while a section is held near an edge.
  useEffect(() => {
    if (!dragging) return;
    const timer = setInterval(() => {
      const { x, y } = pointer.current;
      const by = y < 90 ? -14 : y > innerHeight - 90 ? 14 : 0;
      if (!by) return;
      scrollBy({ top: by, behavior: "instant" });
      setDrag((d) => d && { ...d, over: under(d.id, x, y) });
    }, 16);
    return () => clearInterval(timer);
  });

  const isOver = (place: Place, before: string | null) => drag?.over?.place === place && drag.over.before === before;

  return (
    <section aria-labelledby="outline-heading" className="grid gap-2">
      <h2 id="outline-heading" className="text-xl">Where they sit on the page</h2>
      <p className="hint">Drag a section by its handle, or use the arrows. The page reads from top to bottom.</p>
      <ol aria-label="Page outline" className="grid gap-1">
        {places.map((place) => (
          <li key={place} className="grid gap-1">
            {AFTER[place] && <p className="rounded-sm bg-mist px-3 py-1 text-sm text-soft-plum">{AFTER[place]}</p>}
            <p data-place={place} data-over={isOver(place, null) || undefined} className="drop-spot">{PLACES[place]}</p>
            {here(place).length > 0 && (
              <ul className="grid gap-1">
                {here(place).map((section) => {
                  const name = nameOf(section, sections);
                  return (
                    <li
                      key={section.id}
                      data-place={place}
                      data-id={section.id}
                      data-over={isOver(place, section.id) || undefined}
                      className={`outline-item ${drag?.id === section.id ? "opacity-50" : ""}`}
                    >
                      <span
                        aria-hidden
                        data-handle
                        className="grid size-11 shrink-0 cursor-grab touch-none place-items-center select-none"
                        onPointerDown={(e) => {
                          if (busy || e.button !== 0) return;
                          e.preventDefault();
                          e.currentTarget.setPointerCapture(e.pointerId);
                          pointer.current = { x: e.clientX, y: e.clientY };
                          setDrag({ id: section.id, over: null });
                        }}
                        onPointerMove={(e) => {
                          pointer.current = { x: e.clientX, y: e.clientY };
                          if (drag) setDrag({ ...drag, over: under(drag.id, e.clientX, e.clientY) });
                        }}
                        onPointerUp={(e) => {
                          const to = drag && under(drag.id, e.clientX, e.clientY);
                          setDrag(null);
                          if (to) onPlace(section.id, to.place, to.before);
                        }}
                        onPointerCancel={() => setDrag(null)}
                      >
                        &#8942;&#8942;
                      </span>
                      <span className="min-w-0 flex-1 font-bold break-words">{name}</span>
                      <button type="button" className="tool w-11" disabled={busy} aria-label={`Move ${name} up`} onClick={() => step(section, -1)}>&uarr;</button>
                      <button type="button" className="tool w-11" disabled={busy} aria-label={`Move ${name} down`} onClick={() => step(section, 1)}>&darr;</button>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
