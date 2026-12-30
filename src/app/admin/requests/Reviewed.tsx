"use client";

import { useEffect, useRef } from "react";

/** Says what just happened. It takes focus, since the form that was used has left the page. */
export function Reviewed({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLParagraphElement>(null);
  useEffect(() => box.current?.focus(), [children]);
  return (
    <p ref={box} tabIndex={-1} role="status" className="notice-in rounded-md bg-mist p-4 font-bold">
      {children}
    </p>
  );
}
