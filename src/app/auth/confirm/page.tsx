import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { confirmLink } from "@/app/signin/actions";

// The token is in the address, so it must not leak through the referrer.
export const metadata: Metadata = { title: "Sign in", referrer: "no-referrer" };

export default async function ConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  const { token } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-4xl">One more step</h1>
      {/* A button press, so mail scanners that open links can't use it up. */}
      <ActionForm action={confirmLink} submit="Sign in" pendingLabel="Signing in…">
        <input type="hidden" name="token" value={typeof token === "string" ? token : ""} />
      </ActionForm>
      <Link href="/signin" className="link">Ask for a new link</Link>
    </main>
  );
}
