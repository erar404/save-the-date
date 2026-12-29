/** How a page section can be laid out and how its pictures can be shaped. Pure. */

import type { Occasion } from "./themes.ts";

/** `inverted` designs print on the text colour, so text colours are checked against that instead. */
export const DESIGNS = {
  plain: { name: "Plain", suits: [], inverted: false },
  card: { name: "Printed card", suits: [], inverted: true },
  outline: { name: "Outlined", suits: [], inverted: false },
  keepsake: { name: "Keepsake frame", suits: ["wedding", "anniversary"], inverted: false },
  arch: { name: "Archway", suits: ["wedding", "anniversary"], inverted: false },
  party: { name: "Confetti", suits: ["birthday"], inverted: false },
  bubble: { name: "Big bubble", suits: ["birthday"], inverted: true },
  postcard: { name: "Postcard", suits: ["outing"], inverted: true },
  trail: { name: "Trail marker", suits: ["outing"], inverted: false },
  agenda: { name: "Agenda", suits: ["corporate"], inverted: false },
  columns: { name: "Side heading", suits: ["corporate"], inverted: false },
} as const satisfies Record<string, { name: string; suits: readonly Occasion[]; inverted: boolean }>;
export type Design = keyof typeof DESIGNS;

export const SHAPES = {
  rounded: { name: "Rounded", suits: [], video: true },
  square: { name: "Square corners", suits: ["corporate"], video: true },
  polaroid: { name: "Instant photo", suits: ["birthday", "outing", "anniversary"], video: true },
  double: { name: "Double frame", suits: ["wedding", "anniversary"], video: true },
  arch: { name: "Arch", suits: ["wedding", "anniversary"], video: true },
  screen: { name: "Screen", suits: ["corporate", "birthday"], video: true },
  circle: { name: "Circle", suits: ["birthday"], video: false },
  oval: { name: "Oval", suits: ["wedding", "anniversary"], video: false },
  heart: { name: "Heart", suits: ["wedding", "anniversary"], video: false },
  hexagon: { name: "Hexagon", suits: ["corporate", "outing"], video: false },
  blob: { name: "Pebble", suits: ["birthday", "outing"], video: false },
} as const satisfies Record<string, { name: string; suits: readonly Occasion[]; video: boolean }>;
export type Shape = keyof typeof SHAPES;

/** Choices split into those that suit the event type and the rest. Plain colour themes have no type. */
export function bySuit<K extends string>(all: Record<K, { suits: readonly Occasion[] }>, occasion?: Occasion) {
  const keys = Object.keys(all) as K[];
  const suited = occasion ? keys.filter((k) => all[k].suits.includes(occasion)) : [];
  return { suited, others: keys.filter((k) => !suited.includes(k)) };
}

/** Where on the invitation a section can sit, top to bottom. */
export const PLACES = {
  top: "Above the headline",
  headline: "Under the name and date",
  message: "After your message",
  map: "After the map",
  attire: "After the attire",
  end: "After the photos",
  reply: "Below the reply card",
} as const;
export type Place = keyof typeof PLACES;
