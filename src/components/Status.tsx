import { Colophon } from "./ui";

export function Status({ title, children, ink }: { title: string; children?: React.ReactNode; ink?: string }) {
  return (
    <main data-ink={ink} className="flex flex-1 flex-col justify-center gap-4 bg-event p-8 text-on-event">
      <h1 className="text-4xl">{title}</h1>
      {children}
      <Colophon />
    </main>
  );
}
