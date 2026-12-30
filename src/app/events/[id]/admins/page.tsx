import { eventTitle } from "../title";
import { AdminList, type Admin } from "@/components/AdminList";
import { requireEvent } from "@/lib/auth";

export const generateMetadata = eventTitle("Admins");

export default async function AdminsPage({ params }: PageProps<"/events/[id]/admins">) {
  const { id } = await params;
  const { viewer, supabase } = await requireEvent(id);
  const { data, error } = await supabase.from("event_admins").select("profiles(id, email)").eq("event_id", id);
  if (error) throw new Error("Couldn't load admins.");
  const admins = (data as unknown as { profiles: Admin }[]).map((row) => row.profiles);

  return (
    <div className="grid max-w-xl gap-3">
      <AdminList eventId={id} admins={admins} canChange={viewer.isWebAdmin} />
      {!viewer.isWebAdmin && <p className="hint">Ask a web admin to add or remove people.</p>}
    </div>
  );
}
