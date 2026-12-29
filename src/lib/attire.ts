/** What to wear: an optional dress code and colour coding. Pure, so it can be tested. */

export const MAX_ATTIRE = 6;
export type AttireColour = { colour: string; label: string };

/** Named so the colour coding never depends on seeing the colour. */
const NAMES: [string, string][] = [
  ["black", "#111111"], ["white", "#ffffff"], ["ivory", "#f6f0dc"], ["beige", "#d9c6a5"], ["grey", "#8a8a8f"],
  ["silver", "#c4c8ce"], ["brown", "#6b4423"], ["maroon", "#7a1530"], ["red", "#c8202f"], ["coral", "#f07a64"],
  ["blush pink", "#f4c2c2"], ["pink", "#ee6fa6"], ["orange", "#ee7a1b"], ["peach", "#f9c3a0"], ["gold", "#c9a23f"],
  ["yellow", "#f5d327"], ["olive", "#6f7230"], ["sage green", "#9caf88"], ["green", "#2e8b47"], ["emerald", "#0b6e4f"],
  ["teal", "#11777c"], ["sky blue", "#9fd0ee"], ["blue", "#2f5fd0"], ["navy", "#17264d"], ["lavender", "#c3b1e1"],
  ["purple", "#6a2c91"],
];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** The nearest everyday name for a colour. */
export function colourName(hex: string) {
  const [r, g, b] = rgb(hex);
  // Weighted towards how the eye tells colours apart.
  const far = ([, other]: [string, string]) => {
    const [x, y, z] = rgb(other);
    return 2 * (r - x) ** 2 + 4 * (g - y) ** 2 + 3 * (b - z) ** 2;
  };
  return NAMES.reduce((best, next) => (far(next) < far(best) ? next : best))[0];
}

/** Reads the stored or submitted list, dropping anything malformed. */
export function parseAttire(raw: unknown): AttireColour[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .flatMap((item) => {
      const { colour, label } = (item ?? {}) as { colour?: unknown; label?: unknown };
      return typeof colour === "string" && /^#[0-9a-f]{6}$/.test(colour)
        ? [{ colour, label: typeof label === "string" ? label.slice(0, 40) : "" }]
        : [];
    })
    .slice(0, MAX_ATTIRE);
}
