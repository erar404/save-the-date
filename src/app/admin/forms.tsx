"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { slugify } from "@/lib/format";
import type { FormState } from "@/lib/types";
import { createEvent } from "./actions";

export function NewEventForm({ site }: { site: string }) {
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
          placeholder="Ana and Ben's wedding"
          autoComplete="off"
          maxLength={80}
          required
          onChange={(e) => !edited && setSlug(slugify(e.target.value))}
        />
      </label>
      <label className="field">
        Custom address
        <span className="affix">
          <span aria-hidden><bdi>{site}/</bdi></span>
          <input
            className="input"
            name="slug"
            value={slug}
            placeholder="ana-and-ben"
            required
            maxLength={50}
            onChange={(e) => {
              setEdited(true);
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
            }}
          />
        </span>
        <span className="hint">Filled in from the name. Change it if you like.</span>
      </label>
      <label className="field">
        Date
        <input className="input" type="date" name="date" required />
      </label>
      <label className="field">
        First event admin&apos;s email
        <input className="input" type="email" name="email" placeholder="name@example.com" autoComplete="off" required />
      </label>
    </ActionForm>
  );
}
