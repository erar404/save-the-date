import type { Metadata } from "next";
import { placedSections } from "@/components/PageSections";
import { Poster } from "@/components/Poster";
import { Status } from "@/components/Status";
import { Trimmings } from "@/components/Trimmings";
import { VenueMap } from "@/components/VenueMap";
import { Colophon } from "@/components/ui";
import { manilaToday } from "@/lib/format";
import { mapLink } from "@/lib/maps";
import { photoUrl, photoUrls } from "@/lib/photos";
import { getEventBySlug } from "@/lib/public";
import { publicView, signupsOpen } from "@/lib/public-page";
import { parseSections, sectionPaths } from "@/lib/sections";
import { colourProps, lookOf } from "@/lib/themes";
import { SignupForm } from "./SignupForm";

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const event = await getEventBySlug((await params).slug);
  return { title: event.status === "draft" ? "Save the Date" : event.name };
}

export default async function PublicEventPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);

  if (event.status === "draft")
    return <Status title="This invitation isn't ready yet">Check back with your host.</Status>;
  if (event.status === "cancelled")
    return <Status title={`${event.name} has been cancelled`} event={event}>Contact your host with any questions.</Status>;

  // Only what the organizer switched on. Never guest data.
  const view = publicView(event);
  const signup = signupsOpen(event, manilaToday());
  const sections = parseSections(view.sections, event.id);
  const extra = placedSections({ sections, photos: await photoUrls(sectionPaths(sections)), look: lookOf(event) });
  const mapsKey = process.env.NEXT_GOOGLE_API_KEY;

  return (
    <main {...colourProps(event)} data-text-font={event.text_font} className="trimmed flex flex-1 flex-col bg-event pt-6 text-on-event sm:pt-12">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-between gap-10 px-2 pb-6">
        <div className="grid gap-10">
          <Poster
            teaser
            event={view.event}
            photo={await photoUrl(view.photoPath)}
            decor={(await photoUrls(view.decorPaths)).map((p) => p.url)}
            extra={extra}
            action={
              <div className="grid max-w-[65ch] justify-items-[inherit] gap-4">
                {event.public_note && <p className="whitespace-pre-line">{event.public_note}</p>}
                {signup && <a href="#join" className="btn border-current">Ask to join</a>}
                <p className="font-bold">
                  {signup ? "Already invited? Open the personal link your host sent you." : "To reply, open the personal link your host sent you."}
                </p>
              </div>
            }
            map={
              view.placeId && (
                <section aria-label="Venue map" className="grid w-full max-w-xl gap-1">
                  {mapsKey && <VenueMap apiKey={mapsKey} placeId={view.placeId} name={view.event.venue ?? ""} />}
                  <a className="link justify-self-start" href={mapLink(view.event.venue ?? "", view.placeId)} target="_blank" rel="noreferrer">
                    Open in Google Maps
                  </a>
                </section>
              )
            }
          />
          {signup && (
            <section id="join" aria-labelledby="join-title" className="w-full max-w-xl justify-self-center rounded-md bg-paper p-4 text-plum-ink sm:p-6">
              <h2 id="join-title" className="mb-3 text-2xl">Want to come?</h2>
              <SignupForm slug={slug} limit={event.public_plus_ones} />
            </section>
          )}
          {extra.reply}
        </div>
        <Colophon />
      </div>
      <Trimmings event={event} />
    </main>
  );
}
