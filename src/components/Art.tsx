"use client";

import { useState } from "react";

/** The theme's artwork. It animates in, then idles; a tap plays the entrance again. */
export function Art({ id, svg }: { id: string; svg: string }) {
  const [play, setPlay] = useState(0);
  const [still, setStill] = useState(false);
  return (
    <>
    <button type="button" className="art cursor-pointer" aria-label="Play the artwork again" onClick={() => setPlay((n) => n + 1)}>
      {/* Fixed drawings from the theme list, never anything an organizer typed. A new key restarts them. */}
      <span key={play} data-art={id} aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
    </button>
    {/* Anything that keeps moving must be stoppable. */}
    <button type="button" data-still={still || undefined} className="link justify-self-end text-sm motion-reduce:hidden" onClick={() => setStill(!still)}>
      {still ? "Play" : "Pause"} animations
    </button>
    </>
  );
}
