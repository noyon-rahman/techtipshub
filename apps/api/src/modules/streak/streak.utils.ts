/**
 * Calendar-day arithmetic on `YYYY-MM-DD` strings.
 *
 * A streak day is a date on the member's own calendar, not an instant, so the
 * stored value is the date string and all arithmetic happens on it at UTC
 * midnight, where no daylight-saving shift can make a day 23 or 25 hours long.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export const isValidTimezone = (timezone: string): boolean => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
};

/** Today's date in `timezone`. `en-CA` formats as `YYYY-MM-DD`. */
export const dayIn = (timezone: string, now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: isValidTimezone(timezone) ? timezone : "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

export const addDays = (day: string, amount: number): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + amount * DAY_MS)
    .toISOString()
    .slice(0, 10);

/** Days from `from` to `to`; positive when `to` is later. */
export const daysBetween = (from: string, to: string): number =>
  Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS,
  );
