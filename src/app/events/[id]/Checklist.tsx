import Link from "next/link";
import { LinkPending } from "@/components/LinkPending";

export type Step = { label: string; href: string; done: boolean };

/** What is left before guests have their links. Gone once everything is done. */
export function Checklist({ steps }: { steps: Step[] }) {
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const next = steps.find((s) => !s.done);

  return (
    <nav aria-label="Getting ready" className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md bg-mist px-3 py-1 sm:mt-3 sm:justify-start sm:py-2">
      <p className="font-bold">
        <span className="max-sm:sr-only">Getting ready: </span>
        {done} of {steps.length} done
      </p>
      <ol className="flex flex-wrap gap-2">
        {steps.map((step, i) => (
          <li key={step.label} className={step === next ? "" : "max-sm:hidden"}>
            <Link href={step.href} className="chip gap-2 not-aria-[current]:bg-paper" aria-current={step === next ? "step" : undefined}>
              <span aria-hidden>{step.done ? "\u2713" : i + 1}</span>
              {step.label}
              {step.done && <span className="sr-only">, done</span>}
              <LinkPending />
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
