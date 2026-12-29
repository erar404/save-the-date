import { colourProps } from "@/lib/themes";
import { Colophon } from "./ui";

export function Status({ title, children, event }: { title: string; children?: React.ReactNode; event?: { ink: string; theme: string | null; palette?: string | null } }) {
  return (
    <main {...(event ? colourProps(event) : {})} className="flex flex-1 flex-col justify-center bg-event p-6 text-on-event">
      <div className="mx-auto grid w-full max-w-md gap-4">
      <h1 className="text-4xl">{title}</h1>
      {children}
      <Colophon />
      </div>
    </main>
  );
}
