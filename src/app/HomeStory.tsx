"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Logo } from "@/components/Logo";
import { placedSections } from "@/components/PageSections";
import { Poster, type PosterEvent } from "@/components/Poster";
import { Colophon } from "@/components/ui";
import { DESIGNS, SHAPES } from "@/lib/designs";
import { parseSections } from "@/lib/sections";
import { FONTS, INK_COLOURS, lookOf, OCCASIONS, TEXT_FONTS, THEMES, type Font, type Occasion, type TextFont } from "@/lib/themes";
import { Backdrop } from "./Backdrop";
import { TearStub } from "./TearStub";

const BRAND = { bg: INK_COLOURS.marigold.bg, fg: INK_COLOURS.marigold.fg, accent: INK_COLOURS.forest.bg };
const NIGHT = { bg: INK_COLOURS.night.bg, fg: INK_COLOURS.night.fg, accent: INK_COLOURS.marigold.bg };

/** Made-up events, one for each occasion. */
const SAMPLES: Record<Occasion, { name: string; venue: string }> = {
  wedding: { name: "Ana and Ben", venue: "The Garden Pavilion, Tagaytay" },
  birthday: { name: "Lola turns 80", venue: "Casa Amparo, Quezon City" },
  anniversary: { name: "Rosa and Nilo", venue: "Harbour View Hall, Manila" },
  outing: { name: "Team beach day", venue: "Laiya, Batangas" },
  corporate: { name: "Awards night", venue: "Grand Ballroom, Makati" },
};
const themesFor = (occasion: Occasion) => Object.keys(THEMES).filter((id) => THEMES[id].occasion === occasion);

// Slideshow pictures drawn from the themes' own artwork, so the demo needs no photo files.
// These three are centred drawings, so they survive being cut to a square.
const picture = (theme: string) => {
  const { art, bg } = lookOf({ theme });
  return `data:image/svg+xml,${encodeURIComponent(art.replace("<svg ", `<svg style="background:${bg}" `))}`;
};
const PHOTOS = ["birthday-disco", "anniversary-hearts", "corporate-gala"].map((theme) => ({ path: `demo/${theme}`, url: picture(theme) }));
const SECTIONS = parseSections(
  [
    { id: "a", type: "text", title: "Getting there", place: "end", design: "postcard", body: [{ kind: "p", runs: [{ t: "A shuttle leaves the office at seven. Bring a hat and " }, { t: "plenty of sunscreen", b: true }, { t: "." }] }] },
    { id: "b", type: "slider", title: "Last year", place: "end", design: "plain", shape: "polaroid", photos: PHOTOS.map((p, i) => ({ path: p.path, caption: ["The dancing", "The toasts", "The awards"][i] })) },
  ],
  "demo",
);

type Chapter = "start" | "designs" | "lettering" | "replies" | "sections" | "venue" | "seating";

const PEOPLE = ["Maria", "Ramon", "Jose", "Paolo", "Carmen", "Liza", "Tess", "Noel", "Bea", "Migs", "Ina", "Rico"];

function Floor({ seated }: { seated: boolean }) {
  return (
    <div className="grid gap-6 p-5">
      <p className="font-display text-2xl font-bold">{seated ? "12 of 12 seated" : "0 of 12 seated"}</p>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8">
        {["Family", "Barkada", "Office"].map((table, t) => (
          <li key={table} className="grid justify-items-center gap-2 last:col-span-2">
            <span className="floor-table">
              {Array.from({ length: 4 }, (_, i) => {
                const n = t * 4 + i;
                return (
                  <span key={i} aria-hidden className="floor-chair" data-taken={seated || undefined} style={{ "--i": i, "--n": n } as React.CSSProperties}>
                    {seated ? PEOPLE[n][0] : ""}
                    <span className="seat-name">{seated ? PEOPLE[n] : "Empty"}</span>
                  </span>
                );
              })}
              <span className="font-bold">{table}</span>
            </span>
            <span className="text-sm">{seated ? PEOPLE.slice(t * 4, t * 4 + 4).join(", ") : "4 chairs free"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A working reply card that sends nothing. */
function SampleReply() {
  const [coming, setComing] = useState<boolean | null>(null);
  return (
    <section data-focus="replies" aria-label="Sample reply card" className="grid gap-3 rounded-md bg-paper p-5 text-plum-ink">
      {coming === null ? (
        <>
          <p className="font-display text-2xl font-bold">Can you make it?</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setComing(true)}>I&apos;m in</button>
            <button type="button" className="btn btn-secondary" onClick={() => setComing(false)}>Can&apos;t make it</button>
          </div>
        </>
      ) : (
        <div role="status" className="grid gap-3">
          <p className={`stamp justify-self-start ${coming ? "text-success" : ""}`}>{coming ? "I'm in" : "Can't make it"}</p>
          <p className="font-bold">{coming ? "With Ramon Santos. See you there." : "Thanks for letting us know."}</p>
          <button type="button" className="link justify-self-start" onClick={() => setComing(null)}>Change the sample reply</button>
        </div>
      )}
    </section>
  );
}

function Choice({ pressed, onClick, children, ...rest }: React.ComponentProps<"button"> & { pressed: boolean }) {
  return (
    <button type="button" className="home-chip" aria-pressed={pressed} onClick={onClick} {...rest}>
      {children}
    </button>
  );
}

export function HomeStory() {
  const [chapter, setChapter] = useState<Chapter | "end">("start");
  const [occasion, setOccasion] = useState<Occasion>("birthday");
  const [design, setDesign] = useState(1);
  const [font, setFont] = useState<Font>("serif");
  const [textFont, setTextFont] = useState<TextFont>("book");
  const [seated, setSeated] = useState(false);
  const [still, setStill] = useState(false);
  // The lettering samples wait until they're reached, so their typefaces aren't downloaded up front.
  const [tasted, setTasted] = useState(false);
  if (chapter === "lettering" && !tasted) setTasted(true);
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const moving = useRef(true);

  useEffect(() => {
    moving.current = !still;
  }, [still]);

  /** Changes what is on show. Where the browser can, the new colours open out from the invitation. */
  function show(update: () => void) {
    const calm = !moving.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !document.startViewTransition) return update();
    const box = stage.current!.getBoundingClientRect();
    const html = document.documentElement;
    html.style.setProperty("--wipe", `${box.left + box.width / 2}px ${box.top + box.height / 2}px`);
    html.classList.add("home-wipe");
    const transition = document.startViewTransition(() => flushSync(update));
    // A newer change cuts an older one short, which rejects these.
    transition.ready.catch(() => {});
    transition.finished.finally(() => html.classList.remove("home-wipe"));
  }
  const showRef = useRef(show);

  // The chapter crossing the reading line decides what the invitation shows.
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 1023px) and (min-height: 501px), (max-width: 1023px) and (orientation: portrait)").matches;
    const watch = new IntersectionObserver(
      (entries) => {
        // A fast scroll can report several at once; the last is where the reader is now.
        const seen = entries.findLast((e) => e.isIntersecting);
        if (seen) showRef.current(() => setChapter((seen.target as HTMLElement).dataset.chapter as Chapter | "end"));
      },
      // On phones the invitation takes the top of the screen, so the line sits lower.
      { rootMargin: narrow ? "-74% 0px -25% 0px" : "-50% 0px -49% 0px" },
    );
    root.current!.querySelectorAll("[data-chapter]").forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, []);

  // Brings the part being talked about into view inside the invitation, without moving the page.
  useEffect(() => {
    const box = frame.current!;
    const target = box.querySelector(chapter === "sections" ? ".sections-slot" : chapter === "venue" ? ".attire" : `[data-focus="${chapter}"]`);
    const top = target ? box.scrollTop + target.getBoundingClientRect().top - box.getBoundingClientRect().top - 16 : 0;
    box.scrollTo({ top, behavior: moving.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
  }, [chapter]);

  const theme =
    chapter === "designs" ? themesFor(occasion)[design]
    : chapter === "lettering" ? "anniversary-golden"
    : chapter === "sections" ? "outing-beach"
    : chapter === "venue" ? "corporate-gala"
    : "wedding-garden";
  const kind = THEMES[theme].occasion;
  const event: PosterEvent = {
    name: SAMPLES[kind].name,
    event_date: "2027-06-12",
    event_time: "16:00",
    venue: SAMPLES[kind].venue,
    theme,
    font: chapter === "lettering" ? font : THEMES[theme].font,
    text_font: chapter === "lettering" ? textFont : "clear",
    message: chapter === "sections" || chapter === "venue" ? null : "We would love to celebrate with you. Dinner and dancing to follow.",
    ...(chapter === "venue" && {
      dress_code: "Black tie, with a touch of gold",
      attire: [{ colour: "#d0a845", label: "Honorees" }, { colour: "#3d3550", label: "Guests" }, { colour: "#8a2d3b", label: "Hosts" }],
    }),
  };
  const look = lookOf(event);
  // The page wears the invitation's colours, except where the brand speaks for itself.
  const page = chapter === "start" || chapter === "end" ? BRAND : chapter === "seating" ? NIGHT : look;
  const paint = (c: { bg: string; fg: string; accent: string }) => ({ "--event-ink": c.bg, "--event-text": c.fg, "--event-accent": c.accent }) as React.CSSProperties;
  const extra = chapter === "sections" ? placedSections({ sections: SECTIONS, photos: PHOTOS, look, headings: "p" }) : {};

  return (
    <main ref={root} className="home relative flex-1 bg-event text-on-event" style={paint(page)} data-still={still || undefined}>
      <Backdrop fg={page.fg} accent={page.accent} still={still} />
      <button type="button" className="home-pause motion-reduce:hidden" onClick={() => setStill(!still)}>
        <span aria-hidden className="lg:hidden">{still ? "▶" : "❚❚"}</span>
        <span className="max-lg:sr-only">{still ? "Play motion" : "Pause motion"}</span>
      </button>

      <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-10">
        <header className="flex flex-wrap items-center justify-between gap-3 py-4">
          <Logo className="text-xl" />
          <Link href="/signin" className="link">Organizer sign in</Link>
        </header>

        <div className="home-grid grid gap-x-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
          <div data-chapter="start" className="home-chapter content-center gap-6 lg:col-start-1">
            <h1 className="home-title">
              <span>Save</span> <span>the</span> <span>date</span>
            </h1>
            <p className="max-w-[30ch] text-2xl font-bold">Invitations that feel addressed to you, with replies, seating and the whole night in one link.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/request" className="home-solid">Request an event</Link>
              <a href="#designs" className="home-chip">See what it does</a>
            </div>
            <p className="max-w-[40ch]">Got an invitation? Open the personal link your host sent you.</p>
          </div>

          <div ref={stage} className="home-stage lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div
              ref={frame}
              tabIndex={0}
              role="region"
              aria-label={chapter === "seating" ? "Sample seating plan" : "Sample invitation"}
              className="home-frame"
              style={paint(chapter === "seating" ? NIGHT : look)}
            >
              {chapter === "seating" ? (
                <Floor seated={seated} />
              ) : (
                <div className="grid gap-5 p-5">
                  <Poster
                    preview
                    event={event}
                    greeting={chapter === "replies" ? "Hi Maria, save the date." : undefined}
                    role={chapter === "replies" ? "Maid of honor" : undefined}
                    extra={extra}
                  />
                  {chapter === "replies" && (
                    <div data-text-font="clear">
                      <SampleReply />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-start-1">
            <section id="designs" data-chapter="designs" className="home-chapter">
              <h2>A look for every occasion</h2>
              <p>{Object.keys(THEMES).length} ready designs, each with its own artwork and movement. Or one of {Object.keys(INK_COLOURS).length} plain colours, or a palette of your own.</p>
              <div role="group" aria-label="Occasion" className="flex flex-wrap gap-2">
                {(Object.keys(OCCASIONS) as Occasion[]).map((o) => (
                  <Choice key={o} pressed={occasion === o} onClick={() => show(() => { setChapter("designs"); setOccasion(o); setDesign(0); })}>{OCCASIONS[o]}</Choice>
                ))}
              </div>
              <button type="button" className="home-solid justify-self-start" onClick={() => show(() => { setChapter("designs"); setDesign((d) => (d + 1) % themesFor(occasion).length); })}>
                Try the next design
              </button>
              <p aria-live="polite">Showing {THEMES[themesFor(occasion)[design]].name}.</p>
            </section>

            <section data-chapter="lettering" className="home-chapter">
              <h2>Lettering that sounds like you</h2>
              <p>Choose how the headline speaks, then how everything else reads.</p>
              <div role="group" aria-label="Headline lettering" className="flex flex-wrap gap-2">
                {(Object.keys(FONTS) as Font[]).map((f) => (
                  <Choice key={f} data-font={tasted ? f : undefined} pressed={font === f} onClick={() => { setChapter("lettering"); setFont(f); }}>
                    <span className={tasted ? "poster-type" : undefined}>{FONTS[f]}</span>
                  </Choice>
                ))}
              </div>
              <div role="group" aria-label="Text lettering" className="flex flex-wrap gap-2">
                {(Object.keys(TEXT_FONTS) as TextFont[]).map((f) => (
                  <Choice key={f} pressed={textFont === f} onClick={() => { setChapter("lettering"); setTextFont(f); }}>
                    <span data-text-font={tasted ? f : undefined}>{TEXT_FONTS[f]}</span>
                  </Choice>
                ))}
              </div>
            </section>

            <section data-chapter="replies" className="home-chapter">
              <h2>One link for each guest</h2>
              <p>Every guest is greeted by name, told their part in the night, and answers in two taps. Try the card.</p>
              <ul aria-label="Also included" className="flex flex-wrap gap-2">
                {["Named plus-ones", "Special roles", "Reply-by date", "Add to calendar", "Batched emails in your words"].map((item) => (
                  <li key={item} className="home-stub">{item}</li>
                ))}
              </ul>
            </section>

            <section data-chapter="sections" className="home-chapter">
              <h2>Build the page your way</h2>
              <p>Add notes, slideshows, video and music, then drag each one to where it belongs.</p>
              <p>
                Format the words like a document, frame them in any of {Object.keys(DESIGNS).length} layouts, cut pictures into {Object.keys(SHAPES).length} shapes, and add a YouTube video or a small music player.
              </p>
            </section>

            <section data-chapter="venue" className="home-chapter">
              <h2>Where to go, what to wear</h2>
              <p>Find the venue on Google Maps and it appears on the invitation. Add a dress code and name a colour for each group.</p>
            </section>

            <section data-chapter="seating" className="home-chapter">
              <h2>Know who&apos;s coming, and where they sit</h2>
              <p>Replies fill the guest list as they arrive. Set up tables, then seat everyone at once or pick each chair, plus-ones included.</p>
              <ul className="home-list">
                <li>Import and export the guest list as a spreadsheet file</li>
                <li>A floor view of every table</li>
                <li>Appoint admins to run each event with you</li>
              </ul>
              <button type="button" className="home-solid justify-self-start" aria-pressed={seated} onClick={() => { setChapter("seating"); setSeated(!seated); }}>
                {seated ? "Clear the tables" : "Seat everyone"}
              </button>
            </section>
          </div>
        </div>

        <section data-chapter="end" aria-labelledby="end-heading" className="grid gap-10 py-20 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="grid gap-5">
            <h2 id="end-heading" className="text-[clamp(2.75rem,8vw,5.5rem)] leading-[0.92] tracking-[-0.03em]">Your night, on one ticket</h2>
            <p className="max-w-[40ch] text-xl">Organizers sign in with a link sent by email. No password to remember.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/request" className="home-solid">Request an event</Link>
              <Link href="/signin" className="home-chip">Sign in to your events</Link>
            </div>
          </div>
          <TearStub>
            <h2 className="mb-3 text-2xl">How it works</h2>
            <ol className="grid list-decimal gap-2 pl-6 text-lg marker:font-display marker:font-extrabold">
              <li>Request an event. We review it and email you the answer.</li>
              <li>Once approved, sign in with your email and design the invitation.</li>
              <li>Add your guests and send each one a personal link.</li>
              <li>Guests reply, naming anyone they are bringing.</li>
              <li>Set up tables and seat everyone who is coming.</li>
            </ol>
          </TearStub>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-current pt-6 pb-20">
          <Logo />
          <Colophon />
        </footer>
      </div>
    </main>
  );
}
