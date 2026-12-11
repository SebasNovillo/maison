import { Cormorant_Garamond, Manrope } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--display",
});
const body = Manrope({ subsets: ["latin"], variable: "--body" });

export const metadata = {
  title: "Maison — Contemporary French Dining in Chicago",
  description: "Explore the dining room, seasonal tasting menu and wine pairings at Maison, a fictional contemporary French restaurant in Chicago.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={display.variable + " " + body.variable}>
    <body>{children}</body>
  </html>;
}
