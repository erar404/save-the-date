import { LoadingImage } from "./LoadingMedia";
import { formatDate, formatTime } from "@/lib/format";
import { Art } from "./Art";
import { Attire } from "./Attire";
import { lookOf, themeOf } from "@/lib/themes";
import type { Place } from "@/lib/designs";

export type PosterEvent = {
  name: string;
  event_date: string;
  event_time?: string | null;
  venue?: string | null;
  message?: string | null;
  photo_alt?: string | null;
  font?: string;
  text_font?: string;
  theme?: string | null;
  ink?: string;
  palette?: string | null;
  dress_code?: string | null;
  attire?: unknown;
};

/** The invitation. Shared by the guest pages and the editor preview. */
export function Poster({
  event,
  photo,
  decor = [],
  greeting,
  role,
  teaser = false,
  action,
  map,
  extra = {},
  preview = false,
}: {
  event: PosterEvent;
  photo?: string | null;
  /** Extra snapshots. Purely decorative, so they have no descriptions. */
  decor?: string[];
  greeting?: string;
  /** This guest's task at the event. */
  role?: string | null;
  /** The public address. Pass only what it may show: nothing missing is announced as still to come. */
  teaser?: boolean;
  action?: React.ReactNode;
  /** Where the venue is, below the details. */
  map?: React.ReactNode;
  /** The organizer's page sections, each in its chosen spot. */
  extra?: Partial<Record<Place, React.ReactNode>>;
  preview?: boolean;
}) {
  const long = event.name.length > 32;
  const themed = themeOf(event);
  const look = lookOf(event);
  const layout = look.layout;
  // Enclosed layouts have less room for the name.
  const boxed = layout === "arch" || layout === "frame" || layout === "ticket" || layout === "band";
  const size = preview
    ? long ? "[--title:1.875rem]" : "[--title:2.75rem]"
    : long ? "[--title:clamp(3rem,9vw,4.5rem)]" : boxed ? "[--title:clamp(3.25rem,15vw,5.5rem)]" : "[--title:clamp(4rem,15vw,7.5rem)]";
  const Title = preview ? "p" : "h1";

  return (
    <div data-font={event.font ?? "poster"} data-text-font={event.text_font ?? "clear"} data-layout={layout} data-theme={look.motif} data-animate className="grid gap-5">
      {!themed && <div className="trim" aria-hidden />}
      {/* The key replays the entrance when the organizer changes the design or colours. */}
      <Art key={look.id} id={look.motif} svg={look.art} />
      {extra.top}
      <div className="hero grid gap-5">
        {greeting && <p className="text-xl font-bold">{greeting}</p>}
        {role && <p className="role">Your role: {role}</p>}
        <Title className={`poster-type poster-title leading-[0.95] text-balance [overflow-wrap:anywhere] ${size}`}>
          {event.name || "Your event"}
        </Title>
        <div>
          <p className="poster-type poster-date">{event.event_date ? formatDate(event.event_date) : "Date to follow"}</p>
          {(!teaser || event.event_time || event.venue) && (
            <p className="poster-type poster-place">
              {event.event_time || event.venue
                ? [event.event_time && formatTime(event.event_time), event.venue].filter(Boolean).join(", ")
                : "Details to follow"}
            </p>
          )}
        </div>
      </div>
      {extra.headline}
      {action}
      {event.message && <p className="max-w-[65ch] whitespace-pre-line">{event.message}</p>}
      {extra.message}
      {map}
      {extra.map}
      <Attire dressCode={event.dress_code} attire={event.attire} />
      {extra.attire}
      {photo && (
        <LoadingImage src={photo} alt={event.photo_alt ?? ""} className="max-h-[70vh] w-full max-w-xl rounded-md object-cover" />
      )}
      {decor.length > 0 && (
        <div className="decor">
          {decor.map((src) => (
            <LoadingImage key={src} src={src} alt="" loading="lazy" />
          ))}
        </div>
      )}
      {extra.end}
    </div>
  );
}
