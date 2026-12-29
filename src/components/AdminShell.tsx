import Link from "next/link";
import { signOut } from "@/app/signin/actions";
import type { Viewer } from "@/lib/auth";
import { LinkPending } from "./LinkPending";
import { Colophon } from "./ui";

export function AdminShell({ viewer, children }: { viewer: Viewer; children: React.ReactNode }) {
  return (
    <>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-edge px-4 py-2 sm:px-8">
        <span className="font-display text-lg font-extrabold">Save the Date</span>
        <nav aria-label="Main" className="flex gap-5">
          <Link href="/events" className="link gap-2">My events<LinkPending /></Link>
          {viewer.isWebAdmin && <Link href="/admin" className="link gap-2">Web admin<LinkPending /></Link>}
        </nav>
        <span className="ml-auto text-sm break-all text-soft-plum">{viewer.email}</span>
        <form action={signOut}>
          <button type="submit" className="link">Sign out</button>
        </form>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-8">{children}</main>
      <footer className="px-4 py-6 sm:px-8">
        <Colophon />
      </footer>
    </>
  );
}
