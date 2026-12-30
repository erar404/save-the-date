import type { Font, TextFont } from "./themes";

/** Plain colour themes. Each pairs a background with a readable text colour in globals.css. */
export const INKS = ["marigold", "cobalt", "tomato", "forest", "night", "blush", "sky"] as const;
export type Ink = (typeof INKS)[number];

export { FONTS, TEXT_FONTS, type Font, type TextFont } from "./themes";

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
  text_font: TextFont;
  /** A premade occasion theme, or null for a plain colour. */
  theme: string | null;
  /** "background,text,accent", or null for the theme's own colours. */
  palette: string | null;
  dress_code: string | null;
  /** Read through parseAttire, never directly. */
  attire: unknown;
  email_subject: string | null;
  email_message: string | null;
  decor_paths: string[];
  /** Read through parseSections, never directly. */
  sections: unknown;
  reply_by: string | null;
  /** Extra details the public address shows. See PUBLIC_DETAILS. */
  public_show: string[];
  public_note: string | null;
  public_signup: boolean;
  public_plus_ones: number;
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

/** `field` names the input an error is about. */
export type FormState = { error?: string; ok?: string; field?: string };
