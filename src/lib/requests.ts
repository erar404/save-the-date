import { OCCASIONS } from "./themes";

export const REQUEST_TYPES = { ...OCCASIONS, other: "Something else" } as const;
export type RequestType = keyof typeof REQUEST_TYPES;

/** A starting name for an approved event. The organizer can change it. */
export function suggestedName(name: string, type: RequestType) {
  const kind = type === "other" ? "event" : REQUEST_TYPES[type].toLowerCase();
  return `${name.slice(0, 80 - kind.length - 3)}'s ${kind}`;
}
