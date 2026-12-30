/** What strangers see on an event's public address. Pure, so it can be tested. */

import type { EventRow } from "./types";

/** Each can be switched on. The name and date always show. */
export const PUBLIC_DETAILS = {
  photo: "The main photo",
  time: "Time",
  venue: "Venue and map",
  message: "Your message",
  attire: "Dress code and colours",
  decor: "Extra photos",
  sections: "Your page sections",
} as const;
export type PublicDetail = keyof typeof PUBLIC_DETAILS;

export const isPublicDetail = (value: unknown): value is PublicDetail => typeof value === "string" && Object.hasOwn(PUBLIC_DETAILS, value);

/** Only what was switched on. Everything else is dropped before anything is drawn. */
export function publicView(event: EventRow) {
  const show = new Set((event.public_show ?? []).filter(isPublicDetail));
  const when = <T,>(detail: PublicDetail, value: T) => (show.has(detail) ? value : null);
  return {
    event: {
      name: event.name,
      event_date: event.event_date,
      font: event.font,
      text_font: event.text_font,
      theme: event.theme,
      ink: event.ink,
      palette: event.palette,
      event_time: when("time", event.event_time),
      venue: when("venue", event.venue),
      message: when("message", event.message),
      dress_code: when("attire", event.dress_code),
      attire: when("attire", event.attire),
      photo_alt: when("photo", event.photo_alt),
    },
    photoPath: when("photo", event.photo_path),
    placeId: when("venue", event.venue_place_id),
    decorPaths: show.has("decor") ? event.decor_paths : [],
    sections: when("sections", event.sections),
  };
}

/** Sign-ups close with replies: once the event or the reply date has passed. */
export function signupsOpen(event: EventRow, today: string) {
  return event.status === "published" && !event.archived_at && event.public_signup &&
    today <= event.event_date && (!event.reply_by || today <= event.reply_by);
}
