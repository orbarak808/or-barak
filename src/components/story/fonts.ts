import { Assistant, David_Libre, Frank_Ruhl_Libre } from "next/font/google";

// Narration and titles
export const frankRuhl = Frank_Ruhl_Libre({
  variable: "--font-frank-ruhl",
  weight: ["300", "400"],
  subsets: ["hebrew", "latin"],
  display: "swap"
});

// The letter
export const davidLibre = David_Libre({
  variable: "--font-david-libre",
  weight: "400",
  subsets: ["hebrew", "latin"],
  display: "swap"
});

// Player UI
export const assistant = Assistant({
  variable: "--font-assistant",
  weight: ["400", "500", "600"],
  subsets: ["hebrew", "latin"],
  display: "swap"
});
