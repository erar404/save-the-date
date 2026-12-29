"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkPending } from "@/components/LinkPending";

export function Tabs({ id }: { id: string }) {
  const path = usePathname();
  const tabs = [
    ["Guests", `/events/${id}`],
    ["Seating", `/events/${id}/seating`],
    ["Invitation", `/events/${id}/invitation`],
    ["Page sections", `/events/${id}/sections`],
    ["Email", `/events/${id}/email`],
    ["Admins", `/events/${id}/admins`],
  ];

  return (
    <nav aria-label="Event" className="my-6 flex flex-wrap gap-x-6 border-b border-edge">
      {tabs.map(([label, href]) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className="flex min-h-12 items-center gap-2 border-b-4 border-transparent font-bold aria-[current=page]:border-plum-ink"
        >
          {label}
          <LinkPending />
        </Link>
      ))}
    </nav>
  );
}
