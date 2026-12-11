"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const views = [
  ["room", "Dining room with amber lighting and white linen tables"],
  ["sauce", "A chef spooning sauce over a plated steak"],
  ["wine", "Red wine poured tableside"],
];

export function Photographs() {
  const [index, select] = useState(0);
  const reduced = useReducedMotion();
  return <>
    <div className="scene">
      {views.map(([file, alt], i) => <motion.div key={file} className="absolute inset-0"
        initial={false} animate={{opacity: index === i ? 1 : 0}}
        transition={{duration: reduced ? 0 : 0.7}} aria-hidden={index !== i}>
        <Image src={`/images/${file}.webp`} alt={alt} fill sizes="100vw" preload={i === 0}
          fetchPriority={i === 0 ? "high" : "low"} />
      </motion.div>)}
    </div>
    <div className="controls">
      <span aria-live="polite" className="sr-only">{views[index][1]}</span>
      <span className="count" aria-hidden>0{index + 1}<i />03</span>
      <button aria-label="Previous photograph" onClick={() => select((index + views.length - 1) % views.length)}><ArrowLeft /></button>
      <button aria-label="Next photograph" onClick={() => select((index + 1) % views.length)}><ArrowRight /></button>
    </div>
  </>;
}
