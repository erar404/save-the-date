import type { Metadata } from "next";
import { AdminShell } from "@/components/AdminShell";
import { requireWebAdmin } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { AdminTabs } from "../AdminTabs";
import { Reviewed } from "./Reviewed";
import { RequestList, type Request } from "./RequestList";

export const metadata: Metadata = { title: "Event requests" };

export default async function RequestsPage({ searchParams }: PageProps<"/admin/requests">) {
  const viewer = await requireWebAdmin();
  // Requests are server only, so they are read with the secret key, after the check above.
  const requests = () => createAdminClient().from("event_requests").select("*");
  const [pending, reviewed] = await Promise.all([
    requests().eq("status", "pending").order("created_at"),
    requests().neq("status", "pending").order("reviewed_at", { ascending: false }).limit(30),
  ]);
  if (pending.error || reviewed.error) throw new Error("Couldn't load event requests.");
  const site = new URL(requireEnv("APP_URL")).host;
  const { done } = await searchParams;
  const just = (reviewed.data as Request[]).find((r) => r.id === done);

  return (
    <AdminShell viewer={viewer}>
      <AdminTabs current="/admin/requests" />
      {just && (
        <Reviewed>
          {just.status === "approved" ? "Approved" : "Declined"} {just.name}&apos;s request.{" "}
          {just.notified_at ? "They've been emailed." : "The email didn't send; use Send the email below."}
        </Reviewed>
      )}
      <RequestList pending={pending.data as Request[]} reviewed={reviewed.data as Request[]} site={site} />
    </AdminShell>
  );
}
