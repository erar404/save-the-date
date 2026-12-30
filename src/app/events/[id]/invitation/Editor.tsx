"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Trimmings } from "@/components/Trimmings";
import { Poster } from "@/components/Poster";
import { Notice } from "@/components/ui";
import { colourProps } from "@/lib/themes";
import { FONTS, TEXT_FONTS, type EventRow, type Font, type FormState, type TextFont } from "@/lib/types";
import { checkSlug, saveInvitation } from "./actions";
import { Decorations } from "./Decorations";
import { parseAttire } from "@/lib/attire";
import { AttireFields } from "./AttireFields";
import { PalettePicker } from "./PalettePicker";
import { ThemePicker } from "./ThemePicker";
import { VenueField } from "./VenueField";

const PARTS = [
  ["basics", "Basics"],
  ["when-where", "When and where"],
  ["words", "Words"],
  ["attire", "Attire"],
  ["look", "Look"],
  ["photos", "Photos"],
] as const;

const DEADLINES = [["1 week before", 7], ["2 weeks before", 14], ["1 month before", 30], ["No deadline", null]] as const;

/** A date string moved back, counted in UTC so the browser's time zone can't shift the day. */
const daysBefore = (date: string, days: number) => {
  const time = Date.parse(date);
  return Number.isNaN(time) ? "" : new Date(time - days * 86_400_000).toISOString().slice(0, 10);
};

function Part({ id, title }: { id: string; title: string }) {
  return <h2 id={id} className="mt-4 scroll-mt-32 border-b border-edge pb-1 text-xl first:mt-0">{title}</h2>;
}

export function Editor({
  event,
  photo,
  decor,
  mapsKey,
  site,
}: {
  event: EventRow;
  photo: string | null;
  decor: { path: string; url: string }[];
  mapsKey: string;
  site: string;
}) {
  const [draft, setDraft] = useState({
    name: event.name,
    slug: event.slug,
    event_date: event.event_date,
    event_time: event.event_time?.slice(0, 5) ?? "",
    venue: event.venue ?? "",
    venue_place_id: event.venue_place_id ?? "",
    message: event.message ?? "",
    photo_alt: event.photo_alt ?? "",
    ink: event.ink,
    font: event.font,
    text_font: event.text_font,
    theme: event.theme ?? "",
    palette: event.palette ?? "",
    dress_code: event.dress_code ?? "",
    attire: parseAttire(event.attire),
    reply_by: event.reply_by ?? "",
  });
  const [newPhoto, setNewPhoto] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [dirty, setDirty] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [slugState, setSlugState] = useState<FormState>({});
  const [state, save, pending] = useActionState(async (prev: FormState, data: FormData) => {
    const result = await saveInvitation(event.id, prev, data);
    if (result.ok) {
      // Forget the chosen file, so the next save doesn't upload it again.
      if (fileInput.current) fileInput.current.value = "";
      setNewPhoto(null);
      setRemovePhoto(false);
      setDirty(false);
    }
    return result;
  }, {});

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Checks the address shortly after typing stops.
  useEffect(() => {
    if (draft.slug === event.slug) return;
    let current = true;
    const timer = setTimeout(async () => {
      const result = await checkSlug(event.id, draft.slug);
      if (current) setSlugState(result);
    }, 400);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [draft.slug, event.id, event.slug]);

  const field = (key: Exclude<keyof typeof draft, "attire">) => ({
    name: key,
    value: draft[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setDraft((d) => ({ ...d, [key]: e.target.value }));
      setDirty(true);
    },
  });
  const shownPhoto = newPhoto ?? (removePhoto ? null : photo);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div role="group" aria-label="View" className="grid grid-cols-2 gap-2 lg:hidden">
        {(["edit", "preview"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} className={`btn ${view === v ? "btn-primary" : "btn-secondary"}`} onClick={() => setView(v)}>
            {v === "edit" ? "Edit" : "Preview"}
          </button>
        ))}
      </div>

      <div className={`${view === "edit" ? "grid" : "hidden"} min-w-0 content-start gap-6 lg:grid`}>
      <nav aria-label="Jump to" className="sticky top-0 z-10 flex gap-2 overflow-x-auto border-b border-edge bg-paper px-1 py-2 md:top-13">
        {PARTS.map(([id, label]) => <a key={id} href={`#${id}`} className="chip">{label}</a>)}
      </nav>
      <form
        id="invitation"
        className="grid content-start gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => save(data));
        }}
      >
        <Part id="basics" title="The basics" />
        <label className="field">
          Event name
          <input className="input" maxLength={80} required {...field("name")} />
        </label>
        <label className="field">
          Custom address
          <span className="affix">
            <span aria-hidden><bdi>{site}/</bdi></span>
            <input
              className="input"
              maxLength={50}
              required
              {...field("slug")}
              onChange={(e) => {
                setDraft((d) => ({ ...d, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }));
                setDirty(true);
              }}
            />
          </span>
          <span className="hint">Old addresses keep redirecting.</span>
        </label>
        {draft.slug !== event.slug && <Notice {...slugState} />}
        <Part id="when-where" title="When and where" />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field">
            Date
            <input className="input" type="date" required {...field("event_date")} />
          </label>
          <label className="field">
            Time (optional)
            <input className="input" type="time" {...field("event_time")} />
          </label>
        </div>
        <VenueField
          apiKey={mapsKey}
          name={draft.venue}
          placeId={draft.venue_place_id}
          onChange={(next) => { setDraft((d) => ({ ...d, ...next })); setDirty(true); }}
        />
        <Part id="words" title="Words and replies" />
        <label className="field">
          Host message (optional)
          <textarea className="input" rows={4} maxLength={400} placeholder="We'd love to celebrate with you." {...field("message")} />
          <span className="hint">{draft.message.length} of 400</span>
        </label>
        <div className="grid gap-2">
          <label className="field">
            Reply by (optional)
            <input className="input" type="date" max={draft.event_date} {...field("reply_by")} />
          </label>
          <div role="group" aria-label="Quick reply-by dates" className="flex flex-wrap gap-2">
            {DEADLINES.map(([label, days]) => {
              const date = days === null ? "" : daysBefore(draft.event_date, days);
              return (
                <button key={label} type="button" className="chip" aria-pressed={draft.reply_by === date} onClick={() => { setDraft((d) => ({ ...d, reply_by: date })); setDirty(true); }}>
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <Part id="attire" title="Attire (optional)" />
        <AttireFields
          dressCode={draft.dress_code}
          colours={draft.attire}
          onChange={(next) => { setDraft((d) => ({ ...d, ...next })); setDirty(true); }}
        />
        <Part id="look" title="Look" />
        <ThemePicker value={draft} onChange={(next) => { setDraft((d) => ({ ...d, ...next })); setDirty(true); }} />
        <input type="hidden" name="theme" value={draft.theme} />
        <input type="hidden" name="ink" value={draft.ink} />
        <PalettePicker look={draft} value={draft.palette} onChange={(palette) => { setDraft((d) => ({ ...d, palette })); setDirty(true); }} />
        <fieldset className="grid gap-2">
          <legend className="text-[0.9375rem] font-bold">Headline lettering</legend>
          <p className="hint">For the name, date, time and venue.</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(FONTS) as Font[]).map((font) => (
              <label key={font} data-font={font} className="flex min-h-12 items-center gap-2 rounded-pill border-2 border-plum-ink px-5">
                <input type="radio" name="font" value={font} checked={draft.font === font} onChange={() => { setDraft((d) => ({ ...d, font })); setDirty(true); }} />
                <span className="poster-type text-xl">{FONTS[font]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="text-[0.9375rem] font-bold">Text lettering</legend>
          <p className="hint">For the greeting, message, attire, page sections and reply card.</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TEXT_FONTS) as TextFont[]).map((font) => (
              <label key={font} className="flex min-h-12 items-center gap-2 rounded-pill border-2 border-plum-ink px-5">
                <input type="radio" name="text_font" value={font} checked={draft.text_font === font} onChange={() => { setDraft((d) => ({ ...d, text_font: font })); setDirty(true); }} />
                <span data-text-font={font} className="text-lg">{TEXT_FONTS[font]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Part id="photos" title="Photos" />
        <label className="field">
          Main photo (optional, JPEG, PNG or WebP up to 3 MB)
          <input
            className="input"
            type="file"
            name="photo"
            ref={fileInput}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setNewPhoto(file ? URL.createObjectURL(file) : null);
              setDirty(true);
            }}
          />
        </label>
        {photo && (
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" name="remove_photo" checked={removePhoto} onChange={(e) => { setRemovePhoto(e.target.checked); setDirty(true); }} />
            Remove the current photo
          </label>
        )}
        {shownPhoto && (
          <label className="field">
            Describe the photo
            <input className="input" maxLength={160} required {...field("photo_alt")} />
          </label>
        )}
      </form>
      <Decorations eventId={event.id} photos={decor} />
      {/* Stays in reach however far down the form the organizer is. */}
      <div className="savebar sticky bottom-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-edge bg-paper py-3">
        <button type="submit" form="invitation" className="btn btn-primary max-sm:w-full" disabled={pending} aria-busy={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        {dirty ? <p className="font-bold">You have unsaved changes.</p> : <Notice ok={state.ok} />}
        {state.error && <Notice error={state.error} />}
      </div>
      </div>

      <section aria-label="Preview" className={`${view === "preview" ? "block" : "hidden"} lg:block`}>
        <div {...colourProps(draft)} className="rounded-md bg-event text-on-event lg:sticky lg:top-16">
          <div className="trimmed trimmed-small overflow-clip rounded-md pt-6">
            <div className="px-2 pb-6">
              <Poster preview event={draft} photo={shownPhoto} decor={decor.map((d) => d.url)} greeting="Hi Sam, save the date." />
            </div>
            <Trimmings event={draft} />
          </div>
        </div>
      </section>
    </div>
  );
}
