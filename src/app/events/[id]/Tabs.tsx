"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { LinkPending } from "@/components/LinkPending";

export function Tabs({ id }: { id: string }) {
  const path = usePathname();
  const bar = useRef<HTMLElement>(null);
  // On a narrow screen the tabs slide sideways, so keep the open one in view.
  useEffect(() => {
    const current = bar.current?.querySelector<HTMLElement>("[aria-current]");
    if (current) bar.current!.scrollLeft = current.offsetLeft - bar.current!.offsetLeft - 40;
  }, [path]);
  const tabs = [
    ["Guests", `/events/${id}`],
    ["Seating", `/events/${id}/seating`],
    ["Invitation", `/events/${id}/invitation`],
    ["Page sections", `/events/${id}/sections`],
    ["Email", `/events/${id}/email`],
    ["Admins", `/events/${id}/admins`],
  ];

  return (
    <nav aria-label="Event" ref={bar} className="z-20 mt-2 mb-6 flex gap-x-6 overflow-x-auto border-b border-edge bg-paper [scrollbar-width:none] md:sticky md:top-0">
      {tabs.map(([label, href]) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className="flex min-h-12 shrink-0 items-center gap-2 border-b-4 border-transparent font-bold whitespace-nowrap -outline-offset-3 aria-[current=page]:border-plum-ink"
        >
          {label}
          <LinkPending />
        </Link>
      ))}
    </nav>
  );
}
