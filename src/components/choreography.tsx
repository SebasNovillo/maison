"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(useGSAP, ScrollTrigger);

let activeLenis: Lenis | undefined;

export function scrollToTop() {
  // Lenis only cancels inertia automatically when the pathname changes.
  activeLenis?.reset();
  window.scrollTo({ top:0, behavior:"instant" });
}

export function SmoothScroll() {
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({ anchors: true, stopInertiaOnNavigate: true, lerp: 0.13 });
      activeLenis = lenis;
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
        activeLenis = undefined;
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
      gsap.timeline({
        scrollTrigger:{trigger:"#story", start:"top 95%", once:true},
        defaults:{duration:.8, ease:"power3.out"},
      })
        .set(".story-heading > *, .story-copy > *, .story-detail, .story-photos figcaption", {opacity:0, y:16})
        .set(".story-room", {clipPath:"inset(0% 0% 100% 0%)"})
        .to(".story-heading .label", {opacity:1, y:0})
        .to(".story-room", {clipPath:"inset(0% 0% 0% 0%)", duration:1.15, clearProps:"clipPath"}, .1)
        .to("#story-title", {opacity:1, y:0}, .26)
        .to(".story-copy p", {opacity:1, y:0, stagger:.09}, .42)
        .to(".story-detail, .story-photos figcaption", {opacity:1, y:0, stagger:.1}, .62)
        .to(".story-copy .text-link", {opacity:1, y:0}, .86);

      gsap.timeline({
        scrollTrigger:{trigger:"#experience", start:"top 94%", once:true},
        defaults:{duration:.85, ease:"power3.out", clearProps:"opacity,transform"},
      })
        .from("#experience-label", {opacity:.3, y:12})
        .from("#experience h2", {opacity:.3, y:18}, .1)
        .from(".stage-tabs", {opacity:.4, y:12}, .22)
        .from(".stage-copy", {opacity:.4, y:12}, .32)
        .from(".stage-photos", {clipPath:"inset(0 0 18% 0)", duration:1.1, clearProps:"clipPath"}, .14)
        .from("#experience .text-link", {opacity:.4, y:8}, .44);

      gsap.from("#menus > .label, #menu-title, #menu-title + p, .tasting figure, .menu-choices fieldset, .pairings, #menus .text-link", {
        scrollTrigger:{trigger:"#menus", start:"top 90%", once:true},
        opacity:.4, y:16, duration:.8, stagger:.09, ease:"power3.out", clearProps:"opacity,transform",
      });

      gsap.from(".invitation > *", {
        scrollTrigger:{trigger:"#reservations", start:"top 85%", once:true},
        opacity:.45, y:14, duration:.8, stagger:.11, ease:"power3.out", clearProps:"opacity,transform",
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach(el => {
        const image = el.tagName === "FIGURE";
        gsap.from(el, {
          ...(image ? { clipPath:"inset(0 0 12% 0)" } : { y:32, opacity:0.35 }),
          duration:1, ease:"power3.out", clearProps:"all",
          scrollTrigger:{trigger:el, start:"top 94%", once:true},
        });
      });
    });
    media.add("(min-width: 960px) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".dinner-room", {yPercent:-4}, {
        yPercent:4, ease:"none",
        scrollTrigger:{trigger:"#reservations", start:"top bottom", end:"clamp(bottom top)", scrub:true},
      });
      gsap.fromTo(".dish-track", {scale:1.05, yPercent:-2}, {
        yPercent:2, ease:"none",
        scrollTrigger:{trigger:".dish-frame", start:"top bottom", end:"bottom top", scrub:true},
      });
      gsap.fromTo(".stage-track", {scale:1.07, yPercent:-3}, {
        yPercent:3, ease:"none",
        scrollTrigger:{trigger:"#experience", start:"top bottom", end:"bottom top", scrub:true},
      });
      gsap.timeline({
        scrollTrigger:{trigger:"#story", start:"top bottom", end:"bottom top", scrub:true},
        defaults:{ease:"none", scale:1.08},
      })
        .fromTo(".story-room img", {scale:1.08, yPercent:-3}, {yPercent:3})
        .fromTo(".story-detail img", {scale:1.08, yPercent:3}, {yPercent:-3}, 0);
    });
    return () => media.revert();
  }, []);
  return null;
}
