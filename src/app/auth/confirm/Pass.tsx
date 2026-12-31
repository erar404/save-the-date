"use client";

import Link from "next/link";
import { useActionState } from "react";
import { confirmLink } from "@/app/signin/actions";
import icon from "@/app/icon.svg";
import { Notice } from "@/components/ui";

/** The sign-in button as a backstage pass: it tears as you go through, and is stamped if the link is spent. */
export function Pass({ token }: { token: string }) {
  const [state, run, pending] = useActionState(confirmLink, {});
  const expired = Boolean(state.error) && !pending;

  return (
    <>
      <div className="grid gap-2">
        <h1 className="text-4xl">{expired ? "That pass has run out" : "Your pass is ready"}</h1>
        {!expired && <p>One press and you&apos;re backstage.</p>}
        <Notice error={expired ? state.error : undefined} />
      </div>

      <form action={run} className="pass" data-state={expired ? "expired" : pending ? "torn" : "ready"}>
        <input type="hidden" name="token" value={token} />
        <div className="pass-top">
          {/* Decoration only: the heading and button already say what this is. */}
          <div aria-hidden="true" className="grid justify-items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={icon.src} alt="" width={64} height={64} className="pass-mark" />
            <span className="font-display text-4xl leading-none font-extrabold tracking-[-0.02em]">Admit one</span>
            <span className="font-bold">Organizer, backstage</span>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className="pass-bit" />
            ))}
          </div>
          {expired && <span aria-hidden="true" className="stamp pass-stamp">Expired</span>}
        </div>
        <div className="pass-foot">
          {expired ? (
            // Takes focus, since the button that had it is gone.
            <Link href="/signin" className="btn btn-primary" ref={(link) => link?.focus()}>
              Ask for a new link
            </Link>
          ) : (
            <>
              <button type="submit" disabled={pending} aria-busy={pending} className="btn btn-primary">
                {pending ? "Signing in…" : "Sign in"}
              </button>
              <p className="hint text-center">This link works once, for 15 minutes.</p>
            </>
          )}
        </div>
      </form>

      {!expired && (
        <Link href="/signin" className="link self-center">
          Ask for a new link
        </Link>
      )}
    </>
  );
}
