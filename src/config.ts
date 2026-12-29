/**
 * The day the app treats as "today". Change it here and nowhere else.
 * Set it to null to use the real date.
 */
export const TODAY: string | null = "2027-01-11";

/** Decides when a new day starts, and how history times are shown. */
export const TIME_ZONE = "Asia/Kolkata";

/** An order is at risk when it is due today or within this many working days. */
export const AT_RISK_WORKING_DAYS = 2;

/** How many orders the operations lead has time for in a day. */
export const DAILY_CAPACITY = 10;
