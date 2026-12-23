import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dateLabel, dayValue, serviceDay, shiftDay, windowDays } from "./booking-dates";

const monthName = new Intl.DateTimeFormat("en-US",{month:"long",year:"numeric",timeZone:"UTC"});
const monthStart = (day:string) => day.slice(0,7)+"-01";

export function Calendar({today,selected,choose}: {
  today:string; selected:string; choose:(date:string)=>void;
}) {
  const [cursor,setCursor] = useState(selected || today);
  const focusDay = useRef(false);
  const calendar = useRef<HTMLDivElement>(null);
  const first = monthStart(cursor);
  const previous = shiftDay(first,-1);
  const next = monthStart(shiftDay(first,31));
  const end = shiftDay(today,windowDays);
  const count = dayValue(shiftDay(next,-1)).getUTCDate();
  const days = Array.from({length:count},(_,i)=>shiftDay(first,i));
  const tabDay = serviceDay(cursor,today) ? cursor : days.find(day=>serviceDay(day,today));

  useLayoutEffect(()=>{
    if (focusDay.current) {
      calendar.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
      focusDay.current = false;
    }
  },[cursor]);

  function navigate(event:KeyboardEvent, date:string) {
    const steps:Record<string,number> = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    let target = shiftDay(date,step);
    while (target >= today && target <= end && !serviceDay(target,today)) {
      target = shiftDay(target,Math.sign(step));
    }
    if (target < today || target > end) return;
    focusDay.current = true;
    setCursor(target);
  }

  return <div className="booking-calendar" role="group" aria-label="Dinner date">
    <div className="month-controls">
      <button aria-label="Previous month" disabled={previous < today} onClick={()=>setCursor(monthStart(previous))}><ChevronLeft /></button>
      <strong aria-live="polite">{monthName.format(dayValue(first))}</strong>
      <button aria-label="Next month" disabled={next > end} onClick={()=>setCursor(next)}><ChevronRight /></button>
    </div>
    <div className="date-grid" ref={calendar}>
      {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day=><span key={day} aria-hidden>{day}</span>)}
      {days.map((day,i)=><button key={day} aria-label={dateLabel(day)} aria-pressed={selected === day}
        aria-current={day===today ? "date" : undefined} disabled={!serviceDay(day,today)}
        tabIndex={tabDay===day ? 0 : -1} style={i===0 ? {gridColumnStart:dayValue(first).getUTCDay()+1} : undefined}
        onKeyDown={event=>navigate(event,day)} onClick={()=>{setCursor(day); choose(day);}}>
        {i+1}
      </button>)}
    </div>
  </div>;
}
