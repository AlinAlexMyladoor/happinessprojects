import { Cormorant_Garamond, Manrope, Newsreader, Source_Sans_3 } from "next/font/google";

const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--fleet-serif" });
const body = Source_Sans_3({ subsets: ["latin"], variable: "--fleet-body" });
const quote = Cormorant_Garamond({ subsets: ["latin"], weight: "500", variable: "--fleet-quote" });
const ui = Manrope({ subsets: ["latin"], variable: "--fleet-ui" });

export const fleetFontVars = [serif, body, quote, ui].map((f) => f.variable).join(" ");
