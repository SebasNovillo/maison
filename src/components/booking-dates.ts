// Dates are sortable yyyy-mm-dd calendar values. UTC is used only for calendar
// arithmetic, never to decide what day or time it is in Chicago.
export const windowDays = 90;
export const times = Array.from({length:9}, (_,i) => 17*60 + 30 + i*30);

const chicago = new Intl.DateTimeFormat("en-US", {
  timeZone:"America/Chicago", year:"numeric", month:"2-digit", day:"2-digit",
  hour:"2-digit", minute:"2-digit", hourCycle:"h23",
});

export function chicagoNow() {
  const parts = Object.fromEntries(chicago.formatToParts(new Date()).map(p=>[p.type,p.value]));
  return {today:[parts.year,parts.month,parts.day].join("-"), minutes:+parts.hour*60 + +parts.minute};
}

export function dayValue(day:string) {
  return new Date(day+"T00:00:00Z");
}

export function shiftDay(day:string, days:number) {
  const value = dayValue(day);
  value.setUTCDate(value.getUTCDate()+days);
  return value.toISOString().slice(0,10);
}

export function serviceDay(day:string, today:string) {
  return day >= today && day <= shiftDay(today,windowDays) && dayValue(day).getUTCDay() >= 2;
}

export function available(day:string, guests:number, time:number, now:ReturnType<typeof chicagoNow>) {
  if (!serviceDay(day,now.today) || guests < 1 || guests > 8 || !times.includes(time)) return false;
  if (day === now.today && time <= now.minutes) return false;
  // Hold one demonstration slot based on the service date and party size.
  const held = (dayValue(day).getUTCDate()+guests) % times.length;
  return time !== times[held];
}

const fullDate = new Intl.DateTimeFormat("en-US", {dateStyle:"full",timeZone:"UTC"});
const shortDate = new Intl.DateTimeFormat("en-US", {weekday:"short",month:"short",day:"numeric",timeZone:"UTC"});
export const dateLabel = (day:string) => fullDate.format(dayValue(day));
export const briefDate = (day:string) => shortDate.format(dayValue(day));
export const timeLabel = (minutes:number) => Math.floor(minutes/60-12)+(minutes%60 ? ":30 PM" : ":00 PM");
export const partyLabel = (count:number) => count+(count === 1 ? " guest" : " guests");
