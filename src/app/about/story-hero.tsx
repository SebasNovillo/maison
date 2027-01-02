"use client";

import Image from "next/image";
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown } from "lucide-react";
// @duanemendes — https://unsplash.com/photos/-g5jWce3HUQ
import spoon from "../../../public/images/spoon.webp";
import styles from "./story-hero.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function StoryHero() {
  const hero = useRef<HTMLElement>(null);

  useGSAP(() => {
    const section = hero.current!;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const intro = section.querySelector(`.${styles.intro}`)!;
      // Leave a late-hydrating or already visible introduction in place.
      if (getComputedStyle(intro).opacity !== "0") return;
      const select = gsap.utils.selector(section);
      gsap.set(intro, { animation: "none" });
      gsap.timeline({ defaults: { duration: .7, ease: "power3.out", clearProps: "opacity,transform" } })
        .from(select("img"), { scale: 1.045, duration: 2.1, ease: "power2.out" }, 0)
        .from(select(`.${styles.eyebrow}`), { opacity: 0, y: 8 }, .12)
        .from(select("h1 span > span"), { yPercent: 102, stagger: .13, duration: .88 }, .24)
        .from(select(`.${styles.copy}`), { opacity: 0, y: 10 }, .63)
        .from(select("a"), { opacity: 0 }, .86);
    });
    media.add("(min-width: 960px) and (prefers-reduced-motion: no-preference)", () => {
      gsap.to(section.querySelector(`.${styles.photo}`), {
        yPercent: 7, ease: "none",
        scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: true },
      });
    });
    return () => media.revert();
  }, { scope: hero });

  return <section ref={hero} className={styles.hero} aria-labelledby="story-hero-title">
    <div className={styles.photo}>
      <Image src={spoon} alt="" fill preload placeholder="blur" sizes="(max-width: 959px) 100vw, 80vw" />
    </div>
    <div className={styles.intro}>
      <div>
        <p className={`label ${styles.eyebrow}`}>The Story of Maison</p>
        <h1 id="story-hero-title">
          <span><span>A Story Told</span></span>{" "}
          <span><span><em>Through Taste.</em></span></span>
        </h1>
        <p className={styles.copy}>Every detail carries a purpose. Every plate tells a story.</p>
      </div>
      <a className={`label ${styles.discover}`} href="#the-beginning">
        <ArrowDown size={20} aria-hidden /> Discover Our Story
      </a>
    </div>
  </section>;
}
