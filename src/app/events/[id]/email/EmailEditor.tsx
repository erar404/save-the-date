"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { Notice } from "@/components/ui";
import { DEFAULT_MESSAGE, DEFAULT_SUBJECT, inviteEmail } from "@/lib/email";
import { formatDate, formatTime } from "@/lib/format";
import { EMAIL_FONTS, lookOf } from "@/lib/themes";
import type { EventRow, FormState } from "@/lib/types";
import { saveEmail } from "./actions";

export function EmailEditor({ event, link, sampleRole }: { event: EventRow; link: string; sampleRole: string }) {
  const [subject, setSubject] = useState(event.email_subject ?? DEFAULT_SUBJECT);
  const [message, setMessage] = useState(event.email_message ?? DEFAULT_MESSAGE);
  const [state, save, pending] = useActionState(saveEmail.bind(null, event.id), {} as FormState);
  const box = useRef<HTMLTextAreaElement>(null);
  const insert = (word: string) => {
    const area = box.current!;
    const { selectionStart: from, selectionEnd: to } = area;
    const next = message.slice(0, from) + word + message.slice(to);
    if (next.length > 1000) return;
    setMessage(next);
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(from + word.length, from + word.length);
    });
  };
  const look = lookOf(event);
  const preview = inviteEmail({
    guest: "Sam",
    role: sampleRole,
    event: event.name,
    date: formatDate(event.event_date),
    details: [event.event_time && formatTime(event.event_time), event.venue].filter(Boolean).join(", "),
    subject,
    message,
    link,
    colours: look,
    headingFont: EMAIL_FONTS[event.font] ?? EMAIL_FONTS.poster,
    art: `data:image/svg+xml,${encodeURIComponent(look.art.replace(/(<svg[^>]*>)/, `$1<rect width="600" height="140" fill="${look.bg}"/>`))}`,
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <form
        className="grid content-start gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => save(data));
        }}
      >
        <label className="field">
          Subject
          <input className="input" name="subject" maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label className="field">
          Message
          <textarea className="input" name="message" ref={box} rows={8} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />
          <span className="hint">{message.length} of 1000</span>
        </label>
        <div role="group" aria-label="Quick inserts" className="flex flex-wrap items-center gap-2">
          <span aria-hidden className="hint">Insert:</span>
          {[["{guest}", "Guest's name"], ["{event}", "Event name"], ["{role}", "Special role"]].map(([word, label]) => (
            <button key={word} type="button" className="chip" onClick={() => insert(word)}>{label}</button>
          ))}
        </div>
        <p className="hint">
          Write {"{guest}"} for the guest&apos;s name, {"{event}"} for the event name and {"{role}"} for their special role. The
          greeting, date, venue and each guest&apos;s personal link are added for you. Sam is shown as {sampleRole} to
          preview a role; guests without one don&apos;t see that line. Colours and artwork follow the invitation theme.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="btn btn-primary" disabled={pending} aria-busy={pending}>
            {pending ? "Saving…" : "Save email"}
          </button>
          <button type="button" className="link" onClick={() => { setSubject(DEFAULT_SUBJECT); setMessage(DEFAULT_MESSAGE); }}>
            Use the standard wording
          </button>
        </div>
        <Notice {...state} />
      </form>

      <section aria-label="Email preview" className="grid content-start gap-2">
        <p className="break-words"><strong>From:</strong> {event.name}</p>
        <p className="break-words"><strong>Subject:</strong> {preview.subject}</p>
        {/* Sandboxed with nothing allowed: it only shows the letter. */}
        <iframe title="Email preview" sandbox="" srcDoc={preview.html} className="h-152 w-full rounded-md border border-edge" />
      </section>
    </div>
  );
}
