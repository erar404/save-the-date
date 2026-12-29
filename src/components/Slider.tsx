"use client";

import { useRef, useState } from "react";
import { LoadingImage } from "./LoadingMedia";

export type SlideImage = { url: string; caption: string };

/** Swipe, scroll or use the buttons. It never moves by itself. */
export function Slider({ label, slides }: { label: string; slides: SlideImage[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);

  const go = (index: number) => {
    const list = track.current;
    if (list) list.scrollTo({ left: index * list.clientWidth });
  };

  return (
    <div className="grid min-w-0 gap-2">
      <ul
        ref={track}
        tabIndex={0}
        aria-label={label}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-md [scrollbar-width:none] motion-safe:scroll-smooth"
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {slides.map((slide, i) => (
          <li key={slide.url} className="w-full shrink-0 snap-center">
            <figure className="grid gap-1">
              <LoadingImage src={slide.url} alt={slide.caption || `Photo ${i + 1} of ${slides.length}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              {slide.caption && <figcaption className="text-center break-words" aria-hidden>{slide.caption}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-4">
          <button type="button" className="btn border-current" disabled={at <= 0} onClick={() => go(at - 1)}>
            Previous<span className="sr-only"> photo</span>
          </button>
          <p aria-live="polite" className="font-bold tabular-nums">
            {at + 1} of {slides.length}
          </p>
          <button type="button" className="btn border-current" disabled={at >= slides.length - 1} onClick={() => go(at + 1)}>
            Next<span className="sr-only"> photo</span>
          </button>
        </div>
      )}
    </div>
  );
}
