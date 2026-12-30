import type { Metadata } from "next";
import { placedSections } from "@/components/PageSections";
import { Poster } from "@/components/Poster";
import { Status } from "@/components/Status";
import { Trimmings } from "@/components/Trimmings";
import { VenueMap } from "@/components/VenueMap";
import { Colophon } from "@/components/ui";
import { requireEnv } from "@/lib/env";
import { formatDate, googleCalendarUrl, manilaToday } from "@/lib/format";
import { mapLink } from "@/lib/maps";
import { photoUrl, photoUrls } from "@/lib/photos";
import { getEventBySlug, getGuest } from "@/lib/public";
import { parseSections, sectionPaths } from "@/lib/sections";
import { colourProps, lookOf } from "@/lib/themes";
import { Stub } from "./Stub";

// The code in the address is the guest's key, so it must not leak through the referrer.
export const metadata: Metadata = { title: "You're invited", referrer: "same-origin" };

export default async function InvitationPage({ params }: PageProps<"/[slug]/[code]">) {
  const { slug, code } = await params;
  const event = await getEventBySlug(slug, `/${encodeURIComponent(code)}`);

  if (event.status === "draft")
    return <Status title="This invitation isn't ready yet">Check back with your host.</Status>;

  const guest = await getGuest(event.id, code);
  if (event.status === "cancelled")
    return <Status title={`${event.name} has been cancelled`} event={event}>Contact your host with any questions.</Status>;

  const today = manilaToday();
  const closed =
    today > event.event_date
      ? "This event has passed."
      : event.reply_by && today > event.reply_by
        ? `Replies closed on ${formatDate(event.reply_by)}. Contact your host to make a change.`
        : null;
  const url = `${requireEnv("APP_URL")}/${slug}/${code}`;
  const mapsKey = process.env.NEXT_GOOGLE_API_KEY;
  const place = event.venue_place_id;
  const sections = parseSections(event.sections, event.id);
  const extra = placedSections({ sections, photos: await photoUrls(sectionPaths(sections)), look: lookOf(event) });

  return (
    <main {...colourProps(event)} data-text-font={event.text_font} className="trimmed grid flex-1 bg-event text-on-event lg:grid-cols-[1fr_28rem]">
      <div className="flex min-w-0 flex-col gap-10 px-2 py-6 sm:px-4 sm:py-12">
        <Poster
          event={event}
          photo={await photoUrl(event.photo_path)}
          decor={(await photoUrls(event.decor_paths)).map((p) => p.url)}
          greeting={`Hi ${guest.name}, save the date.`}
          role={guest.special_role}
          extra={extra}
          action={<a href="#reply" className="btn justify-self-start border-current lg:hidden">Reply</a>}
          map={
            place && (
              <section aria-label="Venue map" className="grid w-full max-w-xl gap-1">
                {mapsKey && <VenueMap apiKey={mapsKey} placeId={place} name={event.venue ?? ""} />}
                <a className="link justify-self-start" href={mapLink(event.venue ?? "", place)} target="_blank" rel="noreferrer">
                  Open in Google Maps
                </a>
              </section>
            )
          }
        />
      </div>
      <div className="py-4 sm:p-4 lg:sticky lg:top-0 lg:max-h-dvh lg:self-start lg:overflow-y-auto">
        <section id="reply" aria-label="Your reply" className="rounded-md bg-paper p-4 text-plum-ink sm:p-6">
          {event.reply_by && !closed && <p className="hint mb-3">Please reply by {formatDate(event.reply_by)}.</p>}
          <Stub
            slug={slug}
            code={code}
            limit={guest.plus_one_limit}
            initial={guest.reply}
            closed={closed}
            calendar={{ google: googleCalendarUrl(event, url), ics: `/${slug}/${code}/calendar.ics` }}
          />
        </section>
        {extra.reply && <div className="pt-8">{extra.reply}</div>}
      </div>
      <Colophon className="px-2 pb-6 sm:px-4 lg:col-start-1" />
      <Trimmings event={event} />
    </main>
  );
}
