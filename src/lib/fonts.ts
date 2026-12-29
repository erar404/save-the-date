import { Alfa_Slab_One, Anton, Bodoni_Moda, Fredoka, Great_Vibes, Italiana, Shrikhand, Unbounded, Young_Serif, Courier_Prime, EB_Garamond, Josefin_Sans, Literata, Nunito, Patrick_Hand } from "next/font/google";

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

const literata = Literata({ subsets: ["latin", "latin-ext"], variable: "--font-literata", preload: false });
const garamond = EB_Garamond({ subsets: ["latin", "latin-ext"], variable: "--font-garamond", preload: false });
const nunito = Nunito({ subsets: ["latin", "latin-ext"], variable: "--font-nunito", preload: false });
const josefin = Josefin_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-josefin", preload: false });
const courier = Courier_Prime({ weight: ["400", "700"], subsets: ["latin", "latin-ext"], variable: "--font-courier", preload: false });
const patrick = Patrick_Hand({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-patrick", preload: false });

export const eventFontVariables = [youngSerif, anton, fredoka, greatVibes, bodoni, italiana, shrikhand, alfa, unbounded, literata, garamond, nunito, josefin, courier, patrick]
  .map((f) => f.variable)
  .join(" ");
