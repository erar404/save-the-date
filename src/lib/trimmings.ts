/**
 * The ornaments down the sides and along the foot of an invitation. Each theme has two small pieces,
 * drawn in a 60 by 60 box from the same shapes as its artwork at the top.
 */
import { dot, each, flower, heartPath, leaf, line, ring, shape, star } from "./themes.ts";

type Pair = (fg: string, accent: string, bg: string) => [string, string];
export type Ground = "waves" | "hills" | "scallop" | "line" | "road" | "none";

const box = (x: number, y: number, w: number, h: number, fill: string, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const balloon = (body: string, string: string) =>
  oval(30, 20, 14, 18, body) + shape("M26 42L30 36L34 42Z", body) + line("M30 42q-8 8 0 16", string, 1.5);
const candle = (wax: string, stripe: string) =>
  box(24, 28, 12, 30, wax, 'rx="2"') + line("M24 40l12-7M24 52l12-7", stripe, 3) +
  shape("M30 6C40 18 34 25 30 25S20 18 30 6Z", "#ffc54d");
const pine = (fill: string, trunk: string) => shape("M30 4L44 26H37L50 46H10L23 26H16Z", fill) + box(27, 46, 6, 12, trunk);

const PIECES: Record<string, { ground: Ground; draw: Pair }> = {
  "wedding-garden": { ground: "hills", draw: (fg, accent) => [
    line("M30 60C14 42 46 24 30 0", fg, 2.5) + leaf(27, 44, 205, 9, fg) + leaf(34, 26, -25, 9, fg) + leaf(29, 12, 200, 7, fg),
    line("M30 60V34", fg, 2.5) + leaf(30, 50, -35, 8, fg) + flower(30, 24, 11, accent, fg),
  ] },
  "wedding-midnight": { ground: "line", draw: (_, accent) => [
    each(3, (r) => line(`M${6 + r * 8} 46A${24 - r * 8} ${24 - r * 8} 0 0 1 ${54 - r * 8} 46`, accent, 2)) + line("M6 52H54", accent, 2),
    star(30, 30, 20, accent, 4, 0.18) + ring(30, 30, 4, accent, 2),
  ] },
  "wedding-terracotta": { ground: "line", draw: (fg, accent) => [
    shape("M14 58V30a16 16 0 0 1 32 0V58Z", accent) + line("M22 58V32a8 8 0 0 1 16 0V58", fg, 2),
    dot(30, 30, 11, accent) + each(8, (i) => {
      const a = (i / 8) * Math.PI * 2;
      return line(`M${30 + Math.cos(a) * 16} ${30 + Math.sin(a) * 16}L${30 + Math.cos(a) * 24} ${30 + Math.sin(a) * 24}`, fg, 2.5);
    }),
  ] },
  "wedding-blossom": { ground: "hills", draw: (fg, accent) => [
    line("M4 56C24 44 30 30 34 18", fg, 2.5) + flower(36, 18, 10, accent, fg) + flower(16, 46, 6, accent, fg),
    leaf(12, 16, 30, 7, accent) + leaf(40, 30, 105, 7, accent) + leaf(20, 48, -35, 6, accent),
  ] },
  "wedding-rings": { ground: "line", draw: (fg, accent) => [
    ring(23, 34, 16, fg, 4) + ring(37, 34, 16, accent, 4),
    star(30, 28, 18, accent, 4, 0.25) + dot(14, 48, 3, fg) + dot(48, 12, 3, fg),
  ] },
  "birthday-confetti": { ground: "scallop", draw: (fg, accent) => [
    box(10, 12, 16, 6, accent, 'transform="rotate(35 18 15)"') + dot(44, 26, 5, "#0f8a8f") + line("M14 46q8-10 16 0t16 0", fg, 3),
    dot(16, 18, 5, "#e58a00") + box(32, 34, 16, 6, fg, 'transform="rotate(-50 40 37)"') + line("M28 14q8-10 16 0", accent, 3),
  ] },
  "birthday-balloons": { ground: "none", draw: (fg, accent) => [balloon(accent, fg), balloon("#ff8fb1", fg)] },
  "birthday-candles": { ground: "scallop", draw: (fg, accent) => [candle(accent, fg), candle(fg, accent)] },
  "birthday-disco": { ground: "none", draw: (fg, accent) => [
    star(30, 30, 24, fg, 4, 0.2) + dot(50, 50, 3, "#4fd8ff"),
    each(3, (r) => each(3, (c) => box(12 + c * 13, 12 + r * 13, 11, 11, [fg, accent, "#4fd8ff"][(r * 2 + c) % 3]))),
  ] },
  "birthday-cake": { ground: "scallop", draw: (fg, accent) => [
    box(10, 14, 18, 7, accent, 'rx="3.5" transform="rotate(30 19 17)"') + box(32, 36, 18, 7, fg, 'rx="3.5" transform="rotate(-40 41 39)"') + dot(44, 14, 4, fg),
    line("M30 26Q34 10 44 6", fg, 2.5) + dot(28, 36, 13, accent) + dot(24, 32, 3, fg),
  ] },
  "anniversary-silver": { ground: "hills", draw: (fg, accent) => [
    line("M30 60V2", fg, 2) + oval(19, 14, 10, 8, accent) + oval(41, 28, 10, 8, fg) + oval(19, 42, 10, 8, accent),
    ring(30, 30, 16, fg, 3) + ring(30, 30, 9, accent, 3),
  ] },
  "anniversary-ruby": { ground: "line", draw: (fg, accent) => [
    shape("M30 6L48 30L30 54L12 30Z", accent) + line("M12 30H48M30 6L22 30L30 54L38 30Z", fg, 1.5),
    star(30, 30, 16, fg, 4, 0.2) + dot(12, 50, 4, accent) + dot(48, 10, 4, accent),
  ] },
  "anniversary-golden": { ground: "line", draw: (fg, accent) => [
    dot(30, 30, 8, accent) + each(12, (i) => {
      const a = (i / 12) * Math.PI * 2;
      const d = i % 2 ? 18 : 26;
      return line(`M${30 + Math.cos(a) * 12} ${30 + Math.sin(a) * 12}L${30 + Math.cos(a) * d} ${30 + Math.sin(a) * d}`, accent, 2);
    }),
    ring(30, 30, 14, accent, 2) + dot(30, 30, 5, fg),
  ] },
  "anniversary-vinyl": { ground: "line", draw: (fg, accent, bg) => [
    dot(30, 30, 24, fg) + ring(30, 30, 17, bg, 1) + dot(30, 30, 9, accent) + dot(30, 30, 2.5, bg),
    oval(20, 46, 9, 7, accent) + line("M28 46V12q14 4 16 16", accent, 4),
  ] },
  "anniversary-hearts": { ground: "scallop", draw: (fg, accent) => [
    shape(heartPath(30, 30, 20), accent),
    shape(heartPath(20, 20, 11), fg) + shape(heartPath(40, 40, 13), accent),
  ] },
  "outing-beach": { ground: "waves", draw: (fg, accent) => [
    shape("M30 54L6 26Q30 0 54 26Z", accent) + line("M30 52L14 22M30 52V14M30 52L46 22", fg, 2),
    star(30, 32, 22, fg, 5, 0.5) + dot(30, 32, 3, accent),
  ] },
  "outing-camp": { ground: "hills", draw: (fg, accent) => [
    pine(fg, accent),
    star(20, 18, 9, accent) + star(44, 38, 6, fg) + dot(16, 44, 2.5, fg) + dot(46, 12, 2.5, accent),
  ] },
  "outing-picnic": { ground: "scallop", draw: (fg, accent) => [
    each(3, (r) => each(3, (c) => ((r + c) % 2 ? "" : box(9 + c * 14, 9 + r * 14, 14, 14, accent)))) + line("M9 9H51V51H9Z", fg, 2),
    line("M20 40Q22 16 40 8M42 42Q40 22 40 8", fg, 2.5) + dot(20, 44, 10, accent) + dot(43, 46, 10, accent) + leaf(40, 8, 20, 7, fg),
  ] },
  "outing-trail": { ground: "hills", draw: (fg, accent) => [
    line("M20 58C52 44 8 22 38 2", fg, 3, 'stroke-dasharray="2 9"'),
    shape("M30 56C16 36 14 30 14 22a16 16 0 0 1 32 0c0 8-2 14-16 34Z", accent) + dot(30, 22, 6, fg),
  ] },
  "outing-road": { ground: "road", draw: (fg, accent) => [
    line("M30 6V22M30 36V54", fg, 6),
    line("M14 22L30 10L46 22M14 44L30 32L46 44", accent, 5),
  ] },
  "corporate-summit": { ground: "line", draw: (fg, accent) => [
    box(10, 36, 10, 22, fg) + box(25, 24, 10, 34, accent) + box(40, 8, 10, 50, fg),
    line("M4 50L22 18L32 34L40 24L56 50Z", accent, 3) + dot(46, 10, 4, fg),
  ] },
  "corporate-boardroom": { ground: "line", draw: (fg, accent) => [
    box(8, 8, 20, 20, accent) + box(32, 32, 20, 20, fg) + line("M33 9H51V27H33ZM9 33H27V51H9Z", fg, 1.5),
    box(20, 20, 20, 20, accent) + line("M8 8H52V52H8Z", fg, 1.5),
  ] },
  "corporate-gala": { ground: "line", draw: (fg, accent) => [
    line("M30 60Q18 34 30 2", accent, 2) + each(4, (i) => leaf(25, 48 - i * 13, 205, 8, accent) + leaf(26, 46 - i * 13, -40, 8, accent)),
    star(30, 30, 18, accent) + dot(10, 50, 2.5, fg) + dot(50, 12, 2.5, fg),
  ] },
  "corporate-launch": { ground: "none", draw: (fg, accent, bg) => [
    shape("M30 4C42 14 42 30 38 42H22C18 30 18 14 30 4Z", fg) + dot(30, 22, 5, bg) + shape("M22 32L12 48L23 44ZM38 32L48 48L37 44Z", accent) + line("M30 47V58", accent, 3, 'stroke-dasharray="1 6"'),
    ring(30, 30, 14, accent, 3) + star(30, 30, 7, fg, 4, 0.3),
  ] },
  "corporate-team": { ground: "line", draw: (fg, accent) => [dot(30, 30, 20, accent), ring(30, 30, 18, fg, 5) + dot(30, 30, 6, accent)] },
  plain: { ground: "none", draw: (_, accent) => [dot(30, 30, 8, accent), dot(16, 18, 5, accent) + dot(42, 42, 5, accent)] },
};

const tile = (body: string) => `<svg viewBox="0 0 60 60" aria-hidden="true" focusable="false">${body}</svg>`;

const GROUNDS: Record<Exclude<Ground, "none">, (fg: string, accent: string) => string> = {
  waves: (fg, accent) =>
    line(`M0 26${"q25-14 50 0t50 0".repeat(6)}`, accent, 4) + line(`M-20 36${"q25-14 50 0t50 0".repeat(7)}`, fg, 2),
  hills: (fg, accent) =>
    shape("M0 40V26Q75 2 160 24T320 22T470 26T600 16V40Z", accent) + shape("M0 40V34Q110 18 220 34T430 32T600 34V40Z", fg),
  scallop: (_, accent) => each(20, (i) => dot(15 + i * 30, 44, 18, accent)),
  line: (fg, accent) => line("M0 30H600", accent, 3) + line("M0 37H600", fg, 1),
  road: (fg, accent) => box(0, 18, 600, 22, accent) + line("M8 29H600", fg, 4, 'stroke-dasharray="22 18"'),
};

/** Markup for one theme's ornaments: two pieces to alternate, and the ground they stand on. */
export function trimmingsOf(motif: string, fg: string, accent: string, bg: string) {
  const { draw, ground } = PIECES[Object.hasOwn(PIECES, motif) ? motif : "plain"];
  return {
    pieces: draw(fg, accent, bg).map(tile),
    ground:
      ground === "none"
        ? ""
        : `<svg viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">${GROUNDS[ground](fg, accent)}</svg>`,
  };
}

export const TRIMMED_MOTIFS = Object.keys(PIECES);
