import "server-only";
import { createAdminClient } from "./supabase/admin";

export const PHOTO_BUCKET = "save-the-date-photos";
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

/** The bucket is private, so pages get a short-lived address. */
export async function photoUrl(path: string | null) {
  if (!path) return null;
  const { data } = await createAdminClient().storage.from(PHOTO_BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

export async function photoUrls(paths: string[]) {
  if (paths.length === 0) return [];
  const { data } = await createAdminClient().storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600);
  return (data ?? []).flatMap((d) => (d.path && d.signedUrl ? [{ path: d.path, url: d.signedUrl }] : []));
}

/** Trusts the file's first bytes rather than its name or declared type. */
export function imageType(bytes: Uint8Array) {
  const starts = (sig: number[], at = 0) => sig.every((b, i) => bytes[at + i] === b);
  if (starts([0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg" };
  if (starts([0x89, 0x50, 0x4e, 0x47])) return { mime: "image/png", ext: "png" };
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return { mime: "image/webp", ext: "webp" };
  return null;
}
