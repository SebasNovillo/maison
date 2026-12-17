"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Plus } from "lucide-react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gougere from "../../public/images/gougere.webp";
import trout from "../../public/images/trout.webp";
import celeriac from "../../public/images/celeriac.webp";
import duck from "../../public/images/duck.webp";
import pear from "../../public/images/pear.webp";

type Course = {
  id: string;
  number: string;
  name: string;
  ingredients: string;
  image: StaticImageData;
  alt: string;
};

// AI-generated plating studies for the sample menu.
const courses: readonly Course[] = [
  { id:"gougere", number:"01", name:"Gougère", ingredients:"Comté, black pepper",
    image:gougere, alt:"Three golden Comté puffs flecked with black pepper" },
  { id:"trout", number:"02", name:"Lake trout", ingredients:"Leek, Champagne beurre blanc",
    image:trout, alt:"Crisp-skinned trout resting on leeks in beurre blanc" },
  { id:"celeriac", number:"03", name:"Celeriac", ingredients:"Hazelnut, brown butter",
    image:celeriac, alt:"Caramelized celeriac with toasted hazelnuts and brown butter" },
  { id:"duck", number:"04", name:"Duck breast", ingredients:"Sour cherry, sauce poivrade",
    image:duck, alt:"Sliced duck breast with sour cherries and dark poivrade sauce" },
  { id:"pear", number:"05", name:"Poached pear", ingredients:"Pear sorbet, almond tuile",
    image:pear, alt:"A whole poached pear beside sorbet and a delicate almond tuile" },
];

export function TastingMenu() {
  const [{current, previous}, select] = useState<{current: Course; previous?: Course}>({current:courses[0]});
  const [expanded, setExpanded] = useState(false);
  const reduce = useReducedMotion();

  return <div className="tasting">
    <figure>
      <div className="dish-frame">
        <div className="dish-track">
          {courses.map(course => (
            <Image key={course.id} src={course.image} alt={course.alt} fill placeholder="blur"
              sizes="(max-width: 700px) 90vw, (max-width: 1600px) 44vw, 700px"
              aria-hidden={course !== current}
              className={course === current ? "dish-current" : course === previous ? "dish-previous" : ""} />
          ))}
        </div>
      </div>
      <figcaption>
        <div aria-live="polite" aria-atomic="true">
          <motion.div key={current.id} className="dish-caption"
            initial={reduce ? false : { opacity:.4, y:7 }}
            animate={{opacity:1, y:0}} transition={{duration:.45, ease:"easeOut"}}>
            <span className="label">{current.number} / {String(courses.length).padStart(2,"0")}</span>
            <div><h3>{current.name}</h3><p>{current.ingredients}</p></div>
          </motion.div>
        </div>
        <small>Illustrative plating</small>
      </figcaption>
    </figure>
    <div className="menu-choices">
      <fieldset>
        <legend className="sr-only">Tasting courses</legend>
        {courses.map(course => (
          <label key={course.id}>
            <input type="radio" name="course" value={course.id} checked={current === course}
              onChange={() => select(state => ({current:course, previous:state.current}))} />
            <span className="label">{course.number}</span>
            <span className="course-name">{course.name}</span>
            <ArrowLeft size={26} aria-hidden />
          </label>
        ))}
      </fieldset>
      <div className="pairings">
        <button type="button" aria-expanded={expanded} aria-controls="wines" onClick={() => setExpanded(!expanded)}>
          Wine pairings <Plus size={22} aria-hidden />
        </button>
        <div id="wines" aria-hidden={!expanded} onTransitionEnd={event => {
          if (event.propertyName === "grid-template-rows") ScrollTrigger.refresh();
        }}>
          <div><p>Champagne Blanc de Blancs · Chablis · Meursault · Volnay · Sauternes</p></div>
        </div>
      </div>
    </div>
  </div>;
}
