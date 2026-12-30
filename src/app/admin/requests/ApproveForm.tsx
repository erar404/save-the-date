"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { slugify } from "@/lib/format";
import { approveRequest } from "./actions";

export function ApproveForm({ id, site, suggested }: { id: string; site: string; suggested: string }) {
  const [slug, setSlug] = useState(slugify(suggested.replace("'s ", " ")));
  return (
    <ActionForm action={approveRequest.bind(null, id)} submit="Approve" pendingLabel="Approving…" resetOnOk={false}>
      <label className="field">
        Event name
        <input className="input" name="name" defaultValue={suggested} maxLength={80} autoComplete="off" required />
      </label>
      <label className="field">
        Custom address
        <span className="affix">
          <span aria-hidden><bdi>{site}/</bdi></span>
          <input
            className="input"
            name="slug"
            value={slug}
            maxLength={50}
            required
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
          />
        </span>
      </label>
    </ActionForm>
  );
}
