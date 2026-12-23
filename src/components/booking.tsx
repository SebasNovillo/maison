"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Minus, Plus, X } from "lucide-react";
import salon from "../../public/images/salon.webp";
import { Calendar } from "./booking-calendar";
import { available, briefDate, chicagoNow, dateLabel, partyLabel, serviceDay, timeLabel, times } from "./booking-dates";

const stages = ["Evening","Table","Review"];
type Reservation = {
  date:string;
  guests:number;
  time:number | null;
  step:1 | 2 | 3 | 4;
  confirmed:boolean;
};

function Flow({close}: {close:()=>void}) {
  const [state,setState] = useState<Reservation>({date:"",guests:2,time:null,step:1,confirmed:false});
  const {date,guests,time,step,confirmed} = state;
  const [now,setNow] = useState(chicagoNow);
  const [direction,setDirection] = useState(1);
  const title = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();
  const duration = reduce ? 0 : .24;
  const validDate = serviceDay(date,now.today) && guests >= 1 && guests <= 8;
  const validTime = time !== null && available(date,guests,time,now);

  useEffect(()=>{
    if (confirmed) return;
    const timer = window.setInterval(()=>setNow(chicagoNow()),15000);
    return ()=>window.clearInterval(timer);
  },[confirmed]);

  useLayoutEffect(()=>{
    const panel = title.current?.closest(".booking-panel");
    if (panel) panel.scrollTop = 0;
    if (step !== 1 || direction < 0) title.current?.focus({preventScroll:true});
  },[step,direction]);

  function update(day:string, party:number) {
    setState({...state,date:day,guests:party,time:time !== null && available(day,party,time,chicagoNow()) ? time : null});
  }

  function advance() {
    const clock = chicagoNow();
    setNow(clock);
    if (!serviceDay(date,clock.today) || guests < 1 || guests > 8) return;
    if (step !== 1 && (time === null || !available(date,guests,time,clock))) return;
    setDirection(1);
    setState({...state,step:step===1 ? 2 : step===2 ? 3 : 4,confirmed:step===3});
  }

  return <div className="booking-panel">
    <p className="label">Reservation demo</p>
    {confirmed && <motion.span className="preview-check" initial={{opacity:.4,y:5}} animate={{opacity:1,y:0}} transition={{duration}}>
      <Check size={28} />
    </motion.span>}
    <h2 ref={title} tabIndex={-1} id="booking-title">
      {confirmed ? <>An evening <em>awaits.</em></> :
        <>Your <em>{step===1 ? "evening" : step===2 ? "table" : "reservation"}.</em></>}
    </h2>
    {confirmed ? <p>Your reservation preview is ready.</p> :
      <ol aria-label="Reservation progress" className="booking-progress">
        {stages.map((label,i)=><li key={label} aria-current={step===i+1 ? "step" : undefined}
          data-complete={i+1 < step}>
          <span>0{i+1}</span> {label}
          {i<2 && <i aria-hidden><motion.b initial={false} animate={{scaleX:i+1<step ? 1 : 0}} transition={{duration}} /></i>}
        </li>)}
      </ol>}
    <motion.div className="booking-content" key={step}
      initial={{opacity:.55,x:direction*10}} animate={{opacity:1,x:0}} transition={{duration}}>
      {step===1 && <>
        <div className="party-controls" role="group" aria-label="Party size">
          <button aria-label="Remove guest" disabled={guests===1} onClick={()=>update(date,guests-1)}><Minus /></button>
          <span aria-live="polite"><motion.span key={guests} initial={{opacity:.5,y:3}} animate={{opacity:1,y:0}}
            transition={{duration}}>{partyLabel(guests)}</motion.span></span>
          <button aria-label="Add guest" disabled={guests===8} onClick={()=>update(date,guests+1)}><Plus /></button>
        </div>
        <Calendar today={now.today} selected={date} choose={day=>update(day,guests)} />
        <p className="date-reminder" aria-live="polite">
          {validDate ? dateLabel(date) : "Dinner service · Tuesday – Saturday"}
        </p>
      </>}
      {step===2 && <div className="booking-times">
        <p>{briefDate(date)} · {partyLabel(guests)}</p>
        <p>Simulated availability · Chicago time</p>
        <div role="group" aria-label="Dinner time">
          {times.map(slot=><button key={slot} aria-pressed={validTime && time===slot}
            disabled={!available(date,guests,slot,now)} onClick={()=>setState({...state,time:slot})}>
            {validTime && time===slot && <motion.span aria-hidden initial={{opacity:.4}} animate={{opacity:1}} transition={{duration}} />}
            {timeLabel(slot)}
          </button>)}
        </div>
        {!times.some(slot=>available(date,guests,slot,now)) &&
          <p role="status">No times remain for this evening. Go back to choose another date.</p>}
      </div>}
      {step>=3 && time !== null && <dl className="booking-summary">
        <div><dt>Date</dt><dd>{dateLabel(date)}</dd></div>
        <div><dt>Time</dt><dd>{timeLabel(time)} · Chicago time</dd></div>
        <div><dt>Party</dt><dd>{partyLabel(guests)}</dd></div>
      </dl>}
      {step===3 && !validTime && <p role="alert">That time has passed. Go back to choose another seating.</p>}
      <div className="booking-actions">
        {step>1 && !confirmed && <button onClick={()=>{
          setDirection(-1);
          setState({...state,step:step===3 ? 2 : 1});
        }}><ArrowLeft size={16}/> Back</button>}
        <button className="action" disabled={!confirmed && !(step===1 ? validDate : validTime)}
          onClick={confirmed ? close : advance}>
          {confirmed ? "Back to Maison" : step===3 ? "Confirm demo reservation" : "Continue"}
          {step!==3 && <ArrowRight size={17}/>}
        </button>
      </div>
      <p className="booking-notice">{confirmed ? "Demo only. No actual booking has been made." : "Demo only · No bookings are taken"}</p>
    </motion.div>
  </div>;
}

export function Booking() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [session,setSession] = useState<number | null>(null);
  // All existing triggers call showModal(). Mount a fresh preview for each opening.
  useEffect(()=>{
    const node = dialog.current!;
    let timer:number;
    let sequence = 0;
    const sync = ()=>{
      window.clearTimeout(timer);
      if (node.open) setSession(++sequence);
      else timer = window.setTimeout(()=>setSession(null),180);
    };
    const observer = new MutationObserver(sync);
    observer.observe(node,{attributeFilter:["open"]});
    if (node.open) sync();
    return ()=>{observer.disconnect(); window.clearTimeout(timer);};
  },[]);

  function trap(event:KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled:not([tabindex="-1"])');
    const first = buttons[0], last = buttons[buttons.length-1];
    if (event.shiftKey && event.target===first || !event.shiftKey && event.target===last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  const close = ()=>dialog.current?.close();
  return <dialog id="booking" ref={dialog} data-lenis-prevent aria-label="Reservation demo" onKeyDown={trap}>
    <button className="booking-close" aria-label="Close reservation" onClick={close}><X /></button>
    {session !== null && <>
      <div className="booking-photo" aria-hidden>
        {/* Alessio Dandi · https://unsplash.com/photos/LusjIyLfZ70 */}
        <Image src={salon} alt="" fill placeholder="blur" sizes="(max-width: 760px) 1px, 420px" />
        <span>Maison</span>
      </div>
      <Flow key={session} close={close} />
    </>}
  </dialog>;
}
