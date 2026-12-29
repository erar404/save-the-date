import type { Font } from "./themes";

/** Plain colour themes. Each pairs a background with a readable text colour in globals.css. */
export const INKS = ["marigold", "cobalt", "tomato", "forest", "night", "blush", "sky"] as const;
export type Ink = (typeof INKS)[number];

export { FONTS, type Font } from "./themes";

export const MAX_DECOR = 6;

export type EventRow = {
  id: string;
  slug: string;
  name: string;
  event_date: string;
  event_time: string | null;
  venue: string | null;
  venue_place_id: string | null;
  message: string | null;
  photo_path: string | null;
  photo_alt: string | null;
  ink: Ink;
  font: Font;
  /** A premade occasion theme, or null for a plain colour. */
  theme: string | null;
  email_subject: string | null;
  email_message: string | null;
  decor_paths: string[];
  reply_by: string | null;
  status: "draft" | "published" | "cancelled";
  archived_at: string | null;
};

export type GuestRow = {
  id: string;
  name: string;
  email: string | null;
  code: string;
  plus_one_limit: number;
  special_role: string | null;
  emailed_at: string | null;
  /** null when the guest has not replied */
  reply: { attending: boolean; message: string | null; plusOnes: string[] } | null;
};

export type FormState = { error?: string; ok?: string };
