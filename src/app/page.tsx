import Image from "next/image";
import { ArrowDown, ArrowRight, MapPin } from "lucide-react";
import { Booking, Header, Links, Reserve } from "../components/navigation";
import { Photographs } from "../components/photographs";
import { Choreography } from "../components/choreography";

function Sprig() {
  return <svg className="sprig" viewBox="0 0 80 60" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
    <path d="M40 57V18M40 23Q31 12 40 2Q49 12 40 23ZM40 54Q39 33 17 19M40 54Q41 33 63 19"/>
    <path id="leaf" d="M29 30Q11 30 7 12Q22 12 29 30ZM36 41Q20 32 29 16Q37 24 36 41ZM39 51Q21 52 13 37Q28 36 39 51Z"/>
    <use href="#leaf" transform="translate(80) scale(-1 1)" />
  </svg>;
}

function Photo({ file, alt }: { file:string; alt:string }) {
  return <figure data-reveal><Image src={`/images/${file}.webp`} alt={alt} fill sizes="(max-width: 700px) 90vw, 46vw" /></figure>;
}

export default function Home() {
  return <>
    <a className="skip" href="#story">Skip to our story</a>
    <Header />
    <main id="home">
      <section className="hero" aria-label="Maison in Chicago">
        <Photographs />
        <div className="intro">
          <Sprig />
          <h1>Maison</h1>
          <p className="label descriptor">Contemporary French Dining</p>
          <p className="tagline"><em>Where Tradition Meets Artistry.</em></p>
          <div className="actions">
            <Reserve />
            <a className="text-link" href="#menus">Explore Menus <ArrowRight size={18} /></a>
          </div>
        </div>
        <span className="location label"><MapPin size={16} />Chicago, Illinois</span>
        <a className="scroll label" href="#story">Scroll<ArrowDown size={20} /></a>
      </section>
      <section id="story" className="spread">
        <Photo file="table" alt="Linen, stemware and flowers at a table beside walnut shelves" />
        <div data-reveal>
          <p className="label">Our Story</p>
          <h2>A French table<br /><em>in Chicago.</em></h2>
          <p>Maison began with a Sunday ritual. A long lunch, a bottle passed from hand to hand, and one more place set at the table.</p>
          <p>In our Chicago kitchen, we bring that same generosity to the produce of the Great Lakes, drawing on the French techniques we grew up with.</p>
          <a className="text-link" href="#experience">The Experience <ArrowRight /></a>
        </div>
      </section>
      <section id="experience" className="spread">
        <div data-reveal>
          <p className="label">The Experience</p>
          <h2>In the rhythm<br />of <em>the seasons.</em></h2>
          <p>Dinner unfolds in five courses. The first bite might be a warm gougère, the last a spoonful of pear sorbet. In between, the harvest sets the pace.</p>
          <a className="text-link" href="#menus">Explore Menus <ArrowRight /></a>
        </div>
        <Photo file="fish" alt="Delicate fish course with vegetables and a tableside pour of sauce" />
      </section>
      <section id="menus">
        <p className="label">Menus</p>
        <h2>The <em>tasting menu</em></h2>
        <p>A sample evening at Maison</p>
        <ol>{[
          ["Gougère", "Comté, black pepper"],
          ["Lake trout", "Leek, Champagne beurre blanc"],
          ["Celeriac", "Hazelnut, brown butter"],
          ["Duck breast", "Sour cherry, sauce poivrade"],
          ["Poached pear", "Pear sorbet, almond tuile"],
        ].map(([course, detail]) => <li key={course}><span>{course}</span>{detail}</li>)}</ol>
        <details><summary>Wine pairings</summary>
          <p>Champagne Blanc de Blancs · Chablis · Meursault · Volnay · Sauternes</p>
        </details>
      </section>
      <section id="gallery" aria-label="Gallery">
        <Photo file="kitchen" alt="Chef adding herbs with tweezers at the pass" />
        <Photo file="sauce" alt="Steak and fondant potato finished with jus" />
        <Photo file="wine" alt="Pouring a glass of red wine" />
      </section>
      <section id="reservations">
        <div data-reveal>
          <p className="label">Reservations</p>
          <h2>Join us <em>for dinner.</em></h2>
          <Reserve />
          <small>Demo only · No bookings are taken</small>
        </div>
      </section>
    </main>
    <footer>
      <div className="foot-grid">
        <div><a className="wordmark" href="#home">Maison</a><p>Chicago, Illinois</p></div>
        <nav aria-label="Footer"><Links /></nav>
        <div><p className="label">Dinner service</p>Tuesday – Saturday<br />5:30 pm – 10:00 pm</div>
        <div><p className="label">Social</p><span>Instagram · Coming soon</span><br /><span>Facebook · Coming soon</span></div>
      </div>
      <div className="credits"><span>© {new Date().getFullYear()} Maison</span>Fictional restaurant · Portfolio project</div>
    </footer>
    <Booking />
    <Choreography />
  </>;
}
