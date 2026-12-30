export function Colophon({ className = "" }: { className?: string }) {
  return (
    <p className={`text-sm font-bold ${className}`}>
      made by{" "}
      {/* No referrer: a guest's address holds their personal code. */}
      <a href="https://erar-portfolio.vercel.app/" rel="noreferrer" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-3 hover:decoration-[3px]">
        ERAR404
      </a>
    </p>
  );
}

/** Status text that screen readers announce. Meaning is in the words, not only the colour. */
export function Notice({ error, ok, id }: { error?: string; ok?: string; id?: string }) {
  return (
    <p id={id} role="status" aria-live="polite" className={`font-bold ${error ? "text-error" : "text-success"} ${error || ok ? "notice-in" : ""}`}>
      {error ? `Problem: ${error}` : ok}
    </p>
  );
}
