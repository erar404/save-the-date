import { eventTitle } from "../title";
import { ActionForm } from "@/components/ActionForm";
import { requireEvent } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { photoUrl, photoUrls } from "@/lib/photos";
import { setStatus } from "./actions";
import { Editor } from "./Editor";

export const generateMetadata = eventTitle("Invitation");

export default async function InvitationPage({ params }: PageProps<"/events/[id]/invitation">) {
  const { id } = await params;
  const { event } = await requireEvent(id);
  const url = `${requireEnv("APP_URL")}/${event.slug}`;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start gap-4">
        {event.status !== "published" && (
          <ActionForm action={setStatus.bind(null, id, "published")} submit="Publish" />
        )}
        {event.status === "published" && (
          <ActionForm action={setStatus.bind(null, id, "draft")} submit="Unpublish" variant="secondary" />
        )}
        {event.status !== "cancelled" && (
          <details>
            <summary className="link">Cancel the event</summary>
            <ActionForm action={setStatus.bind(null, id, "cancelled")} submit="Yes, show it as cancelled" variant="secondary" />
          </details>
        )}
      </div>
      <Editor key={event.slug} event={event} photo={await photoUrl(event.photo_path)} decor={await photoUrls(event.decor_paths)} mapsKey={process.env.NEXT_GOOGLE_API_KEY ?? ""} site={new URL(url).host} />
    </div>
  );
}
