"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import harvest from "../../public/images/harvest.webp";
import kitchen from "../../public/images/kitchen.webp";
import service from "../../public/images/service.webp";

type Stage = {
  number: string;
  title: string;
  description: string;
  photo: StaticImageData;
  alt: string;
};

// Photography under https://unsplash.com/license
const stages: readonly Stage[] = [
  {
    number: "01",
    title: "Harvest",
    description: "We start with the morning’s delivery. A handful of garden herbs, a tender leek, or the first pears of autumn can shape the evening’s five courses.",
    photo: harvest, // Annie Spratt — https://unsplash.com/photos/PtDXMYgy418
    alt: "Fresh herbs and small bowls of flowers on a wooden worktable",
  },
  {
    number: "02",
    title: "Craft",
    description: "We soften leeks slowly in butter and whisk a little Champagne into the sauce. Just before the plate leaves the kitchen, a few tender leaves go on by hand.",
    photo: kitchen, // @tigredemar — https://unsplash.com/photos/u3OOrE2jeHg
    alt: "A chef placing delicate herbs on a dish with tweezers",
  },
  {
    number: "03",
    title: "Service",
    description: "An evening at Maison unfolds at your pace. We bring the next course when you’re ready, leaving time for a story, a second pour, or a quiet moment together.",
    photo: service, // Adrien Olichon — https://unsplash.com/photos/ZgREXhl8ER0
    alt: "Warm wall lamps illuminating white linen tables in an intimate dining room",
  },
];

export function Experience() {
  const [{ current, previous }, select] = useState({ current: 0, previous: -1 });
  const tabs = useRef<HTMLButtonElement[]>([]);
  const reduce = useReducedMotion();

  function activate(index: number) {
    select(state => state.current === index ? state : { current: index, previous: state.current });
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = stages.length - 1;
    let next: number;
    switch (event.key) {
      case "ArrowRight": next = index === last ? 0 : index + 1; break;
      case "ArrowLeft": next = index === 0 ? last : index - 1; break;
      case "Home": next = 0; break;
      case "End": next = last; break;
      default: return;
    }
    event.preventDefault();
    tabs.current[next].focus({ preventScroll: true });
    activate(next);
  }

  return <section id="experience" aria-labelledby="experience-label">
    <div className="experience-heading">
      <p className="label" id="experience-label">The Experience</p>
      <h2>In the rhythm<br />of <em>the seasons.</em></h2>
    </div>
    <div className="stage-tabs" role="tablist" aria-label="Culinary stages">
      {stages.map(({ number, title }, index) => (
        <button key={number} id={`stage-${number}`} role="tab" type="button"
          aria-selected={current === index} aria-controls={`chapter-${number}`}
          tabIndex={current === index ? 0 : -1}
          ref={node => { if (node) tabs.current[index] = node; }}
          onClick={() => activate(index)} onKeyDown={event => navigate(event,index)}>
          <span>{number}</span>{title}
        </button>
      ))}
      <motion.span className="stage-line" aria-hidden="true" initial={false}
        animate={{ x: `${current * 100}%` }}
        transition={{ duration: reduce ? 0 : .48, ease: [.22,.65,.3,1] }} />
    </div>
    <div className="stage-photos">
      <div className="stage-track">
        {stages.map(({ number, photo, alt }, index) => (
          <div key={number} aria-hidden={current !== index}
            className={current === index ? "stage-active" : previous === index ? "stage-previous" : ""}>
            <Image src={photo} alt={alt} fill placeholder="blur" sizes="(max-width:700px) 92vw, 50vw" />
          </div>
        ))}
      </div>
    </div>
    <div className="stage-copy">
      {stages.map(({ number, description }, index) => (
        <p key={number} role="tabpanel" id={`chapter-${number}`} aria-labelledby={`stage-${number}`}
          aria-hidden={current !== index} tabIndex={current === index ? 0 : -1}>
          {description}
        </p>
      ))}
    </div>
    <Link className="text-link" href="/experience">Discover The Experience <ArrowRight aria-hidden /></Link>
  </section>;
}
