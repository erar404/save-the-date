import Link from "next/link";
import { signOut } from "@/app/signin/actions";
import type { Viewer } from "@/lib/auth";
import { LinkPending } from "./LinkPending";
import { Colophon } from "./ui";

export function AdminShell({ viewer, children }: { viewer: Viewer; children: React.ReactNode }) {
  return (
    <>
      <header className="desk border-b border-edge">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 px-4 py-1 sm:gap-x-6 sm:px-8 sm:py-2">
        <span className={`font-display font-extrabold whitespace-nowrap sm:text-lg ${viewer.isWebAdmin ? "max-sm:sr-only" : ""}`}>Save the Date</span>
        <nav aria-label="Main" className="flex gap-3 sm:gap-5">
          <Link href="/events" className="link gap-2">My events<LinkPending /></Link>
          {viewer.isWebAdmin && <Link href="/admin" className="link gap-2">Web admin<LinkPending /></Link>}
        </nav>
        <span className="ml-auto text-sm break-all text-soft-plum max-md:sr-only">{viewer.email}</span>
        <form action={signOut} className="max-md:ml-auto">
          <button type="submit" className="link">Sign out</button>
        </form>
        </div>
      </header>
      <main className="desk mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8">{children}</main>
      <footer className="mx-auto w-full max-w-6xl px-4 pt-8 pb-6 sm:px-8">
        <Colophon />
      </footer>
    </>
  );
}
