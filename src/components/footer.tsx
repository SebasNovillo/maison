"use client";

import { useRef } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function BackToTop() {
  const link = useRef<HTMLAnchorElement>(null);
  const pathname = usePathname();

  useGSAP(()=>{
    const footer = link.current?.closest("footer");
    if (!footer) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)",()=>{
      gsap.from(footer.querySelectorAll(".foot-grid > *"), {
        scrollTrigger:{trigger:footer,start:"top 92%",once:true},
        opacity:.55, y:14, stagger:.09, duration:.72, ease:"power3.out", clearProps:"opacity,transform",
      });
      const signature = footer.querySelector(".foot-signature");
      gsap.from(signature, {
        scrollTrigger:{trigger:signature,start:"top 96%",once:true},
        opacity:.35, y:18, duration:1, ease:"power3.out", clearProps:"opacity,transform",
      });
    });
    return ()=>media.revert();
  },{dependencies:[pathname],revertOnUpdate:true});

  // Lenis handles #top links. Keep the URL intact and restore keyboard navigation.
  return <a ref={link} className="foot-top" href="#top" role="button"
    onKeyDown={event=>{
      if (event.key === " ") {
        event.preventDefault();
        event.currentTarget.click();
      }
    }}
    onClick={event=>{
      event.preventDefault();
      document.querySelector<HTMLAnchorElement>("header .wordmark")?.focus({preventScroll:true});
      if (!document.documentElement.classList.contains("lenis")) {
        window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
      }
    }}>
    Back to top <ArrowUp size={18} aria-hidden />
  </a>;
}
