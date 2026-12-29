import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";

export type Viewer = { id: string; email: string; isWebAdmin: boolean };

/** The signed-in admin, or null. An account without a profile here (another app's user) is nobody. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, is_web_admin")
    .eq("id", data.user.id)
    .maybeSingle();
  return profile ? { id: profile.id, email: profile.email, isWebAdmin: profile.is_web_admin } : null;
});

export async function requireViewer() {
  const viewer = await getViewer();
  if (!viewer) redirect("/signin");
  return viewer;
}

export async function requireWebAdmin() {
  const viewer = await requireViewer();
  if (!viewer.isWebAdmin) notFound();
  return viewer;
}

/** Row level security only returns events this admin manages. */
export async function requireEvent(id: string) {
  const viewer = await requireViewer();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (!event || event.archived_at) notFound();
  return { viewer, supabase, event: event as import("./types").EventRow };
}
