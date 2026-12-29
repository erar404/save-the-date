"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-start justify-center gap-4 p-8">
      <h1 className="text-4xl">Something went wrong</h1>
      <p>Nothing you entered was sent. Try again in a moment.</p>
      <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
    </main>
  );
}
