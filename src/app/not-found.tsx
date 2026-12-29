import { Colophon } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col justify-center gap-4 p-8">
      <h1 className="text-4xl">This link doesn&apos;t work</h1>
      <p>Ask your host for a new one.</p>
      <Colophon />
    </main>
  );
}
