import { formatDate, formatTime } from "@/lib/format";

export type PosterEvent = {
  name: string;
  event_date: string;
  event_time?: string | null;
  venue?: string | null;
  message?: string | null;
  photo_alt?: string | null;
};

/** The invitation. Shared by the guest pages and the editor preview. */
export function Poster({
  event,
  photo,
  greeting,
  teaser = false,
  action,
  preview = false,
}: {
  event: PosterEvent;
  photo?: string | null;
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
    <div className="grid gap-5">
      {greeting && <p className="text-xl font-bold">{greeting}</p>}
      <Title className={`font-display leading-[0.95] font-extrabold tracking-[-0.02em] text-balance [overflow-wrap:anywhere] ${size}`}>
        {event.name || "Your event"}
      </Title>
      <div>
        <p className="font-display text-3xl font-bold">{event.event_date ? formatDate(event.event_date) : "Date to follow"}</p>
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
    </div>
  );
}
