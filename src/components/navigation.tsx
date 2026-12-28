"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { scrollToTop } from "./choreography";

const links = [
  ["Our Story", "/about"], ["The Experience", "/experience"],
  ["Menus", "/menus"], ["Gallery", "/gallery"],
];
const mobileLinks = [["Home", "/"], ...links];

// A link to the current page can retain the previous scroll position.
function returnToTop() {
  if (window.location.pathname === "/") scrollToTop();
}

export function Wordmark() {
  return <Link href="/" className="wordmark" aria-label="Maison home" onNavigate={returnToTop}>Maison</Link>;
}

export function Links({ mobile = false, onSelect }: { mobile?: boolean; onSelect?: () => void }) {
  const pathname = usePathname();
  return (mobile ? mobileLinks : links).map(([label, href]) =>
    <Link key={href} aria-current={pathname === href ? "page" : undefined}
      href={href} onNavigate={() => {
        onSelect?.();
        if (href === "/") returnToTop();
      }}>{label}</Link>);
}

export function Reserve({ compact = false }) {
  return <button className={compact ? "action outline-action" : "action"}
    onClick={() => document.querySelector<HTMLDialogElement>("#booking")?.showModal()}>
    Reserve a Table {!compact && <ArrowUpRight size={17} strokeWidth={1.5} />}
  </button>;
}

export function Header() {
  const reduce = useReducedMotion();
  const pathname = usePathname();
  const home = pathname === "/";
  const menu = useRef<HTMLDialogElement>(null);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    menu.current?.close();
    const hero = home ? document.querySelector(".hero") : null;
    const update = () => {
      setSolid(!hero || hero.getBoundingClientRect().bottom <= 77);
      if (window.innerWidth >= 960 && menu.current?.open) menu.current.close();
    };
    update();
    if (hero) window.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [home, pathname]);
  function close() { menu.current?.close(); }
  return <>
    <a className="skip" href={home ? "#story" : "#content"}>{home ? "Skip to our story" : "Skip to content"}</a>
    <header className={!home || solid ? "solid" : ""}>
      <Wordmark />
      <nav aria-label="Primary"><Links /></nav>
      <Reserve compact />
      <button className="toggle" aria-label="Open navigation" aria-expanded={open}
        aria-controls="navigation" onClick={() => { menu.current?.showModal(); setOpen(true); }}>
        <span /><span />
      </button>
      <dialog ref={menu} id="navigation" aria-label="Navigation" data-lenis-prevent onClose={() => setOpen(false)}>
        <button className="toggle" aria-label="Close navigation" onClick={close}>
          {[45,-45].map(angle => <motion.span key={angle} animate={{rotate: open ? angle : 0}}
            transition={{duration:reduce ? 0 : .3}} />)}
        </button>
        {open && <nav aria-label="Mobile">
          <p className="label">Maison · Chicago</p>
          <Links mobile onSelect={close} />
          <button className="action" aria-haspopup="dialog" onClick={() => {
            close();
            document.querySelector<HTMLDialogElement>("#booking")?.showModal();
          }}>Reserve a Table <ArrowUpRight size={17} /></button>
        </nav>}
      </dialog>
    </header>
  </>;
}

export { Booking } from "./booking";
