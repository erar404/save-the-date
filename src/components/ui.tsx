export function Colophon({ className = "" }: { className?: string }) {
  return <p className={`text-sm font-bold ${className}`}>made by ERAR404</p>;
}

/** Status text that screen readers announce. Meaning is in the words, not only the colour. */
export function Notice({ error, ok }: { error?: string; ok?: string }) {
  return (
    <p role="status" aria-live="polite" className={error ? "font-bold text-error" : "font-bold text-success"}>
      {error ? `Problem: ${error}` : ok}
    </p>
  );
}
