import { formatDate, formatTime } from "@/lib/format";
import { lookOf, themeOf } from "@/lib/themes";

export type PosterEvent = {
  name: string;
  event_date: string;
  event_time?: string | null;
  venue?: string | null;
  message?: string | null;
  photo_alt?: string | null;
  font?: string;
  theme?: string | null;
  ink?: string;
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
  preview = false,
}: {
  event: PosterEvent;
  photo?: string | null;
  /** Extra snapshots. Purely decorative, so they have no descriptions. */
  decor?: string[];
  greeting?: string;
  /** This guest's task at the event. */
  role?: string | null;
  /** The public address shows only the name, date and photo. */
  teaser?: boolean;
  action?: React.ReactNode;
  /** Where the venue is, below the details. */
  map?: React.ReactNode;
  preview?: boolean;
}) {
  const long = event.name.length > 32;
  const themed = themeOf(event);
  const look = themed ? lookOf(event) : null;
  const layout = look?.layout ?? "poster";
  // Enclosed layouts have less room for the name.
  const boxed = layout === "arch" || layout === "frame" || layout === "ticket" || layout === "band";
  const size = preview
    ? long ? "[--title:1.875rem]" : "[--title:2.75rem]"
    : long ? "[--title:clamp(3rem,9vw,4.5rem)]" : boxed ? "[--title:clamp(3.25rem,15vw,5.5rem)]" : "[--title:clamp(4rem,15vw,7.5rem)]";
  const Title = preview ? "p" : "h1";

  return (
    <div data-font={event.font ?? "poster"} data-layout={layout} className="grid gap-5">
      {/* Fixed drawings from the theme list, never anything an organizer typed. */}
      {look ? <div className="art" aria-hidden dangerouslySetInnerHTML={{ __html: look.art }} /> : <div className="trim" aria-hidden />}
      <div className="hero grid gap-5">
        {greeting && <p className="text-xl font-bold">{greeting}</p>}
        {role && <p className="role">Your role: {role}</p>}
        <Title className={`poster-type poster-title leading-[0.95] text-balance [overflow-wrap:anywhere] ${size}`}>
          {event.name || "Your event"}
        </Title>
        <div>
          <p className="poster-type poster-date">{event.event_date ? formatDate(event.event_date) : "Date to follow"}</p>
          {!teaser && (
            <p className="text-xl">
              {event.event_time || event.venue
                ? [event.event_time && formatTime(event.event_time), event.venue].filter(Boolean).join(", ")
                : "Details to follow"}
            </p>
          )}
        </div>
      </div>
      {action}
      {!teaser && event.message && <p className="max-w-[65ch] whitespace-pre-line">{event.message}</p>}
      {map}
      {photo && (
        // A signed, short-lived address, so next/image would have nothing stable to cache.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt={event.photo_alt ?? ""} className="max-h-[70vh] w-full max-w-xl rounded-md object-cover" />
      )}
      {decor.length > 0 && (
        <div className="decor">
          {decor.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" loading="lazy" />
          ))}
        </div>
      )}
    </div>
  );
}
