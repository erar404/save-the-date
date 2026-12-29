import { Anton, Fredoka, Young_Serif } from "next/font/google";

// Organizer-chosen lettering. Not preloaded: a page only downloads the one it uses.
const youngSerif = Young_Serif({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-young-serif", preload: false });
const anton = Anton({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-anton", preload: false });
const fredoka = Fredoka({ subsets: ["latin", "latin-ext"], variable: "--font-fredoka", preload: false });

export const eventFontVariables = [youngSerif, anton, fredoka].map((f) => f.variable).join(" ");
