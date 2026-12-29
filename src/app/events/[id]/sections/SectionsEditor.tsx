"use client";

import { startTransition, useActionState, useOptimistic, useState, useTransition } from "react";
import { placedSections } from "@/components/PageSections";
import { Poster, type PosterEvent } from "@/components/Poster";
import { Busy } from "@/components/Loading";
import { Notice } from "@/components/ui";
import { inPageOrder, MAX_SECTIONS, MAX_SLIDES, SECTION_NAMES, type Section, type SectionType } from "@/lib/sections";
import { shrink } from "@/lib/shrink";
import type { Place } from "@/lib/designs";
import { colourProps, themeOf, type Occasion } from "@/lib/themes";
import type { FormState } from "@/lib/types";
import type { Video } from "@/lib/youtube";
import { addSection, addSlide, findVideos, placeSection, removeSection, removeSlide, saveSection } from "./actions";
import { Outline } from "./Outline";
import { DesignPicker, ShapePicker } from "./Pickers";
import { RichEditor } from "./RichEditor";

type Photo = { path: string; url: string };

function VideoFields({ eventId, section, canSearch }: { eventId: string; section: Extract<Section, { type: "media" }>; canSearch: boolean }) {
  const [link, setLink] = useState(section.videoId ? `https://youtu.be/${section.videoId}` : "");
  const [query, setQuery] = useState("");
  const [videos, setVideos] = useState<Video[]>([]);
  const [status, setStatus] = useState("");
  const [searching, start] = useTransition();

  const search = () =>
    start(async () => {
      setStatus("Searching…");
      const result = await findVideos(eventId, query);
      setVideos(result.videos ?? []);
      setStatus(result.error ?? (result.videos!.length ? `${result.videos!.length} videos found.` : "No videos found."));
    });

  return (
    <>
      <fieldset className="flex flex-wrap gap-x-6">
        <legend className="text-[0.9375rem] font-bold">Show as</legend>
        {(["video", "music"] as const).map((mode) => (
          <label key={mode} className="flex min-h-11 items-center gap-2">
            <input type="radio" name="mode" value={mode} defaultChecked={section.mode === mode} />
            {mode === "video" ? "Full-width video" : "Compact music player"}
          </label>
        ))}
      </fieldset>
      {canSearch && (
        <div className="grid gap-2">
          <div className="flex flex-wrap items-end gap-2">
            <label className="field min-w-0 flex-1">
              Search YouTube
              <input
                className="input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  search();
                }}
              />
            </label>
            <button type="button" className="btn btn-secondary" disabled={searching} aria-busy={searching} onClick={search}>Search</button>
          </div>
          <p role="status" className="hint">{status}</p>
          {videos.length > 0 && (
            <ul className="rounded-sm border border-edge">
              {videos.map((video) => (
                <li key={video.id} className="border-b border-edge last:border-b-0">
                  <button
                    type="button"
                    className="flex min-h-16 w-full items-center gap-3 px-3 py-2 text-left hover:bg-mist"
                    onClick={() => {
                      setLink(`https://youtu.be/${video.id}`);
                      setVideos([]);
                      setStatus(`Chose "${video.title}". Press Save section.`);
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://i.ytimg.com/vi/${video.id}/default.jpg`} alt="" width={96} height={72} className="rounded-sm" />
                    <span className="min-w-0">
                      <span className="block font-bold break-words">{video.title}</span>
                      <span className="hint block">{video.channel}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <label className="field">
        YouTube link
        <input className="input" name="video" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/…" />
        <span className="hint">Guests press play themselves; nothing plays on its own.</span>
      </label>
    </>
  );
}

function Slides({ eventId, section, photos }: { eventId: string; section: Extract<Section, { type: "slider" }>; photos: Photo[] }) {
  const [state, setState] = useState<FormState>({});
  const [progress, setProgress] = useState("");
  const [pending, start] = useTransition();
  const urls = new Map(photos.map((p) => [p.path, p.url]));
  const room = MAX_SLIDES - section.photos.length;

  const add = (files: File[]) =>
    start(async () => {
      setState({});
      let added = 0;
      try {
        for (const [i, file] of files.slice(0, room).entries()) {
          setProgress(`Uploading ${i + 1} of ${Math.min(files.length, room)}…`);
          const data = new FormData();
          data.set("photo", await shrink(file));
          const result = await addSlide(eventId, section.id, data);
          if (result.error) return setState({ error: `${file.name}: ${result.error}` });
          added++;
        }
        setState(files.length > room ? { error: `Added ${added}. A slider holds ${MAX_SLIDES} photos.` } : { ok: `Added ${added}.` });
      } catch {
        setState({ error: "A photo couldn't be read or sent. Use JPEG, PNG or WebP and try again." });
      } finally {
        setProgress("");
      }
    });

  return (
    <>
      {section.photos.length > 0 && (
        <ol className="grid gap-3">
          {section.photos.map((photo, i) => (
            <li key={photo.path} className="flex flex-wrap items-end gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urls.get(photo.path)} alt="" className="size-20 rounded-sm object-cover" />
              <label className="field min-w-40 flex-1">
                Caption {i + 1} (optional)
                <input className="input" name={`caption:${photo.path}`} defaultValue={photo.caption} maxLength={120} />
              </label>
              <button type="button" className="link" disabled={pending} onClick={() => start(async () => setState(await removeSlide(eventId, section.id, photo.path)))}>
                Remove<span className="sr-only"> photo {i + 1}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {room > 0 && (
        <label className="field">
          Add pictures
          <input
            className="input"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={pending}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (files.length) add(files);
            }}
          />
          <span className="hint">Up to {MAX_SLIDES}. Pictures are saved as soon as you add them.</span>
        </label>
      )}
      {progress ? <Busy label={progress} /> : pending ? <Busy label="Working…" /> : <Notice {...state} />}
    </>
  );
}

function SectionForm({
  eventId,
  section,
  index,
  photos,
  canSearch,
  occasion,
}: {
  eventId: string;
  section: Section;
  index: number;
  photos: Photo[];
  canSearch: boolean;
  occasion?: Occasion;
}) {
  const [state, save, saving] = useActionState(saveSection.bind(null, eventId, section.id), {} as FormState);
  const [other, setOther] = useState<FormState>({});
  const [asking, setAsking] = useState(false);
  const [busy, start] = useTransition();
  const name = `${SECTION_NAMES[section.type]} ${index + 1}`;
  const run = (action: () => Promise<FormState>) => start(async () => setOther(await action()));

  return (
    <li className="border-t border-edge pt-4">
      <form
        aria-label={name}
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => save(data));
        }}
      >
        <h2 className="text-xl">{name}</h2>
        <label className="field">
          Heading (optional)
          <input className="input" name="title" defaultValue={section.title} maxLength={80} />
        </label>
        {section.type === "text" && <RichEditor name="body" initial={section.body} />}
        {section.type === "slider" && <Slides eventId={eventId} section={section} photos={photos} />}
        {section.type === "media" && <VideoFields eventId={eventId} section={section} canSearch={canSearch} />}
        {section.type !== "text" && <ShapePicker value={section.shape} occasion={occasion} forVideo={section.type === "media"} />}
        <DesignPicker value={section.design} occasion={occasion} />
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="btn btn-primary" disabled={saving} aria-busy={saving}>{saving ? "Saving…" : "Save section"}</button>
          {asking ? (
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-bold">Remove this section?</span>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(() => removeSection(eventId, section.id))}>Yes</button>
              <button type="button" className="btn btn-secondary" onClick={() => setAsking(false)}>No</button>
            </span>
          ) : (
            <button type="button" className="link" onClick={() => setAsking(true)}>Remove section</button>
          )}
        </div>
        {busy ? <Busy label="Working…" /> : <Notice {...state} />}
        {other.error && <Notice error={other.error} />}
      </form>
    </li>
  );
}

export function SectionsEditor({
  eventId,
  sections,
  photos,
  look,
  event,
  photo,
  decor,
  canSearch,
}: {
  eventId: string;
  sections: Section[];
  photos: Photo[];
  look: { bg: string; fg: string };
  event: PosterEvent;
  photo: string | null;
  decor: string[];
  canSearch: boolean;
}) {
  const [state, setState] = useState<FormState>({});
  const [adding, start] = useTransition();
  const [moving, move] = useTransition();
  // Shows a move at once, while the server saves it.
  const [shown, preview] = useOptimistic(sections, (list: Section[], to: { id: string; place: Place; before: string | null }) => {
    const section = list.find((s) => s.id === to.id)!;
    const rest = list.filter((s) => s.id !== to.id);
    const at = rest.findIndex((s) => s.id === to.before);
    rest.splice(at < 0 ? rest.length : at, 0, { ...section, place: to.place });
    return inPageOrder(rest);
  });
  const place = (id: string, spot: Place, before: string | null) =>
    move(async () => {
      preview({ id, place: spot, before });
      setState(await placeSection(eventId, id, spot, before));
    });
  const occasion = themeOf(event)?.occasion;
  const extra = placedSections({ sections: shown, photos, look, headings: "p" });

  return (
    <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_26rem] lg:grid-rows-[auto_auto_1fr]">
      <p className="max-w-prose lg:col-start-1">
        Optional extras on each guest&apos;s link. On a published event, saved changes appear right away.
      </p>
      {shown.length > 0 && (
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Outline sections={shown} busy={moving} onPlace={place} />
        </div>
      )}
      <div className="grid min-w-0 content-start gap-6 lg:col-start-1 lg:row-span-2 lg:row-start-2">
        {state.error && <Notice error={state.error} />}
        <ul className="grid gap-6">
          {shown.map((section, i) => (
            <SectionForm key={section.id} eventId={eventId} section={section} index={i} photos={photos} canSearch={canSearch} occasion={occasion} />
          ))}
        </ul>
        {sections.length < MAX_SECTIONS ? (
          <div role="group" aria-label="Add a section" className="flex flex-wrap gap-2 border-t border-edge pt-4">
            {(Object.entries(SECTION_NAMES) as [SectionType, string][]).map(([type, label]) => (
              <button key={type} type="button" className="btn btn-secondary" disabled={adding} onClick={() => start(async () => setState(await addSection(eventId, type)))}>
                Add {label.toLowerCase()}
              </button>
            ))}
          </div>
        ) : (
          <p className="hint">That&apos;s all {MAX_SECTIONS} sections.</p>
        )}
        {adding && <Busy label="Adding…" />}
      </div>

      <section aria-label="Preview of saved sections" className="min-w-0 lg:col-start-2 lg:row-start-3">
        <div {...colourProps(event)} className="grid min-w-0 gap-4 rounded-md bg-event p-4 text-on-event lg:sticky lg:top-16 lg:max-h-[80vh] lg:overflow-y-auto">
          <p className="font-bold">Preview of saved sections</p>
          <Poster preview event={event} photo={photo} decor={decor} greeting="Hi Sam, save the date." extra={extra} />
          <p className="rounded-md bg-paper p-4 text-center font-bold text-plum-ink">Reply card</p>
          {extra.reply}
        </div>
      </section>
    </div>
  );
}
