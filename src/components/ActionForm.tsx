"use client";

import { useActionState, useEffect, useId, useRef, startTransition } from "react";
import type { FormState } from "@/lib/types";
import { Notice } from "./ui";

/** A form that keeps what was typed when the server reports a problem. */
export function ActionForm({
  action,
  submit,
  pendingLabel = "Saving…",
  variant = "primary",
  resetOnOk = true,
  className = "grid gap-3",
  children,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  submit: string;
  pendingLabel?: string;
  variant?: "primary" | "secondary";
  resetOnOk?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const [state, run, pending] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);
  const notice = useId();

  // Marks the field an error is about, and goes there.
  useEffect(() => {
    const input = state.field ? form.current?.elements.namedItem(state.field) : null;
    if (!(input instanceof HTMLElement)) return;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", notice);
    input.focus();
    return () => {
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    };
  }, [state, notice]);

  useEffect(() => {
    if (!state.ok || !resetOnOk) return;
    form.current?.reset();
    form.current?.querySelector<HTMLElement>("[data-refocus]")?.focus();
  }, [state, resetOnOk]);

  return (
    <form
      ref={form}
      className={className}
      action={run}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => run(data));
      }}
    >
      {children}
      <button type="submit" disabled={pending} aria-busy={pending} className={`btn btn-${variant} justify-self-start max-sm:justify-self-stretch`}>
        {pending ? pendingLabel : submit}
      </button>
      <Notice {...state} id={notice} />
    </form>
  );
}
