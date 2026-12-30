import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { Logo } from "@/components/Logo";
import { Colophon } from "@/components/ui";
import { manilaToday } from "@/lib/format";
import { REQUEST_TYPES } from "@/lib/requests";
import { requestEvent } from "./actions";

export const metadata: Metadata = { title: "Request an event" };
// "Today" must be the day of the visit, not of the build.
export const dynamic = "force-dynamic";

export default function RequestPage() {
  return (
    <main className="desk mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <Link href="/" aria-label="Save the Date home" className="inline-flex min-h-11 items-center self-start text-xl">
        <Logo />
      </Link>
      <h1 className="text-4xl">Request an event</h1>
      <p>Tell us the basics. We&apos;ll review your request and email you the answer.</p>
      <ActionForm action={requestEvent} submit="Send request" pendingLabel="Sending…">
        <label className="field">
          Your name
          <input className="input" name="name" autoComplete="name" maxLength={120} placeholder="Maria Santos" required />
        </label>
        <label className="field">
          Email
          <input className="input" type="email" name="email" autoComplete="email" placeholder="you@example.com" required />
        </label>
        <label className="field">
          Kind of event
          <select className="input" name="type" defaultValue="" required>
            <option value="" disabled>Choose one</option>
            {Object.entries(REQUEST_TYPES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Date of the event
          <input className="input" type="date" name="date" min={manilaToday()} required />
        </label>
      </ActionForm>
      <p>
        Already an organizer? <Link href="/signin" className="link">Sign in</Link>
      </p>
      <Colophon />
    </main>
  );
}
