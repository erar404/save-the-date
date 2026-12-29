import type { Occasion } from "./themes";

/** Suggestions only: organizers can type any role. */
const ROLES: Record<Occasion, string[]> = {
  wedding: [
    "Bridesmaid", "Groomsman", "Maid of honor", "Best man", "Principal sponsor", "Secondary sponsor",
    "Ring bearer", "Flower girl", "Coin bearer", "Bible bearer", "Musician", "Reader",
  ],
  birthday: ["Host", "Emcee", "Cake bearer", "Performer", "Photographer", "Games lead"],
  anniversary: ["Toast giver", "Emcee", "Reader", "Musician", "Photographer"],
  outing: ["Driver", "Food lead", "Games lead", "First aider", "Photographer"],
  corporate: ["Speaker", "Emcee", "Facilitator", "Registration", "Awardee", "Performer"],
};

/** The roles that suit the event's theme, or all of them for a plain colour. */
export const rolesFor = (occasion?: Occasion) => (occasion ? ROLES[occasion] : [...new Set(Object.values(ROLES).flat())]);
