"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function SmoothScroll() {
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({ anchors: true, stopInertiaOnNavigate: true, lerp: 0.13 });
      const tick = (seconds: number) => lenis.raf(seconds * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      // A browser focus jump can precede the next native scroll event.
      function syncAnchor(event: MouseEvent) {
        if (event.target instanceof Element && event.target.closest("a[href^=\"#\"]") &&
            Math.abs(lenis.actualScroll - lenis.animatedScroll) > 1) lenis.resize();
      }
      document.addEventListener("click", syncAnchor, true);
      const lock = new MutationObserver(() => {
        if (document.querySelector("dialog[open]")) lenis.stop();
        else lenis.start();
      });
      document.querySelectorAll("dialog").forEach(d => lock.observe(d, { attributes:true, attributeFilter:["open"] }));

      return () => {
        document.removeEventListener("click", syncAnchor, true);
        lock.disconnect();
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });
    return () => media.revert();
  }, []);
  return null;
}

export function Choreography() {
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const entrance = gsap.timeline({ defaults:{
        duration:.85, ease:"power3.out", clearProps:"opacity,transform"
      }});
      entrance
        .from(".scene", {opacity:.45, clearProps:"opacity"})
        .from(".intro .sprig", {opacity:0, scale:.84}, .12)
        .from(".intro h1", {opacity:0, y:22}, .26)
        .from(".intro .descriptor, .intro .tagline", {opacity:0, y:12, stagger:.1}, .43)
        .from(".intro .actions", {opacity:0, y:10}, .68)
        .from(".hero .controls, .hero .location, .hero .scroll", {opacity:0, clearProps:"opacity"}, .82);
      gsap.to(".scene", { yPercent:13, ease:"none", scrollTrigger:{ trigger:".hero", start:"top top", end:"bottom top", scrub:true } });
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach(el => {
        const image = el.tagName === "FIGURE";
        gsap.from(el, {
          ...(image ? { clipPath:"inset(0 0 12% 0)" } : { y:32, opacity:0.35 }),
          duration:1, ease:"power3.out", clearProps:"all",
          scrollTrigger:{trigger:el, start:"top 94%", once:true},
        });
      });
    });
    return () => media.revert();
  }, []);
  return null;
}
