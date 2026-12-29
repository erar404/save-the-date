/** Organizer-chosen colours. Pure, so the page, the email and the tests share it. */

export type Palette = { bg: string; fg: string; accent: string };

/** Ready-made sets. Text on background already meets 4.5:1. */
export const PALETTES: Record<string, Palette> = {
  "Sampaguita": { bg: "#f4f6ec", fg: "#1f3d2b", accent: "#b8862f" },
  "Ube": { bg: "#3f1f5c", fg: "#f6eefc", accent: "#e0b0ff" },
  "Mango": { bg: "#ffcf3f", fg: "#33200a", accent: "#c2420f" },
  "Calamansi": { bg: "#d8ec6a", fg: "#1c3311", accent: "#0f7a5c" },
  "Lagoon": { bg: "#0a5560", fg: "#eefcfb", accent: "#7ee0c9" },
  "Gumamela": { bg: "#b31745", fg: "#fff2f4", accent: "#ffc2a1" },
  "Dusk": { bg: "#232946", fg: "#f4f1de", accent: "#ee8a6b" },
  "Sorbetes": { bg: "#ffd9e4", fg: "#4a1733", accent: "#2b8a9e" },
  "Kapeng barako": { bg: "#2b1d16", fg: "#f5e6d3", accent: "#d99a5b" },
  "Sky paper": { bg: "#dbeafb", fg: "#152a52", accent: "#e0562b" },
};

const HEX = /^#[0-9a-f]{6}$/;

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The text colour, darkened or lightened just far enough to read on the background (WCAG AA). */
export function readable(bg: string, fg: string) {
  if (contrast(bg, fg) >= 4.5) return fg;
  // Black or white, whichever stands out more, always reaches 4.5:1 on any colour.
  const end = contrast(bg, "#000000") > contrast(bg, "#ffffff") ? 0 : 255;
  for (let step = 1; step <= 20; step++) {
    const mixed = `#${channels(fg).map((v) => Math.round(v + ((end - v) * step) / 20).toString(16).padStart(2, "0")).join("")}`;
    if (contrast(bg, mixed) >= 4.5) return mixed;
  }
  return end ? "#ffffff" : "#000000";
}

export const formatPalette = ({ bg, fg, accent }: Palette) => `${bg},${fg},${accent}`;

/** Reads "bg,text,accent". The text colour comes back readable, whatever was stored. */
export function parsePalette(value: string | null | undefined): Palette | null {
  const [bg, fg, accent, ...rest] = (value ?? "").split(",");
  if (rest.length || ![bg, fg, accent].every((c) => HEX.test(c ?? ""))) return null;
  return { bg, fg: readable(bg, fg), accent };
}
