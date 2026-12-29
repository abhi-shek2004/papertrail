import { TIME_ZONE, TODAY } from "@/config";
import { daysBetween, type Day } from "@/domain/dates";

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
});
const realToday = (): Day => dayOf(new Date());

/** The calendar day a moment falls on, in the team's time zone. */
export function dayOf(moment: Date): Day {
  return dayFormat.format(moment);
}

/** The app's current day. Nothing else in the app should ask the system for the date. */
export function today(): Day {
  return TODAY ?? realToday();
}

/** The current moment: the real time of day, on the day the app treats as today. */
export function now(): Date {
  const moment = new Date();
  moment.setUTCDate(moment.getUTCDate() + daysBetween(realToday(), today()));
  return moment;
}

export function formatMoment(moment: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: TIME_ZONE,
  }).format(moment);
}
