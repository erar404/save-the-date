"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormState } from "@/lib/types";

/** The guest code is the permission. The database function enforces status, deadline and limit. */
export async function sendReply(
  slug: string,
  code: string,
  reply: { attending: boolean; message: string; names: string[] },
): Promise<FormState> {
  const { attending, message, names } = reply ?? {};
  if (
    !/^[a-z0-9]{8}$/.test(code) || typeof attending !== "boolean" || typeof message !== "string" ||
    !Array.isArray(names) || names.length > 10 || !names.every((n) => typeof n === "string" && n.length <= 120) ||
    message.length > 300
  )
    return { error: "Something in your reply isn't valid." };
  if (attending && names.some((n) => !n.trim())) return { error: "Add a name for each plus-one, or remove the empty one." };

  const { data, error } = await createAdminClient().rpc("submit_reply", {
    p_code: code,
    p_attending: attending,
    p_message: message.trim() || null,
    p_names: attending ? names.map((n) => n.trim()) : [],
  });
  if (error) return { error: "Your reply didn't send. Try again." };
  if (data === "closed") return { error: "Replies have closed. Contact your host to make a change." };
  if (data === "too_many") return { error: "That's more plus-ones than your invitation allows." };
  if (data !== "ok") return { error: "This invitation isn't taking replies. Ask your host." };
  revalidatePath(`/${slug}/${code}`);
  return { ok: "sent" };
}
