import { Booking, Header, Links, Reserve, Wordmark } from "../components/navigation";
import { BackToTop } from "../components/footer";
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
          <div className="foot-brand">
            <Wordmark />
            <p>Contemporary French Dining<br />Chicago, Illinois</p>
            <p><em>Where tradition meets artistry.</em></p>
          </div>
          <nav aria-label="Explore">
            <p className="label">Explore</p>
            <Links mobile />
          </nav>
          <div className="foot-service">
            <p className="label">Dinner service</p>
            <p>Tuesday – Saturday<br />5:30 PM – 10:00 PM</p>
            <p>Chicago, Illinois</p>
          </div>
          <div className="foot-social">
            <p className="label">Reservations &amp; social</p>
            <Reserve />
            <noscript><p>Enable JavaScript to preview a reservation.</p></noscript>
            <p>Instagram <span>— Coming soon</span></p>
            <p>Facebook <span>— Coming soon</span></p>
          </div>
        </div>
        <svg className="foot-signature" viewBox="0 0 1200 190" aria-hidden="true">
          <text x="3" y="171" textLength="1194" lengthAdjust="spacing">MAISON</text>
        </svg>
        <div className="credits">
          <span>© {new Date().getFullYear()} Maison</span>
          <span>Fictional restaurant · Portfolio project.</span>
          <BackToTop />
        </div>
      </footer>
      <Booking />
      <SmoothScroll />
    </body>
  </html>;
}
