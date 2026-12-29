/** A calendar day as "YYYY-MM-DD". These strings sort in date order. */
export type Day = string;

const DAY_MS = 86_400_000;

// All arithmetic is done at UTC midnight, so the server's time zone and
// daylight saving can never shift a date.
const toMs = (day: Day) => Date.parse(`${day}T00:00:00Z`);
const toDay = (ms: number): Day => new Date(ms).toISOString().slice(0, 10);

export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = toMs(value);
  return !Number.isNaN(ms) && toDay(ms) === value; // rejects 2027-02-30
}

export function daysBetween(from: Day, to: Day): number {
  return (toMs(to) - toMs(from)) / DAY_MS;
}

export function addDays(day: Day, count: number): Day {
  return toDay(toMs(day) + count * DAY_MS);
}

function isWorkingDay(ms: number): boolean {
  const weekday = new Date(ms).getUTCDay();
  return weekday !== 0 && weekday !== 6;
}

/** Day 1 is the first working day after `start`, even if `start` is a weekend. */
export function addWorkingDays(start: Day, count: number): Day {
  let ms = toMs(start);
  for (let remaining = count; remaining > 0; ) {
    ms += DAY_MS;
    if (isWorkingDay(ms)) remaining--;
  }
  return toDay(ms);
}

/** Working days after `from`, up to and including `to`. Zero if `to` is not later. */
export function workingDaysBetween(from: Day, to: Day): number {
  let count = 0;
  for (let ms = toMs(from) + DAY_MS; ms <= toMs(to); ms += DAY_MS) {
    if (isWorkingDay(ms)) count++;
  }
  return count;
}

export function formatDay(day: Day): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(toMs(day));
}

/** The weekday and the date apart, for a chart's narrow labels: ["Mon", "11 Jan"]. */
export function formatShortDay(day: Day): [weekday: string, date: string] {
  const [weekday, ...date] = formatDay(day).replace(",", "").split(" ");
  return [weekday!, date.slice(0, 2).join(" ")];
}
