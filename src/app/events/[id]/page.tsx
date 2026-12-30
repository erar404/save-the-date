import { eventTitle } from "./title";
import { requireEvent } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { loadGuests } from "@/lib/guests";
import { rolesFor } from "@/lib/roles";
import { themeOf } from "@/lib/themes";
import { GuestList } from "./GuestList";

export const generateMetadata = eventTitle("Guests");

export default async function GuestsPage({ params }: PageProps<"/events/[id]">) {
  const { id } = await params;
  const { supabase, event } = await requireEvent(id);
  const guests = await loadGuests(supabase, id);

  return <GuestList eventId={id} guests={guests} base={`${requireEnv("APP_URL")}/${event.slug}`} published={event.status === "published"} roles={rolesFor(themeOf(event)?.occasion)} />;
}
