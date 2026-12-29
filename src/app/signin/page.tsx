import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { Colophon } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { requestLink } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  const viewer = await getViewer();
  if (viewer) redirect(viewer.isWebAdmin ? "/admin" : "/events");

  return (
    <main className="desk mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-4xl">Organizer sign in</h1>
      <p>We&apos;ll email you a link. No password needed.</p>
      <ActionForm action={requestLink} submit="Email me a link" pendingLabel="Sending…">
        <label className="field">
          Email
          <input className="input" type="email" name="email" autoComplete="email" placeholder="you@example.com" autoFocus required />
        </label>
      </ActionForm>
      <Colophon />
    </main>
  );
}
