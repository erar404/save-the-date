import { trimmingsOf } from "@/lib/trimmings";
import { lookOf } from "@/lib/themes";

type Chosen = Parameters<typeof lookOf>[0];

/** Enough to run down a long page; whatever doesn't fit is clipped. */
const DOWN = 40;
const ACROSS = 30;

/**
 * Ornaments down both sides and along the foot. Purely decorative. The parent needs
 * `trimmed`, which keeps its content clear of the sides, and the foot goes last in it.
 */
export function Trimmings({ event }: { event: Chosen }) {
  const { motif, fg, accent, bg } = lookOf(event);
  const { pieces, ground } = trimmingsOf(motif, fg, accent, bg);
  const tiles = (count: number, shift = 0) =>
    Array.from({ length: count }, (_, i) => (
      // Fixed drawings from the theme list, never anything an organizer typed.
      <span key={i} style={{ "--i": i } as React.CSSProperties} dangerouslySetInnerHTML={{ __html: pieces[(i + shift) % pieces.length] }} />
    ));

  return (
    <>
      <div aria-hidden data-trim="left" className="rail">{tiles(DOWN)}</div>
      <div aria-hidden data-trim="right" className="rail">{tiles(DOWN, 1)}</div>
      <div aria-hidden data-trim="foot" className="foot">
        {ground && <div className="ground" dangerouslySetInnerHTML={{ __html: ground }} />}
        <div className="row">{tiles(ACROSS)}</div>
      </div>
    </>
  );
}
