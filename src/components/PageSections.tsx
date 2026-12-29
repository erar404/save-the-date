import { LoadingFrame } from "./LoadingMedia";
import { hasContent, type Section } from "@/lib/sections";
import { Slider } from "./Slider";

export function PageSections({
  sections,
  photos,
  headings = "h2",
}: {
  sections: Section[];
  /** Signed address of each slider photo, by its stored path. */
  photos: { path: string; url: string }[];
  /** The preview uses plain text, so the admin page keeps one outline. */
  headings?: "h2" | "p";
}) {
  const shown = sections.filter(hasContent);
  if (shown.length === 0) return null;
  const Heading = headings;
  const urls = new Map(photos.map((p) => [p.path, p.url]));

  return (
    <div data-reveal className="grid w-full max-w-xl gap-10">
      {shown.map((section) => (
        <section key={section.id} className="grid min-w-0 gap-3">
          {section.title && <Heading className="font-display text-2xl font-bold break-words">{section.title}</Heading>}
          {section.type === "text" && <p className="break-words whitespace-pre-line">{section.body}</p>}
          {section.type === "slider" && (
            <Slider
              label={section.title || "Photos"}
              slides={section.photos.flatMap((p) => (urls.has(p.path) ? [{ url: urls.get(p.path)!, caption: p.caption }] : []))}
            />
          )}
          {section.type === "media" && (
            // YouTube requires its player to stay visible and at least 200px, so music is a compact player.
            <LoadingFrame
              title={section.title || (section.mode === "music" ? "Music player" : "Video player")}
              src={`https://www.youtube-nocookie.com/embed/${section.videoId}?rel=0&playsinline=1`}
              // YouTube needs the site's address to play. Only the origin is sent, never the guest's code.
              referrerPolicy="strict-origin-when-cross-origin"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              loading="lazy"
              className={`w-full rounded-md border-0 bg-plum-ink ${section.mode === "music" ? "h-[200px] max-w-sm justify-self-center" : "aspect-video min-h-[200px]"}`}
            />
          )}
        </section>
      ))}
    </div>
  );
}
