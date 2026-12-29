/** Colour themes. Each pairs a background with a readable text colour in globals.css. */
export const INKS = ["marigold", "cobalt", "tomato", "forest", "night", "blush", "sky"] as const;
export type Ink = (typeof INKS)[number];

export const FONTS = { poster: "Gig poster", serif: "Storybook serif", tall: "Tall headline", round: "Soft and round" } as const;
export type Font = keyof typeof FONTS;

export const MAX_DECOR = 6;

export type EventRow = {
  id: string;
  slug: string;
  name: string;
  event_date: string;
  event_time: string | null;
  venue: string | null;
  message: string | null;
  photo_path: string | null;
  photo_alt: string | null;
  ink: Ink;
  font: Font;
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
  emailed_at: string | null;
  /** null when the guest has not replied */
  reply: { attending: boolean; message: string | null; plusOnes: string[] } | null;
};

export type FormState = { error?: string; ok?: string };
