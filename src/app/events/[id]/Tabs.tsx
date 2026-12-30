"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkPending } from "@/components/LinkPending";

export function Tabs({ id, waiting }: { id: string; waiting: number }) {
  const path = usePathname();
  const tabs = [
    ["Guests", `/events/${id}`],
    [waiting ? `Approvals (${waiting})` : "Approvals", `/events/${id}/approvals`],
    ["Seating", `/events/${id}/seating`],
    ["Invitation", `/events/${id}/invitation`],
    ["Page sections", `/events/${id}/sections`],
    ["Public page", `/events/${id}/public`],
    ["Email", `/events/${id}/email`],
    ["Admins", `/events/${id}/admins`],
  ];

  return (
    <nav aria-label="Event" className="z-20 mt-2 mb-4 grid grid-cols-4 border-b border-edge bg-paper md:sticky md:top-0 md:mb-6 md:flex md:gap-x-5 md:overflow-x-auto md:[scrollbar-width:none]">
      {tabs.map(([label, href]) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className="flex min-h-12 items-center justify-center gap-2 border-b-4 border-transparent text-center text-sm leading-tight font-bold -outline-offset-3 aria-[current=page]:border-plum-ink max-md:aria-[current=page]:bg-mist md:shrink-0 md:justify-start md:text-base md:whitespace-nowrap"
        >
          {label}
          <LinkPending />
        </Link>
      ))}
    </nav>
  );
}
