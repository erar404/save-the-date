import { ActionForm } from "@/components/ActionForm";
import { Stepper } from "@/components/fields";
import { requireEvent } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { PUBLIC_DETAILS } from "@/lib/public-page";
import { eventTitle } from "../title";
import { savePublicPage } from "./actions";

export const generateMetadata = eventTitle("Public page");

export default async function PublicSettingsPage({ params }: PageProps<"/events/[id]/public">) {
  const { id } = await params;
  const { event } = await requireEvent(id);
  const url = `${requireEnv("APP_URL")}/${event.slug}`;

  return (
    <div className="grid max-w-xl gap-4">
      <p>
        Anyone with <a className="link break-all" href={url} target="_blank" rel="noreferrer">{url}</a> can see this page.
        It always shows the event name and date, never your guest list.
        {event.status !== "published" && " It stays blank until you publish."}
      </p>
      <ActionForm action={savePublicPage.bind(null, id)} submit="Save public page" resetOnOk={false} className="grid gap-6">
        <fieldset className="grid">
          <legend className="mb-1 text-xl font-bold">Also show</legend>
          {Object.entries(PUBLIC_DETAILS).map(([key, label]) => (
            <label key={key} className="flex min-h-12 items-center gap-3">
              <input type="checkbox" name="show" value={key} defaultChecked={event.public_show.includes(key)} className="size-6 shrink-0" />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="field">
          Welcome note (optional)
          <textarea className="input" name="note" rows={3} maxLength={400} defaultValue={event.public_note ?? ""} />
        </label>
        <fieldset className="grid gap-3">
          <legend className="mb-1 text-xl font-bold">Sign-ups</legend>
          <label className="flex min-h-12 items-center gap-3 font-bold">
            <input type="checkbox" role="switch" name="signup" defaultChecked={event.public_signup} className="size-6 shrink-0" />
            Let visitors ask to join
          </label>
          <p className="hint">You approve each one on the Approvals tab. Anyone approved gets their personal link by email. Sign-ups close after your reply date.</p>
          <Stepper label="Others each person may bring" name="plusOnes" min={0} max={10} defaultValue={event.public_plus_ones} />
        </fieldset>
      </ActionForm>
    </div>
  );
}
