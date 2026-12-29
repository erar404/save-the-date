/** Optional blocks on the invitation. Pure, so it can be tested. */

import { DESIGNS, PLACES, SHAPES, type Design, type Place, type Shape } from "./designs.ts";
import { parseBlocks, type Block } from "./richtext.ts";

export const MAX_SECTIONS = 8;
export const MAX_SLIDES = 12;

export type Slide = { path: string; caption: string };
export type Section = { id: string; title: string; place: Place; design: Design } & (
  | { type: "text"; body: Block[] }
  | { type: "slider"; photos: Slide[]; shape: Shape }
  | { type: "media"; mode: "video" | "music"; videoId: string; shape: Shape }
);
export type SectionType = Section["type"];

export const SECTION_NAMES: Record<SectionType, string> = { text: "Text", slider: "Picture slider", media: "Video or music" };

export const isVideoId = (value: string) => /^[A-Za-z0-9_-]{11}$/.test(value);

/** The video ID from a YouTube link or a bare ID, or null. */
export function youtubeId(input: string) {
  const value = input.trim();
  if (isVideoId(value)) return value;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const [first, second] = url.pathname.split("/").filter(Boolean);
  const id =
    host === "youtu.be" ? first
    : host !== "youtube.com" && host !== "youtube-nocookie.com" ? null
    : first === "watch" ? url.searchParams.get("v")
    : ["embed", "shorts", "live"].includes(first) ? second
    : null;
  return id && isVideoId(id) ? id : null;
}

/** A stored or submitted choice, or the fallback when it isn't one of the known ones. */
export const pick = <K extends string>(all: Record<K, unknown>, value: unknown, fallback: K): K =>
  typeof value === "string" && Object.hasOwn(all, value) ? (value as K) : fallback;

/** A video's player must never be cut into, so only frames that go around it are offered for one. */
export const videoShape = (value: unknown): Shape => {
  const shape = pick(SHAPES, value, "rounded");
  return SHAPES[shape].video ? shape : "rounded";
};

const str = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

/**
 * Reads the stored list, dropping anything malformed. Photo paths outside this event's folder are
 * ignored, so a list can never point at another event's files.
 */
export function parseSections(raw: unknown, eventId: string): Section[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_SECTIONS).flatMap((item): Section[] => {
    const s = (item ?? {}) as Record<string, unknown>;
    if (typeof s.id !== "string" || !s.id) return [];
    const base = { id: s.id, title: str(s.title, 80), place: pick(PLACES, s.place, "end"), design: pick(DESIGNS, s.design, "plain") };
    if (s.type === "text") return [{ ...base, type: "text", body: parseBlocks(s.body) }];
    if (s.type === "media")
      return [{ ...base, type: "media", mode: s.mode === "music" ? "music" : "video", videoId: isVideoId(String(s.videoId)) ? String(s.videoId) : "", shape: videoShape(s.shape) }];
    if (s.type !== "slider" || !Array.isArray(s.photos)) return [];
    const photos = s.photos.slice(0, MAX_SLIDES).flatMap((p: { path?: unknown; caption?: unknown }) =>
      typeof p?.path === "string" && p.path.startsWith(`${eventId}/`) && !p.path.includes("..")
        ? [{ path: p.path, caption: str(p.caption, 120) }]
        : [],
    );
    return [{ ...base, type: "slider", photos, shape: pick(SHAPES, s.shape, "rounded") }];
  });
}

/** Top of the page first, so the list reads the way the invitation does. */
export const inPageOrder = (sections: Section[]) => {
  const order = Object.keys(PLACES);
  return sections.toSorted((a, b) => order.indexOf(a.place) - order.indexOf(b.place));
};

export const sectionPaths = (sections: Section[]) => sections.flatMap((s) => (s.type === "slider" ? s.photos.map((p) => p.path) : []));

/** Whether there is anything to show a guest. */
export const hasContent = (s: Section) =>
  s.type === "text" ? !!(s.title || s.body.length) : s.type === "slider" ? s.photos.length > 0 : !!s.videoId;
