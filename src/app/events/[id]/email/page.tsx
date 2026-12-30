import { eventTitle } from "../title";
import { requireEvent } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { rolesFor } from "@/lib/roles";
import { themeOf } from "@/lib/themes";
import { EmailEditor } from "./EmailEditor";

export const generateMetadata = eventTitle("Email");

export default async function EmailPage({ params }: PageProps<"/events/[id]/email">) {
  const { id } = await params;
  const { event } = await requireEvent(id);
  // A stand-in code: the preview must not show any real guest's link.
  return <EmailEditor event={event} link={`${requireEnv("APP_URL")}/${event.slug}/their-code`} sampleRole={rolesFor(themeOf(event)?.occasion)[0]} />;
}
