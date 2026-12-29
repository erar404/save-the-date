import { formatDate, formatTime } from "@/lib/format";

export type PosterEvent = {
  name: string;
  event_date: string;
  event_time?: string | null;
  venue?: string | null;
  message?: string | null;
  photo_alt?: string | null;
  font?: string;
};

/** The invitation. Shared by the guest pages and the editor preview. */
export function Poster({
  event,
  photo,
  decor = [],
  greeting,
  teaser = false,
  action,
  preview = false,
}: {
  event: PosterEvent;
  photo?: string | null;
  /** Extra snapshots. Purely decorative, so they have no descriptions. */
  decor?: string[];
  greeting?: string;
  /** The public address shows only the name, date and photo. */
  teaser?: boolean;
  action?: React.ReactNode;
  preview?: boolean;
}) {
  const long = event.name.length > 32;
  const size = preview
    ? long ? "text-3xl" : "text-5xl"
    : long ? "text-[clamp(2.25rem,8vw,4.5rem)]" : "text-[clamp(3rem,14vw,7.5rem)]";
  const Title = preview ? "p" : "h1";

  return (
    <div data-font={event.font ?? "poster"} className="grid gap-5">
      <div className="trim" aria-hidden />
      {greeting && <p className="text-xl font-bold">{greeting}</p>}
      <Title className={`poster-type leading-[0.95] text-balance [overflow-wrap:anywhere] ${size}`}>
        {event.name || "Your event"}
      </Title>
      <div>
        <p className="poster-type text-3xl">{event.event_date ? formatDate(event.event_date) : "Date to follow"}</p>
        {!teaser && (
          <p className="text-xl">
            {event.event_time || event.venue
              ? [event.event_time && formatTime(event.event_time), event.venue].filter(Boolean).join(", ")
              : "Details to follow"}
          </p>
        )}
      </div>
      {action}
      {!teaser && event.message && <p className="max-w-[65ch] whitespace-pre-line">{event.message}</p>}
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
