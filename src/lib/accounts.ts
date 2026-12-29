import "server-only";
import { createAdminClient } from "./supabase/admin";

/**
 * Returns the profile id for an email, creating the account if needed. Accounts are shared with
 * another app in this Supabase project, so an existing account is reused and never altered.
 * Callers must have checked permission first.
 */
export async function ensureProfile(email: string) {
  const admin = createAdminClient();
  const { data: existing } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (existing) return existing.id as string;

  let id: string | undefined;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  id = created.data.user?.id;
  if (!id) {
    // Already registered: generating a link returns the user without sending anything.
    const found = await admin.auth.admin.generateLink({ type: "magiclink", email });
    id = found.data.user?.id;
  }
  if (!id) throw new Error("Could not create the account.");

  const { error } = await admin.from("profiles").upsert({ id, email }, { onConflict: "id" });
  if (error) throw new Error(error.message);
  return id;
}
