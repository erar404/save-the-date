import { addEventAdmin, removeEventAdmin } from "@/app/admin/actions";
import { ActionForm } from "./ActionForm";

export type Admin = { id: string; email: string };

/** Who manages an event. Only web admins get the controls. */
export function AdminList({ eventId, admins, canChange }: { eventId: string; admins: Admin[]; canChange: boolean }) {
  return (
    <div className="grid gap-3">
      {admins.length === 0 && <p>No event admins yet.</p>}
      <ul className="grid gap-2">
        {admins.map((admin) => (
          <li key={admin.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-edge pb-2">
            <span className="break-all">{admin.email}</span>
            {canChange && (
              <ActionForm
                action={removeEventAdmin.bind(null, eventId, admin.id)}
                submit="Remove"
                variant="secondary"
                className="flex flex-wrap items-center gap-2"
              />
            )}
          </li>
        ))}
      </ul>
      {canChange && (
        <ActionForm action={addEventAdmin.bind(null, eventId)} submit="Add admin" variant="secondary">
          <label className="field">
            Add an admin by email
            <input className="input" type="email" name="email" placeholder="name@example.com" autoComplete="off" required />
          </label>
        </ActionForm>
      )}
    </div>
  );
}
