"use client";

import { useEffect, useRef, useState } from "react";
import type { Shape } from "@/lib/designs";
import { LoadingImage } from "./LoadingMedia";

export type SlideImage = { url: string; caption: string };

const PAUSE = 5000;

/**
 * Moves on every five seconds, and holds still while someone is pointing at it, has the keyboard
 * inside it, has pressed Pause, or has asked their device for less motion.
 */
export function Slider({ label, slides, shape = "rounded" }: { label: string; slides: SlideImage[]; shape?: Shape }) {
  const track = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const many = slides.length > 1;

  const go = (index: number) => {
    const list = track.current;
    if (list) list.scrollTo({ left: index * list.clientWidth });
  };

  useEffect(() => {
    if (!many || stopped || held || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Restarted whenever the picture changes, so a swipe gets its full five seconds too.
    const timer = setTimeout(() => go((at + 1) % slides.length), PAUSE);
    return () => clearTimeout(timer);
  }, [at, many, stopped, held, slides.length]);

  return (
    <div
      className="grid min-w-0 gap-2"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
    >
      <ul
        ref={track}
        tabIndex={0}
        aria-label={label}
        data-shape={shape}
        className="slides flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] motion-safe:scroll-smooth"
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {slides.map((slide, i) => (
          <li key={slide.url} className="w-full shrink-0 snap-center">
            <figure className="grid justify-items-center gap-1">
              <span className="slide-frame">
                <LoadingImage src={slide.url} alt={slide.caption || `Photo ${i + 1} of ${slides.length}`} loading="lazy" className="slide-image w-full object-cover" />
              </span>
              {slide.caption && <figcaption className="text-center break-words" aria-hidden>{slide.caption}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
      {many && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <button type="button" className="btn border-current" disabled={at <= 0} onClick={() => go(at - 1)}>
            Previous<span className="sr-only"> photo</span>
          </button>
          {/* Announced only while still; a moving show would interrupt a screen reader every five seconds. */}
          <p aria-live={stopped || held ? "polite" : "off"} className="font-bold tabular-nums">
            {at + 1} of {slides.length}
          </p>
          <button type="button" className="btn border-current" disabled={at >= slides.length - 1} onClick={() => go(at + 1)}>
            Next<span className="sr-only"> photo</span>
          </button>
          <button type="button" className="link motion-reduce:hidden" onClick={() => setStopped(!stopped)}>
            {stopped ? "Play" : "Pause"}<span className="sr-only"> slideshow</span>
          </button>
        </div>
      )}
    </div>
  );
}
