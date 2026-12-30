import { eventTitle } from "../title";
import { requireEvent } from "@/lib/auth";
import { photoUrl, photoUrls } from "@/lib/photos";
import { lookOf } from "@/lib/themes";
import { parseSections, sectionPaths } from "@/lib/sections";
import { SectionsEditor } from "./SectionsEditor";

export const generateMetadata = eventTitle("Page sections");

export default async function SectionsPage({ params }: PageProps<"/events/[id]/sections">) {
  const { id } = await params;
  const { event } = await requireEvent(id);
  const sections = parseSections(event.sections, id);

  return (
    <SectionsEditor
      eventId={id}
      sections={sections}
      photos={await photoUrls(sectionPaths(sections))}
      look={{ bg: lookOf(event).bg, fg: lookOf(event).fg }}
      // Only what the invitation itself shows.
      event={{
        name: event.name, event_date: event.event_date, event_time: event.event_time, venue: event.venue, message: event.message,
        photo_alt: event.photo_alt, font: event.font, text_font: event.text_font, theme: event.theme, ink: event.ink, palette: event.palette, dress_code: event.dress_code, attire: event.attire,
      }}
      photo={await photoUrl(event.photo_path)}
      decor={(await photoUrls(event.decor_paths)).map((p) => p.url)}
      canSearch={!!process.env.NEXT_GOOGLE_API_KEY}
    />
  );
}
