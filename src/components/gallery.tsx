"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, MoveHorizontal, Maximize2, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import light from "../../public/images/light.webp";
import plate from "../../public/images/plate.webp";
import spoon from "../../public/images/spoon.webp";
import wine from "../../public/images/wine.webp";
import salon from "../../public/images/salon.webp";
import room from "../../public/images/room.webp";

type Photograph = {
  id: string;
  number: string;
  caption: string;
  image: StaticImageData;
  alt: string;
  orientation: "portrait" | "landscape";
  position?: string;
};

// Local derivatives under https://unsplash.com/license
const photos: readonly Photograph[] = [
  { id:"light", number:"01", caption:"Afternoon light", orientation:"portrait",
    image:light, // @philipphubert https://unsplash.com/photos/kBqOzBUjajs
    alt:"Sunlight falling across glasses and folded linen in a busy dining room" },
  { id:"pass", number:"02", caption:"At the pass", orientation:"landscape",
    image:plate, // @louishansel https://unsplash.com/photos/in24HLtOqyI
    alt:"A carefully arranged course in a black bowl beside a red plate", position:"50% 65%" },
  { id:"finish", number:"03", caption:"The finishing touch", orientation:"portrait",
    image:spoon, // @duanemendes https://unsplash.com/photos/-g5jWce3HUQ
    alt:"A chef lowering a spoon over a golden bite on a ceramic plate" },
  { id:"cellar", number:"04", caption:"From the cellar", orientation:"portrait",
    image:wine, // @jessiemaxwellphotography https://unsplash.com/photos/jLIMiw4w_WY
    alt:"Red wine being poured into a stemmed glass at the table" },
  { id:"evening", number:"05", caption:"Set for the evening", orientation:"portrait",
    image:salon, // @alessiodandi https://unsplash.com/photos/LusjIyLfZ70
    alt:"Wooden chairs and a table set with glassware against a textured wall" },
  { id:"dusk", number:"06", caption:"After dusk", orientation:"landscape",
    image:room, // @igorrand https://unsplash.com/photos/wfM1Fi-kMaY
    alt:"A long dining room with warm overhead lighting and framed pictures" },
];

const last = photos.length - 1;
function Controls({index, move}: {index:number; move:(step:number) => void}) {
  return <div className="gallery-controls">
    <button aria-label="Previous gallery image" disabled={index === 0} onClick={() => move(-1)}><ArrowLeft /></button>
    <span aria-live="polite" aria-atomic="true">
      {photos[index].number} <i>/</i> {photos[last].number}
      <span className="sr-only"> {photos[index].caption}</span>
    </span>
    <button aria-label="Next gallery image" disabled={index === last} onClick={() => move(1)}><ArrowRight /></button>
  </div>;
}

export function Gallery() {
  const reduce = useReducedMotion();
  const [viewport, api] = useEmblaCarousel({
    align:"center", containScroll:"trimSnaps", loop:false, duration:25,
    breakpoints:{"(prefers-reduced-motion: reduce)":{duration:0}},
  });
  const [index, setIndex] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  const photo = viewer === null ? null : photos[viewer];

  useEffect(() => {
    if (!api) return;
    const sync = () => setIndex(api.selectedScrollSnap());
    api.on("select", sync).on("reInit", sync);
    // Keep the next image in view without showing fragments of its caption.
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.toggleAttribute("data-cropped", entry.intersectionRatio < .98);
      }
    }, {root:api.rootNode(), threshold:.98});
    api.slideNodes().forEach(slide => visibility.observe(slide));
    return () => {
      visibility.disconnect();
      api.off("select", sync).off("reInit", sync);
    };
  }, [api]);

  function move(step:number) {
    if (dialog.current?.open) {
      setViewer(i => i === null ? null : Math.max(0, Math.min(last, i + step)));
    } else {
      api?.scrollTo(api.selectedScrollSnap() + step, !!reduce);
    }
  }

  return <section id="gallery" aria-label="Gallery" aria-roledescription="carousel"
    onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      move(step);
      if (api && (event.target as Element).closest(".gallery-track")) {
        api.slideNodes()[api.selectedScrollSnap()].querySelector("button")?.focus({preventScroll:true});
      }
    }}>
    <div className="gallery-heading" data-reveal>
      <div>
        <p className="label">Gallery</p>
        <h2>Hours <em>at Maison.</em></h2>
      </div>
      <Controls index={index} move={move} />
    </div>
    <div className="gallery-window" ref={viewport} data-reveal>
      <div className="gallery-track">
        {photos.map((item,i) => <div key={item.id} className={item.orientation}
          role="group" aria-roledescription="slide" aria-label={item.number+" of "+photos.length}>
          <button aria-label={`Enlarge ${item.number} ${item.caption}`} aria-haspopup="dialog" aria-current={index === i ? "true" : undefined}
            onClick={event => {
              event.currentTarget.focus({preventScroll:true});
              api?.scrollTo(i, true);
              setViewer(i);
              dialog.current?.showModal();
            }}>
            <span className="gallery-frame">
              <Image src={item.image} alt={item.alt} fill placeholder="blur" draggable={false}
                sizes={item.orientation === "portrait" ? "(max-width:700px) 75vw, 35vw" : "(max-width:700px) 82vw, 52vw"}
                style={{objectPosition:item.position}} />
              <Maximize2 size={18} aria-hidden />
            </span>
            <span className="gallery-caption"><span className="label">{item.number}</span> {item.caption}</span>
          </button>
        </div>)}
      </div>
    </div>
    <div className="gallery-foot" data-reveal>
      <span className="gallery-hint"><MoveHorizontal size={20} /> <span>Drag to explore</span><span>Swipe to explore</span></span>
      <div className="gallery-progress" aria-hidden>
        <motion.div initial={false} animate={{scaleX:(index+1)/photos.length}} transition={{duration:reduce ? 0 : .45}} />
      </div>
      <Link className="text-link" href="/gallery">Discover the gallery <ArrowRight /></Link>
    </div>
    <dialog ref={dialog} className="gallery-viewer" aria-label="Photograph viewer" data-lenis-prevent
      onClose={() => setViewer(null)}>
      <button className="gallery-close" aria-label="Close photograph" onClick={() => dialog.current?.close()}><X /></button>
      {photo && viewer !== null && <>
        <div className="viewer-frame" onPointerDown={event => {
          start.current = event.clientX;
          event.currentTarget.setPointerCapture(event.pointerId);
        }} onPointerUp={event => {
          if (start.current === null) return;
          const delta = event.clientX - start.current;
          if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1);
          start.current = null;
        }} onPointerCancel={() => { start.current = null; }}>
          <Image key={photo.id} src={photo.image} alt={photo.alt} fill sizes="100vw" placeholder="blur" draggable={false} />
        </div>
        <div className="viewer-bar">
          <p>{photo.caption}</p>
          <Controls index={viewer} move={move} />
        </div>
      </>}
    </dialog>
  </section>;
}
