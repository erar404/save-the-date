"use client";

import { useState, useTransition } from "react";
import { Notice } from "@/components/ui";
import type { Invited } from "@/lib/public";
import { sendReply } from "./actions";

export function Stub({
  slug,
  code,
  limit,
  initial,
  closed,
  calendar,
}: {
  slug: string;
  code: string;
  limit: number;
  initial: Invited["reply"];
  /** Why replies are closed, if they are. */
  closed: string | null;
  calendar: { google: string; ics: string };
}) {
  const [saved, setSaved] = useState(initial);
  const [editing, setEditing] = useState(!initial);
  const [attending, setAttending] = useState<boolean | null>(initial?.attending ?? null);
  const [names, setNames] = useState<string[]>(initial?.names ?? []);
  const [message, setMessage] = useState(initial?.message ?? "");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function send() {
    if (attending === null) return;
    setError(undefined);
    const reply = { attending, message, names: attending ? names : [] };
    start(async () => {
      try {
        const result = await sendReply(slug, code, reply);
        if (result.error) return setError(result.error);
        setSaved(reply);
        setEditing(false);
      } catch {
        setError("Your reply didn't send. Check your connection and try again.");
      }
    });
  }

  if (closed || !editing) {
    return (
      <div className="grid gap-4" role="status">
        {saved ? (
          <>
            <p className={`stamp justify-self-start ${saved.attending ? "text-success" : "text-plum-ink"}`}>
              {saved.attending ? "I'm in" : "Can't make it"}
            </p>
            <p className="font-bold">{saved.attending ? "You're on the list. See you there." : "Thanks for letting us know."}</p>
            {saved.names.length > 0 && <p>With {saved.names.map((n, i) => n.trim() || `guest ${i + 1}`).join(", ")}</p>}
          </>
        ) : (
          <p className="font-bold">You didn&apos;t reply.</p>
        )}
        {closed && <p>{closed}</p>}
        {(!saved || saved.attending) && (
          <div className="flex flex-wrap gap-3">
            <a className="btn btn-primary" href={calendar.google} target="_blank" rel="noreferrer">Add to Google Calendar</a>
            <a className="btn btn-secondary" href={calendar.ics}>Other calendar</a>
          </div>
        )}
        {!closed && (
          <button type="button" className="link justify-self-start" onClick={() => setEditing(true)}>Change my reply</button>
        )}
      </div>
    );
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <h2 className="text-2xl">Can you make it?</h2>
      <div className="grid grid-cols-2 gap-3">
        {[true, false].map((value) => (
          <button
            key={String(value)}
            type="button"
            aria-pressed={attending === value}
            className={`btn min-h-16 ${attending === value ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setAttending(value)}
          >
            {value ? "I'm in" : "Can't make it"}
          </button>
        ))}
      </div>

      {attending && limit > 0 && (
        <fieldset className="grid gap-3">
          <legend className="mb-2 font-display text-xl font-bold">Who are you bringing?</legend>
          {names.map((name, i) => (
            <div key={i} className="perforation flex items-end gap-3 pt-3">
              <label className="field flex-1">
                Plus-one {i + 1} name
                <input
                  className="input"
                  value={name}
                  maxLength={120}
                  required
                  // Spaces alone aren't a name.
                  pattern=".*\S.*"
                  autoComplete="off"
                  autoFocus={name === ""}
                  onChange={(e) => setNames(names.map((n, j) => (j === i ? e.target.value : n)))}
                />
              </label>
              <button type="button" className="link" onClick={() => setNames(names.filter((_, j) => j !== i))}>
                Remove<span className="sr-only"> plus-one {i + 1}</span>
              </button>
            </div>
          ))}
          {names.length < limit ? (
            <button type="button" className="btn btn-secondary justify-self-start" onClick={() => setNames([...names, ""])}>
              Add a plus-one
            </button>
          ) : (
            <p className="hint">That&apos;s all {limit} of your plus-ones.</p>
          )}
        </fieldset>
      )}

      {attending === false && (
        <label className="field">
          A note to your host (optional)
          <textarea className="input" rows={3} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>
      )}

      {attending !== null && (
        <button type="submit" className="btn btn-primary" disabled={pending} aria-busy={pending}>
          {pending ? "Sending…" : "Send reply"}
        </button>
      )}
      <Notice error={error} />
    </form>
  );
}
