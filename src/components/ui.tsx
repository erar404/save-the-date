export function Colophon({ className = "" }: { className?: string }) {
  return <p className={`text-sm font-bold ${className}`}>made by ERAR404</p>;
}

/** Status text that screen readers announce. Meaning is in the words, not only the colour. */
export function Notice({ error, ok, id }: { error?: string; ok?: string; id?: string }) {
  return (
    <p id={id} role="status" aria-live="polite" className={`font-bold ${error ? "text-error" : "text-success"} ${error || ok ? "notice-in" : ""}`}>
      {error ? `Problem: ${error}` : ok}
    </p>
  );
}
