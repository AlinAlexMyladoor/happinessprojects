import localFont from "next/font/local";

export const fleetScript = localFont({
  src: "../../../public/journey/fonts/birthstone-latin-400-normal.woff2",
  weight: "400",
  variable: "--fleet-script",
  display: "swap",
});

export const fleetHeading = localFont({
  src: "../../../public/journey/fonts/the-nautigal-latin-400-normal.woff2",
  weight: "400",
  variable: "--fleet-heading",
  display: "swap",
});
