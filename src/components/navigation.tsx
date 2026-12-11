"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { motion, MotionConfig } from "motion/react";

const links = [
  ["Our Story", "#story"], ["Menus", "#menus"],
  ["The Experience", "#experience"], ["Gallery", "#gallery"],
];

export function Links({ onSelect }: { onSelect?: () => void }) {
  return links.map(([label, href]) =>
    <a key={href} href={href} onClick={onSelect}>{label}</a>);
}

export function Reserve({ compact = false }) {
  return <button className={compact ? "action outline-action" : "action"}
    onClick={() => document.querySelector<HTMLDialogElement>("#booking")?.showModal()}>
    Reserve a Table {!compact && <ArrowUpRight size={17} strokeWidth={1.5} />}
  </button>;
}

export function Header() {
  const menu = useRef<HTMLDialogElement>(null);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const update = () => {
      setSolid(window.scrollY > 55);
      if (window.innerWidth >= 960 && menu.current?.open) menu.current.close();
    };
    update();
    window.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  function close() { menu.current?.close(); }
  return <header className={solid ? "solid" : ""}>
    <a href="#home" className="wordmark">Maison</a>
    <nav aria-label="Primary"><Links /></nav>
    <Reserve compact />
    <button className="toggle" aria-label="Open navigation" aria-expanded={open}
      aria-controls="navigation" onClick={() => { menu.current?.showModal(); setOpen(true); }}>
      <span /><span />
    </button>
    <dialog ref={menu} id="navigation" aria-label="Navigation" data-lenis-prevent onClose={() => setOpen(false)}>
      <MotionConfig reducedMotion="user">
        <button className="toggle" aria-label="Close navigation" onClick={close}>
          {[45,-45].map(angle => <motion.span key={angle} animate={{rotate: open ? angle : 0}} />)}
        </button>
        {open && <motion.nav aria-label="Mobile" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{duration:0.4}}>
          <Links onSelect={close} />
          <a className="action" href="#reservations" onClick={close}>Reserve a Table</a>
        </motion.nav>}
      </MotionConfig>
    </dialog>
  </header>;
}

export function Booking() {
  const [summary, setSummary] = useState("");
  return <dialog id="booking" data-lenis-prevent aria-labelledby="booking-title" onClose={() => setSummary("")}>
    <form method="dialog"><button aria-label="Close reservation"><X /></button></form>
    <p className="label">Reservation demo</p>
    <h2 id="booking-title">Your <em>evening</em></h2>
    <p>This preview does not book a table or save your details.</p>
    <form className="grid gap-5 mt-7" onChange={() => setSummary("")} onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      setSummary(`Sample seating for ${data.get("party")} on ${data.get("day")} at ${data.get("time")}.`);
    }}>
      <label>Guests<select name="party" defaultValue="2">{[1,2,3,4,5,6].map(n => <option key={n}>{n}</option>)}</select></label>
      <label>Evening<select name="day">{["Tuesday","Wednesday","Thursday","Friday","Saturday"].map(day => <option key={day}>{day}</option>)}</select></label>
      <label>Time in Chicago<select name="time">{["5:30 PM","6:30 PM","7:30 PM","8:30 PM"].map(time => <option key={time}>{time}</option>)}</select></label>
      <button className="action">Preview reservation</button>
      <output>{summary}</output>
    </form>
  </dialog>;
}
