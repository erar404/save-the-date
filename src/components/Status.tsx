import { colourProps } from "@/lib/themes";
import { Colophon } from "./ui";

export function Status({ title, children, event }: { title: string; children?: React.ReactNode; event?: { ink: string; theme: string | null; palette?: string | null } }) {
  return (
    <main {...(event ? colourProps(event) : {})} className="flex flex-1 flex-col justify-center gap-4 bg-event p-8 text-on-event">
      <h1 className="text-4xl">{title}</h1>
      {children}
      <Colophon />
    </main>
  );
}
