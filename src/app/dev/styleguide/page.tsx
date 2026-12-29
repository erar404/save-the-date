import { notFound } from "next/navigation";

const inks = ["marigold", "cobalt", "tomato"] as const;

/** Development-only check of the inks and fonts. */
export default function StyleGuide() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main>
      {inks.map((ink) => (
        <section key={ink} data-ink={ink} className="space-y-4 bg-event p-8 text-on-event">
          <h2 className="font-display text-5xl leading-none font-extrabold">Ana and Ben, {ink}</h2>
          <p className="max-w-prose">Atkinson Hyperlegible Next: Saturday, 14 March. Il1 O0.</p>
          <button type="button" className="h-13 rounded-pill bg-plum-ink px-8 font-bold text-paper ring-2 ring-paper">
            I&apos;m in
          </button>
        </section>
      ))}
    </main>
  );
}
