import "server-only";
import sharp from "sharp";
import { inviteEmail } from "./email";
import { formatDate, formatTime } from "./format";
import { EMAIL_FONTS, lookOf } from "./themes";
import type { EventRow } from "./types";

const banners = new Map<string, Promise<Buffer | null>>();

/** Mail clients don't draw SVG, so the artwork is turned into a picture once per theme. */
function banner(look: ReturnType<typeof lookOf>) {
  let made = banners.get(look.id);
  if (!made) {
    const onColour = look.art.replace(/(<svg[^>]*>)/, `$1<rect width="600" height="140" fill="${look.bg}"/>`);
    made = sharp(Buffer.from(onColour))
      .png()
      .toBuffer()
      // The invitation still sends without its picture.
      .catch((error) => (console.error("Email artwork failed", error), null));
    banners.set(look.id, made);
  }
  return made;
}

export async function buildInvite(event: EventRow, guest: { name: string; special_role?: string | null }, link: string) {
  const look = lookOf(event);
  const picture = await banner(look);
  const mail = inviteEmail({
    guest: guest.name,
    role: guest.special_role,
    event: event.name,
    date: formatDate(event.event_date),
    details: [event.event_time && formatTime(event.event_time), event.venue].filter(Boolean).join(", "),
    subject: event.email_subject,
    message: event.email_message,
    link,
    colours: look,
    headingFont: EMAIL_FONTS[event.font] ?? EMAIL_FONTS.poster,
    art: picture ? "cid:artwork" : null,
  });
  return { ...mail, attachments: picture ? [{ filename: "artwork.png", content: picture, cid: "artwork" }] : [] };
}
