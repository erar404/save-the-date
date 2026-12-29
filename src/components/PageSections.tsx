import { LoadingFrame } from "./LoadingMedia";
import { RichText } from "./RichText";
import { Slider } from "./Slider";
import { DESIGNS, PLACES, type Place } from "@/lib/designs";
import { hasContent, type Section } from "@/lib/sections";

type Props = {
  sections: Section[];
  /** Signed address of each slider photo, by its stored path. */
  photos: { path: string; url: string }[];
  /** The invitation's colours, so chosen text colours can be kept readable. */
  look: { bg: string; fg: string };
  /** The preview uses plain text, so the admin page keeps one outline. */
  headings?: "h2" | "p";
};

export function PageSections({ sections, photos, look, headings = "h2" }: Props) {
  const shown = sections.filter(hasContent);
  if (shown.length === 0) return null;
  const Heading = headings;
  const urls = new Map(photos.map((p) => [p.path, p.url]));

  return (
    <div data-reveal className="sections-slot grid w-full max-w-xl gap-10">
      {shown.map((section) => (
        <section key={section.id} data-section={section.id} data-design={section.design} className="sec grid min-w-0 gap-3">
          {section.title && <Heading className="sec-title font-display text-2xl font-bold break-words">{section.title}</Heading>}
          {section.type === "text" && <RichText blocks={section.body} on={DESIGNS[section.design].inverted ? look.fg : look.bg} />}
          {section.type === "slider" && (
            <Slider
              label={section.title || "Photos"}
              shape={section.shape}
              slides={section.photos.flatMap((p) => (urls.has(p.path) ? [{ url: urls.get(p.path)!, caption: p.caption }] : []))}
            />
          )}
          {section.type === "media" && (
            // YouTube requires its player to stay visible, whole and at least 200px, so the shape only frames it.
            <div data-shape={section.shape} className={`video-frame w-full min-w-0 ${section.mode === "music" ? "max-w-sm justify-self-center" : ""}`}>
              <LoadingFrame
                title={section.title || (section.mode === "music" ? "Music player" : "Video player")}
                src={`https://www.youtube-nocookie.com/embed/${section.videoId}?rel=0&playsinline=1`}
                // YouTube needs the site's address to play. Only the origin is sent, never the guest's code.
                referrerPolicy="strict-origin-when-cross-origin"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                loading="lazy"
                className={`w-full border-0 bg-plum-ink ${section.mode === "music" ? "h-[200px]" : "aspect-video min-h-[200px]"}`}
              />
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

/** The sections for each spot on the invitation. Spots with nothing to show are left out. */
export function placedSections({ sections, ...rest }: Props) {
  return Object.fromEntries(
    (Object.keys(PLACES) as Place[]).flatMap((place) => {
      const here = sections.filter((s) => s.place === place && hasContent(s));
      return here.length ? [[place, <PageSections key={place} sections={here} {...rest} />]] : [];
    }),
  ) as Partial<Record<Place, React.ReactNode>>;
}
