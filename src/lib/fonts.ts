import { Alfa_Slab_One, Anton, Bodoni_Moda, Fredoka, Great_Vibes, Italiana, Shrikhand, Unbounded, Young_Serif } from "next/font/google";

// Organizer-chosen lettering. Not preloaded: a page only downloads the one it uses.
const youngSerif = Young_Serif({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-young-serif", preload: false });
const anton = Anton({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-anton", preload: false });
const fredoka = Fredoka({ subsets: ["latin", "latin-ext"], variable: "--font-fredoka", preload: false });
const greatVibes = Great_Vibes({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-great-vibes", preload: false });
const bodoni = Bodoni_Moda({ subsets: ["latin", "latin-ext"], variable: "--font-bodoni", preload: false });
const italiana = Italiana({ weight: "400", subsets: ["latin"], variable: "--font-italiana", preload: false });
const shrikhand = Shrikhand({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-shrikhand", preload: false });
const alfa = Alfa_Slab_One({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-alfa", preload: false });
const unbounded = Unbounded({ subsets: ["latin", "latin-ext"], variable: "--font-unbounded", preload: false });

export const eventFontVariables = [youngSerif, anton, fredoka, greatVibes, bodoni, italiana, shrikhand, alfa, unbounded]
  .map((f) => f.variable)
  .join(" ");
