"use client";

import { useState } from "react";

/** The theme's artwork. It animates in once; a tap plays it again. */
export function Art({ id, svg }: { id: string; svg: string }) {
  const [play, setPlay] = useState(0);
  return (
    <button type="button" className="art cursor-pointer" aria-label="Play the artwork again" onClick={() => setPlay((n) => n + 1)}>
      {/* Fixed drawings from the theme list, never anything an organizer typed. A new key restarts them. */}
      <span key={play} data-art={id} aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
    </button>
  );
}
