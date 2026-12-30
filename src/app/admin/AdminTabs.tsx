import Link from "next/link";
import { LinkPending } from "@/components/LinkPending";
import { createAdminClient } from "@/lib/supabase/admin";

/** Callers must have checked that the viewer is a web admin. */
export async function AdminTabs({ current }: { current: "/admin" | "/admin/requests" }) {
  const { count } = await createAdminClient().from("event_requests").select("id", { count: "exact", head: true }).eq("status", "pending");
  const tabs = [
    ["/admin", "Events"],
    ["/admin/requests", count ? `Requests (${count} waiting)` : "Requests"],
  ];
  return (
    <nav aria-label="Web admin" className="mb-6 flex gap-x-6 border-b border-edge">
      {tabs.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={current === href ? "page" : undefined}
          className="flex min-h-12 items-center gap-2 border-b-4 border-transparent font-bold -outline-offset-3 aria-[current=page]:border-plum-ink"
        >
          {label}
          <LinkPending />
        </Link>
      ))}
    </nav>
  );
}
