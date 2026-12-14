"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";

const views = [
  // @grissphoto, https://unsplash.com/photos/ZLsmvlmXcLg (https://unsplash.com/license)
  ["candle", "A candlelit dining table set with crystal glasses"],
  ["sauce", "A chef spooning sauce over a plated steak"],
  ["wine", "Red wine poured tableside"],
];
const interval = 7000;

export function Photographs({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLElement>(null);
  const touch = useRef<{x:number; y:number} | null>(null);
  const [slide, setSlide] = useState({ index:0, previous:-1 });
  const [paused, setPaused] = useState(false);
  const [available, setAvailable] = useState(false);
  const [touching, setTouching] = useState(false);
  const playing = available && !paused && !touching;

  function move(step:number) {
    setSlide(({index}) => ({
      previous:index,
      index:(index + step + views.length) % views.length,
    }));
  }

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    function update() {
      setAvailable(visible && !motion.matches && !document.hidden && !document.querySelector("dialog[open]"));
    }
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .35;
      update();
    }, {threshold:.35});
    viewport.observe(hero.current!);
    const dialogs = new MutationObserver(update);
    document.querySelectorAll("dialog").forEach(dialog =>
      dialogs.observe(dialog, {attributeFilter:["open"]}));
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      viewport.disconnect();
      dialogs.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => move(1), interval);
    return () => window.clearTimeout(timer);
  }, [playing, slide]);

  return <section ref={hero} className="hero" aria-label="Maison in Chicago" aria-roledescription="carousel"
    onFocus={event => {
      if (event.target.matches(":focus-visible:not(.playback)")) setPaused(true);
    }}
    onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        setPaused(true);
        move(event.key === "ArrowRight" ? 1 : -1);
      }
    }}
    onTouchStart={event => {
      const start = event.touches[0];
      touch.current = event.touches.length === 1 ? {x:start.clientX, y:start.clientY} : null;
      setTouching(true);
    }}
    onTouchCancel={() => { touch.current = null; setTouching(false); }}
    onTouchEnd={event => {
      const start = touch.current;
      touch.current = null;
      setTouching(false);
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.x;
      const dy = end.clientY - start.y;
      if (Math.abs(dx) > Math.max(46, Math.abs(dy)*1.5)) move(dx < 0 ? 1 : -1);
    }}>
    <div className="scene" data-playing={playing}>
      {views.map(([file, alt], i) => <div key={file}
        className={i === slide.index ? "current" : i === slide.previous ? "outgoing" : ""}
        aria-hidden={i !== slide.index}>
        <Image src={`/images/${file}.webp`} alt={alt} fill sizes="100vw"
          preload={i === 0} loading={i === 0 ? undefined : "eager"} />
      </div>)}
    </div>
    {children}
    <div className="controls">
      <span aria-live={playing ? "off" : "polite"} className="sr-only">
        {slide.index+1} of {views.length}. {views[slide.index][1]}
      </span>
      <span className="count" aria-hidden>
        <span key={slide.index}>0{slide.index+1}</span>
        <i>{playing && <b key={slide.index} style={{animationDuration:interval+"ms"}} />}</i>03
      </span>
      <button className="playback" aria-label={paused ? "Resume slideshow" : "Pause slideshow"}
        onClick={() => setPaused(value => !value)}>
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
      <button aria-label="Previous photograph" onClick={() => move(-1)}><ArrowLeft /></button>
      <button aria-label="Next photograph" onClick={() => move(1)}><ArrowRight /></button>
    </div>
  </section>;
}
