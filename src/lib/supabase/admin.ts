import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireEnv } from "../env";

/** Bypasses row level security. Check permissions before using it. */
export function createAdminClient() {
  return createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "save_the_date" },
  });
}
