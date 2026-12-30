import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { Logo } from "@/components/Logo";
import { Colophon } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { requestLink } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  const { welcome } = await searchParams;
  const viewer = await getViewer();
  if (viewer) redirect(viewer.isWebAdmin ? "/admin" : "/events");

  return (
    <main className="desk mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <Link href="/" aria-label="Save the Date home" className="inline-flex min-h-11 items-center self-start text-xl">
        <Logo />
      </Link>
      <h1 className="text-4xl">{welcome ? "Let's get started" : "Organizer sign in"}</h1>
      <p>
        {welcome ? "Your event is waiting. Enter the email address we wrote to and we'll send you a sign-in link." : "We'll email you a link. No password needed."}
      </p>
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
