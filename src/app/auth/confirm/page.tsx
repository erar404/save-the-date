import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Colophon } from "@/components/ui";
import { Pass } from "./Pass";
import "./pass.css";

// The token is in the address, so it must not leak through the referrer.
export const metadata: Metadata = { title: "Sign in", referrer: "no-referrer" };

export default async function ConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  const { token } = await searchParams;

  return (
    <main className="desk mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <Link href="/" aria-label="Save the Date home" className="inline-flex min-h-11 items-center self-start text-xl">
        <Logo />
      </Link>
      {/* A button press, so mail scanners that open links can't use it up. */}
      <Pass token={typeof token === "string" ? token : ""} />
      <Colophon />
    </main>
  );
}
