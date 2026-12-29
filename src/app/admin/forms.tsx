"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { slugify } from "@/lib/format";
import type { FormState } from "@/lib/types";
import { createEvent } from "./actions";

export function NewEventForm() {
  const [slug, setSlug] = useState("");
  const [edited, setEdited] = useState(false);

  return (
    <ActionForm
      action={async (state: FormState, data: FormData) => {
        const result = await createEvent(state, data);
        if (result.ok) {
          setSlug("");
          setEdited(false);
        }
        return result;
      }}
      submit="Create event"
      pendingLabel="Creating…"
    >
      <label className="field">
        Event name
        <input
          className="input"
          name="name"
          maxLength={80}
          required
          onChange={(e) => !edited && setSlug(slugify(e.target.value))}
        />
      </label>
      <label className="field">
        Custom address
        <input
          className="input"
          name="slug"
          value={slug}
          required
          maxLength={50}
          aria-describedby="slug-hint"
          onChange={(e) => {
            setEdited(true);
            setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
          }}
        />
        <span id="slug-hint" className="hint break-all">Guests will see /{slug || "your-event"}</span>
      </label>
      <label className="field">
        Date
        <input className="input" type="date" name="date" required />
      </label>
      <label className="field">
        First event admin&apos;s email
        <input className="input" type="email" name="email" required />
      </label>
    </ActionForm>
  );
}
