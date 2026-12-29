import { requireEvent } from "@/lib/auth";
import { photoUrls } from "@/lib/photos";
import { parseSections, sectionPaths } from "@/lib/sections";
import { SectionsEditor } from "./SectionsEditor";

export default async function SectionsPage({ params }: PageProps<"/events/[id]/sections">) {
  const { id } = await params;
  const { event } = await requireEvent(id);
  const sections = parseSections(event.sections, id);

  return (
    <SectionsEditor
      eventId={id}
      sections={sections}
      photos={await photoUrls(sectionPaths(sections))}
      look={{ ink: event.ink, theme: event.theme, palette: event.palette }}
      canSearch={!!process.env.NEXT_GOOGLE_API_KEY}
    />
  );
}
