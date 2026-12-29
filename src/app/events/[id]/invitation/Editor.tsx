"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Poster } from "@/components/Poster";
import { Notice } from "@/components/ui";
import { colourProps } from "@/lib/themes";
import { FONTS, type EventRow, type Font, type FormState } from "@/lib/types";
import { checkSlug, saveInvitation } from "./actions";
import { Decorations } from "./Decorations";
import { parseAttire } from "@/lib/attire";
import { AttireFields } from "./AttireFields";
import { PalettePicker } from "./PalettePicker";
import { ThemePicker } from "./ThemePicker";
import { VenueField } from "./VenueField";

export function Editor({
  event,
  photo,
  decor,
  mapsKey,
}: {
  event: EventRow;
  photo: string | null;
  decor: { path: string; url: string }[];
  mapsKey: string;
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
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div role="group" aria-label="View" className="flex gap-2 lg:hidden">
        {(["edit", "preview"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} className={`btn ${view === v ? "btn-primary" : "btn-secondary"}`} onClick={() => setView(v)}>
            {v === "edit" ? "Edit" : "Preview"}
          </button>
        ))}
      </div>

      <div className={`${view === "edit" ? "grid" : "hidden"} content-start gap-6 lg:grid`}>
      <form
        className="grid content-start gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => save(data));
        }}
      >
        <label className="field">
          Event name
          <input className="input" maxLength={80} required {...field("name")} />
        </label>
        <label className="field">
          Custom address
          <input className="input" maxLength={50} required {...field("slug")} />
          <span className="hint break-all">Guests will see /{draft.slug}. Old addresses keep redirecting.</span>
        </label>
        {draft.slug !== event.slug && <Notice {...slugState} />}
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
        <label className="field">
          Host message (optional)
          <textarea className="input" rows={4} maxLength={400} {...field("message")} />
          <span className="hint">{draft.message.length} of 400</span>
        </label>
        <AttireFields
          dressCode={draft.dress_code}
          colours={draft.attire}
          onChange={(next) => { setDraft((d) => ({ ...d, ...next })); setDirty(true); }}
        />
        <label className="field">
          Reply by (optional)
          <input className="input" type="date" max={draft.event_date} {...field("reply_by")} />
        </label>
        <ThemePicker value={draft} onChange={(next) => { setDraft((d) => ({ ...d, ...next })); setDirty(true); }} />
        <input type="hidden" name="theme" value={draft.theme} />
        <input type="hidden" name="ink" value={draft.ink} />
        <PalettePicker look={draft} value={draft.palette} onChange={(palette) => { setDraft((d) => ({ ...d, palette })); setDirty(true); }} />
        <fieldset className="grid gap-2">
          <legend className="text-[0.9375rem] font-bold">Lettering</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(FONTS) as Font[]).map((font) => (
              <label key={font} data-font={font} className="flex min-h-12 items-center gap-2 rounded-pill border-2 border-plum-ink px-5">
                <input type="radio" name="font" value={font} checked={draft.font === font} onChange={() => { setDraft((d) => ({ ...d, font })); setDirty(true); }} />
                <span className="poster-type text-xl">{FONTS[font]}</span>
              </label>
            ))}
          </div>
        </fieldset>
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
        <button type="submit" className="btn btn-primary justify-self-start" disabled={pending} aria-busy={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        {dirty ? <p className="font-bold">You have unsaved changes.</p> : <Notice ok={state.ok} />}
        {state.error && <Notice error={state.error} />}
      </form>
      <Decorations eventId={event.id} photos={decor} />
      </div>

      <section aria-label="Preview" className={`${view === "preview" ? "block" : "hidden"} lg:block`}>
        <div {...colourProps(draft)} className="rounded-md bg-event p-6 text-on-event lg:sticky lg:top-4">
          <Poster preview event={draft} photo={shownPhoto} decor={decor.map((d) => d.url)} greeting="Hi Sam, save the date." />
        </div>
      </section>
    </div>
  );
}
