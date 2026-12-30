import { Colophon } from "@/components/ui";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-4xl">This link doesn&apos;t work</h1>
      <p>Ask your host for a new one.</p>
      <Colophon />
    </main>
  );
}
