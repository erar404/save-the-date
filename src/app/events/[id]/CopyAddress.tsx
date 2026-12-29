"use client";

import { useState } from "react";

/** The address everyone shares, one tap to copy. */
export function CopyAddress({ url }: { url: string }) {
  const [said, setSaid] = useState("");

  return (
    <div className="flex flex-wrap items-center gap-x-4">
      <a className="link" href={url} target="_blank" rel="noreferrer">
        Open guest page<span className="sr-only"> in a new tab</span>
      </a>
      <button
        type="button"
        className="link"
        onClick={() => navigator.clipboard.writeText(url).then(() => setSaid("Copied."), () => setSaid(url))}
      >
        Copy address
      </button>
      <span role="status" className="hint break-all">{said}</span>
    </div>
  );
}
