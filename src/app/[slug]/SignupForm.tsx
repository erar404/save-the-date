"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { askToJoin } from "./actions";

export function SignupForm({ slug, limit }: { slug: string; limit: number }) {
  const [others, setOthers] = useState<number[]>([]);

  return (
    <ActionForm
      action={async (state, data) => {
        const result = await askToJoin(slug, state, data);
        if (result.ok) setOthers([]);
        return result;
      }}
      submit="Ask to join"
      pendingLabel="Sending…"
    >
      <label className="field">
        Your name
        <input className="input" name="name" autoComplete="name" maxLength={120} required />
      </label>
      <label className="field">
        Email
        <input className="input" type="email" name="email" autoComplete="email" maxLength={254} required />
        <span className="hint">Your personal link is sent here.</span>
      </label>
      {others.map((key, i) => (
        <div key={key} className="flex items-end gap-3">
          <label className="field flex-1">
            Name of person {i + 1} you&apos;re bringing
            <input className="input" name="companion" maxLength={120} autoComplete="off" required autoFocus />
          </label>
          <button type="button" className="link min-h-12" aria-label={`Remove person ${i + 1}`} onClick={() => setOthers(others.filter((k) => k !== key))}>
            Remove
          </button>
        </div>
      ))}
      {others.length < limit && (
        <button type="button" className="btn btn-secondary justify-self-start" onClick={() => setOthers([...others, (others.at(-1) ?? 0) + 1])}>
          Bring someone
        </button>
      )}
      <label className="field">
        Note to the host (optional)
        <textarea className="input" name="message" rows={3} maxLength={300} />
      </label>
    </ActionForm>
  );
}
