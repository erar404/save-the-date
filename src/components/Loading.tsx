/** A small ring that turns while something is under way. Always shown beside words. */
export function Spinner() {
  return <span aria-hidden className="spinner" />;
}

export function Busy({ label }: { label: string }) {
  return (
    <p role="status" className="flex items-center gap-2 font-bold">
      <Spinner />
      {label}
    </p>
  );
}

/** Stands in for a screen while its data is fetched: a ticket stub and the shape of what's coming. */
export function ScreenLoading({ label, rows = 4 }: { label: string; rows?: number }) {
  return (
    <div className="screen-loading grid gap-4" role="status">
      <p className="flex items-center gap-3 font-bold">
        <span aria-hidden className="ticket-loader" />
        {label}
      </p>
      <div aria-hidden className="grid gap-3">
        <div className="skeleton h-9 w-2/3 max-w-sm" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="skeleton h-12" style={{ animationDelay: `${i * 0.12}s` }} />
        ))}
      </div>
    </div>
  );
}

/** The whole page, for screens that bring their own header. */
export function PageLoading({ label }: { label: string }) {
  return (
    <>
      <div aria-hidden className="h-16 border-b border-edge" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-8">
        <ScreenLoading label={label} />
      </main>
    </>
  );
}
