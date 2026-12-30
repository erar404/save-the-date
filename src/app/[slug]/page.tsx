import type { Metadata } from "next";
import { Poster } from "@/components/Poster";
import { Status } from "@/components/Status";
import { Trimmings } from "@/components/Trimmings";
import { Colophon } from "@/components/ui";
import { photoUrl } from "@/lib/photos";
import { getEventBySlug } from "@/lib/public";
import { colourProps } from "@/lib/themes";

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const event = await getEventBySlug((await params).slug);
  return { title: event.status === "draft" ? "Save the Date" : event.name };
}

export default async function PublicEventPage({ params }: PageProps<"/[slug]">) {
  const event = await getEventBySlug((await params).slug);

  if (event.status === "draft")
    return <Status title="This invitation isn't ready yet">Check back with your host.</Status>;
  if (event.status === "cancelled")
    return <Status title={`${event.name} has been cancelled`} event={event}>Contact your host with any questions.</Status>;

  // Only the name, date and photo. No time, venue, message or guest data.
  const { name, event_date, photo_alt, font, text_font, theme, ink, palette } = event;
  return (
    <main {...colourProps(event)} className="trimmed flex flex-1 flex-col bg-event pt-6 text-on-event sm:pt-12">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-between gap-10 px-2 pb-6">
      <Poster
        teaser
        event={{ name, event_date, photo_alt, font, text_font, theme, ink, palette }}
        photo={await photoUrl(event.photo_path)}
        action={<p className="max-w-[65ch] font-bold">To reply, open the personal link your host sent you.</p>}
      />
      <Colophon />
      </div>
      <Trimmings event={event} />
    </main>
  );
}
