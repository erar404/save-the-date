"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireEvent } from "@/lib/auth";
import { imageType, MAX_PHOTO_BYTES, PHOTO_BUCKET } from "@/lib/photos";
import { MAX_SECTIONS, MAX_SLIDES, parseSections, sectionPaths, youtubeId, type Section, type SectionType } from "@/lib/sections";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormState } from "@/lib/types";
import { lookupVideo, searchVideos, type Video } from "@/lib/youtube";

const GONE = { error: "That section no longer exists." };

async function read(eventId: string) {
  const { supabase, event } = await requireEvent(eventId);
  return { supabase, sections: parseSections(event.sections, eventId) };
}

/** Saves the list, then deletes any photo it no longer mentions. */
async function write(
  eventId: string,
  { supabase, sections: before }: Awaited<ReturnType<typeof read>>,
  sections: Section[],
  ok = "Saved.",
): Promise<FormState> {
  const { error } = await supabase.from("events").update({ sections }).eq("id", eventId);
  if (error) return { error: "Couldn't save. Try again." };
  const kept = new Set(sectionPaths(sections));
  const dropped = sectionPaths(before).filter((p) => !kept.has(p));
  if (dropped.length) await createAdminClient().storage.from(PHOTO_BUCKET).remove(dropped);
  revalidatePath(`/events/${eventId}`, "layout");
  return { ok };
}

export async function addSection(eventId: string, type: SectionType): Promise<FormState> {
  const state = await read(eventId);
  if (state.sections.length >= MAX_SECTIONS) return { error: `A page holds up to ${MAX_SECTIONS} sections.` };
  const base = { id: randomUUID(), title: "" };
  const section: Section | null =
    type === "text" ? { ...base, type, body: "" }
    : type === "slider" ? { ...base, type, photos: [] }
    : type === "media" ? { ...base, type, mode: "video", videoId: "" }
    : null;
  if (!section) return { error: "Unknown section." };
  return write(eventId, state, [...state.sections, section], "Added.");
}

export async function saveSection(eventId: string, sectionId: string, _: FormState, data: FormData): Promise<FormState> {
  const state = await read(eventId);
  const section = state.sections.find((s) => s.id === sectionId);
  if (!section) return GONE;
  const get = (key: string) => String(data.get(key) ?? "").replace(/\r\n/g, "\n").trim();
  const title = get("title");
  if (title.length > 80) return { error: "Keep the heading under 80 characters." };

  let next: Section;
  if (section.type === "text") {
    const body = get("body");
    if (body.length > 2000) return { error: "Keep the text under 2000 characters." };
    next = { ...section, title, body };
  } else if (section.type === "slider") {
    next = { ...section, title, photos: section.photos.map((p) => ({ ...p, caption: get(`caption:${p.path}`).slice(0, 120) })) };
  } else {
    const link = get("video");
    const videoId = link ? youtubeId(link) : "";
    if (videoId === null) return { error: "Paste a YouTube link, such as https://youtu.be/…" };
    const key = process.env.NEXT_GOOGLE_API_KEY;
    // Without a key the link is taken as it is; a blocked video then says so in its own player.
    if (key && videoId && videoId !== section.videoId) {
      try {
        if (!(await lookupVideo(key, videoId))) return { error: "That video is private, gone, or can't be played on other sites. Choose another." };
      } catch (e) {
        console.error("YouTube lookup failed:", e);
      }
    }
    next = { ...section, title, mode: get("mode") === "music" ? "music" : "video", videoId };
  }
  return write(eventId, state, state.sections.map((s) => (s.id === sectionId ? next : s)));
}

export async function moveSection(eventId: string, sectionId: string, by: -1 | 1): Promise<FormState> {
  const state = await read(eventId);
  const from = state.sections.findIndex((s) => s.id === sectionId);
  const to = from + (by === -1 ? -1 : 1);
  if (from < 0 || to < 0 || to >= state.sections.length) return {};
  const sections = [...state.sections];
  [sections[from], sections[to]] = [sections[to], sections[from]];
  return write(eventId, state, sections, "Moved.");
}

export async function removeSection(eventId: string, sectionId: string): Promise<FormState> {
  const state = await read(eventId);
  return write(eventId, state, state.sections.filter((s) => s.id !== sectionId), "Removed.");
}

/** One photo per request, to stay under the upload limit. */
export async function addSlide(eventId: string, sectionId: string, data: FormData): Promise<FormState> {
  const state = await read(eventId);
  const section = state.sections.find((s) => s.id === sectionId);
  if (section?.type !== "slider") return GONE;
  if (section.photos.length >= MAX_SLIDES) return { error: `A slider holds up to ${MAX_SLIDES} photos.` };
  const file = data.get("photo");
  if (!(file instanceof Blob) || file.size === 0) return { error: "Choose a photo." };
  if (file.size > MAX_PHOTO_BYTES) return { error: "The photo must be 3 MB or smaller." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return { error: "Use a JPEG, PNG or WebP image." };

  const storage = createAdminClient().storage.from(PHOTO_BUCKET);
  const path = `${eventId}/${randomUUID()}.${type.ext}`;
  const upload = await storage.upload(path, bytes, { contentType: type.mime });
  if (upload.error) return { error: "The photo didn't upload. Try again." };
  const next = { ...section, photos: [...section.photos, { path, caption: "" }] };
  const result = await write(eventId, state, state.sections.map((s) => (s.id === sectionId ? next : s)), "Added.");
  if (result.error) await storage.remove([path]);
  return result;
}

export async function removeSlide(eventId: string, sectionId: string, path: string): Promise<FormState> {
  const state = await read(eventId);
  return write(
    eventId,
    state,
    state.sections.map((s) => (s.id === sectionId && s.type === "slider" ? { ...s, photos: s.photos.filter((p) => p.path !== path) } : s)),
    "Removed.",
  );
}

export async function findVideos(eventId: string, query: string): Promise<{ videos?: Video[]; error?: string }> {
  await requireEvent(eventId);
  const key = process.env.NEXT_GOOGLE_API_KEY;
  if (!key) return { error: "Search is off until NEXT_GOOGLE_API_KEY is set. Paste a link instead." };
  const q = String(query).trim().slice(0, 100);
  if (q.length < 2) return { error: "Type what to search for." };
  try {
    return { videos: await searchVideos(key, q) };
  } catch (e) {
    console.error("YouTube search failed:", e);
    const spent = e instanceof Error && /quota/i.test(e.message);
    return { error: spent ? "Today's search limit is used up. Paste a link instead." : "YouTube search didn't work. Paste a link instead." };
  }
}
