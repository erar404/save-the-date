"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { ensureProfile } from "@/lib/accounts";
import { requireEnv } from "@/lib/env";
import { normalizeEmail } from "@/lib/format";
import { assertMailConfigured, sendMail } from "@/lib/mail";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

const WINDOW_MS = 15 * 60_000;
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export async function requestLink(_: FormState, data: FormData): Promise<FormState> {
  const email = normalizeEmail(String(data.get("email") ?? ""));
  if (!email) return { error: "Enter a valid email address." };
  try {
    assertMailConfigured();
  } catch (e) {
    console.error(e);
    return { error: "Email isn't set up on this site yet." };
  }

  const admin = createAdminClient();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const count = (column: "email" | "ip", value: string) =>
    admin.from("sign_in_links").select("id", { count: "exact", head: true }).eq(column, value).gte("created_at", since);
  const [byEmail, byIp] = await Promise.all([count("email", email), count("ip", ip)]);
  if (byEmail.error || byIp.error) return { error: "Couldn't send a link. Try again." };
  if ((byEmail.count ?? 0) >= 3 || (byIp.count ?? 0) >= 10)
    return { error: "Too many requests. Try again in 15 minutes." };

  const { data: row, error } = await admin.from("sign_in_links").insert({ email, ip }).select("id").single();
  if (error) return { error: "Couldn't send a link. Try again." };

  // Done after replying, so invited and uninvited addresses look the same from outside.
  after(async () => {
    try {
      await sendIfInvited(email, row.id);
      await admin.from("sign_in_links").delete().lt("created_at", new Date(Date.now() - 86_400_000).toISOString());
    } catch (e) {
      console.error("Sign-in email failed:", e);
    }
  });
  return { ok: "Check your email. If that address has access, a sign-in link is on its way." };
}

async function sendIfInvited(email: string, rowId: number) {
  const admin = createAdminClient();

  // The first web admin comes from the environment, and only while there is none.
  if (email === normalizeEmail(process.env.FIRST_WEB_ADMIN_EMAIL ?? "")) {
    const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("is_web_admin", true);
    if (count === 0) {
      const id = await ensureProfile(email);
      await admin.from("profiles").update({ is_web_admin: true }).eq("id", id);
    }
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("is_web_admin, event_admins(event_id)")
    .eq("email", email)
    .maybeSingle();
  if (!profile || (!profile.is_web_admin && profile.event_admins.length === 0)) return;

  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const token = link.data.properties?.hashed_token;
  if (!token) throw link.error ?? new Error("No token returned");
  await admin.from("sign_in_links").update({ token_digest: digest(token) }).eq("id", rowId);

  await sendMail({
    from: "Save the Date",
    to: email,
    subject: "Your sign-in link",
    text: `Open this link and press Sign in:\n\n${requireEnv("APP_URL")}/auth/confirm?token=${token}\n\nIt works once and expires in 15 minutes. If you didn't ask for it, ignore this email.`,
  });
}

export async function confirmLink(_: FormState, data: FormData): Promise<FormState> {
  const token = String(data.get("token") ?? "");
  const expired = { error: "This link has expired or was already used. Ask for a new one." };
  if (!token) return expired;

  const admin = createAdminClient();
  const { data: claimed } = await admin
    .from("sign_in_links")
    .update({ used_at: new Date().toISOString() })
    .eq("token_digest", digest(token))
    .is("used_at", null)
    .gte("created_at", new Date(Date.now() - WINDOW_MS).toISOString())
    .select("id");
  if (!claimed?.length) return expired;

  const supabase = await createClient();
  const { data: session, error } = await supabase.auth.verifyOtp({ type: "email", token_hash: token });
  if (error || !session.user) return expired;

  const { data: profile } = await supabase.from("profiles").select("is_web_admin").eq("id", session.user.id).maybeSingle();
  redirect(profile?.is_web_admin ? "/admin" : "/events");
}

export async function signOut() {
  const supabase = await createClient();
  // "local" leaves this person's sessions in the other app alone.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/signin");
}
