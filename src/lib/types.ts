export const INKS = ["marigold", "cobalt", "tomato"] as const;
export type Ink = (typeof INKS)[number];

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
  /** null when the guest has not replied */
  reply: { attending: boolean; message: string | null; plusOnes: string[] } | null;
};

export type FormState = { error?: string; ok?: string };
