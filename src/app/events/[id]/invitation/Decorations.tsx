"use client";

import { useState, useTransition } from "react";
import { Busy } from "@/components/Loading";
import { Notice } from "@/components/ui";
import { shrink } from "@/lib/shrink";
import type { FormState } from "@/lib/types";
import { MAX_DECOR } from "@/lib/types";
import { addDecoration, removeDecoration } from "./actions";

export function Decorations({ eventId, photos }: { eventId: string; photos: { path: string; url: string }[] }) {
  const [state, setState] = useState<FormState>({});
  const [progress, setProgress] = useState("");
  const [pending, start] = useTransition();
  const room = MAX_DECOR - photos.length;

  const add = (files: File[]) =>
    start(async () => {
      setState({});
      let added = 0;
      try {
        for (const [i, file] of files.slice(0, room).entries()) {
          setProgress(`Uploading ${i + 1} of ${Math.min(files.length, room)}…`);
          const data = new FormData();
          data.set("photo", await shrink(file));
          const result = await addDecoration(eventId, data);
          if (result.error) return setState({ error: `${file.name}: ${result.error}` });
          added++;
        }
        setState(
          files.length > room
            ? { error: `Added ${added}. There is only room for ${MAX_DECOR} photos.` }
            : { ok: `Added ${added}.` },
        );
      } catch {
        setState({ error: "A photo couldn't be read or sent. Use JPEG, PNG or WebP and try again." });
      } finally {
        setProgress("");
      }
    });

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1 text-[0.9375rem] font-bold">Decoration photos (optional)</legend>
      <p className="hint">
        Up to {MAX_DECOR} snapshots scattered on the invitation. They are saved as soon as you add them.
      </p>
      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {photos.map((photo, i) => (
            <li key={photo.path} className="grid justify-items-center">
              {/* A signed, short-lived address, so next/image would have nothing stable to cache. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt={`Decoration ${i + 1}`} className="size-24 rounded-sm object-cover" />
              <button
                type="button"
                className="link"
                disabled={pending}
                onClick={() => start(async () => setState(await removeDecoration(eventId, photo.path)))}
              >
                Remove<span className="sr-only"> decoration {i + 1}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {room > 0 && (
        <label className="field">
          Add photos
          <input
            className="input"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={pending}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (files.length) add(files);
            }}
          />
        </label>
      )}
      {progress ? <Busy label={progress} /> : pending ? <Busy label="Working…" /> : <Notice {...state} />}
    </fieldset>
  );
}
