import { colourName, parseAttire } from "@/lib/attire";

/** Every swatch is written out too, so nothing is told by colour alone. */
export function Attire({ dressCode, attire }: { dressCode?: string | null; attire?: unknown }) {
  const colours = parseAttire(attire);
  if (!dressCode && colours.length === 0) return null;
  return (
    <div className="attire grid w-full max-w-xl gap-3">
      <p className="font-display text-2xl font-bold">What to wear</p>
      {dressCode && <p className="break-words whitespace-pre-line">{dressCode}</p>}
      {colours.length > 0 && (
        <ul className="swatches flex flex-wrap gap-4">
          {colours.map(({ colour, label }, i) => (
            <li key={i} className="grid w-24 justify-items-center gap-1 text-center" style={{ "--i": i } as React.CSSProperties}>
              <span aria-hidden className="size-14 rounded-pill border-2 border-current" style={{ background: colour }} />
              {label && <span className="font-bold break-words">{label}</span>}
              <span className="break-words capitalize">{colourName(colour)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
