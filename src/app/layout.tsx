import { Booking, Header, Links, Wordmark } from "../components/navigation";
import { SmoothScroll } from "../components/choreography";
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
    <body>
      <Header />
      {children}
      <footer>
        <div className="foot-grid">
          <div><Wordmark /><p>Chicago, Illinois</p></div>
          <nav aria-label="Footer"><Links /></nav>
          <div><p className="label">Dinner service</p>Tuesday – Saturday<br />5:30 pm – 10:00 pm</div>
          <div><p className="label">Social</p><span>Instagram · Coming soon</span><br /><span>Facebook · Coming soon</span></div>
        </div>
        <div className="credits"><span>© {new Date().getFullYear()} Maison</span>Fictional restaurant · Portfolio project</div>
      </footer>
      <Booking />
      <SmoothScroll />
    </body>
  </html>;
}
