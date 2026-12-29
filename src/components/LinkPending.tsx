"use client";

import { useLinkStatus } from "next/link";
import { Spinner } from "./Loading";

/** Put inside a Link: shows a ring while the next screen is on its way. */
export function LinkPending() {
  return useLinkStatus().pending ? (
    <>
      <Spinner />
      <span className="sr-only">Loading</span>
    </>
  ) : null;
}
