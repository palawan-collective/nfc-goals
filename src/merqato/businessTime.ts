/**
 * Business-time helpers.
 *
 * Cayo Coco Island Glamping is in Palawan, Philippines (UTC+8, no daylight
 * saving). Dashboard reporting groups days, hours and weekdays in business
 * time so results are the same no matter which timezone the viewer is in.
 */
export const BUSINESS_UTC_OFFSET_MINUTES = 480;
export const DAY_MS = 86_400_000;
const OFFSET_MS = BUSINESS_UTC_OFFSET_MINUTES * 60_000;

function shift(value: Date | number | string) {
  return new Date(new Date(value).getTime() + OFFSET_MS);
}

/** UTC instant of local midnight for the business day that contains `value`. */
export function businessDayStart(value: Date | number | string): Date {
  const s = shift(value);
  return new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()) - OFFSET_MS);
}

export function addDays(value: Date, days: number) {
  return new Date(value.getTime() + days * DAY_MS);
}

/** Local hour (0–23) in business time. */
export function businessHour(value: Date | number | string) {
  return shift(value).getUTCHours();
}

/** 0 = Sunday … 6 = Saturday in business time. */
export function businessWeekday(value: Date | number | string) {
  return shift(value).getUTCDay();
}

/** Local calendar day key, e.g. "2026-12-18". */
export function businessDayKey(value: Date | number | string) {
  return shift(value).toISOString().slice(0, 10);
}

/** Local calendar day key offset from `value` by `days`. */
export function businessDateKey(value: Date | number | string, days = 0) {
  return businessDayKey(new Date(new Date(value).getTime() + days * DAY_MS));
}

/** Format an instant or day-start as short business-time text, e.g. "Dec 18". */
export function businessDateLabel(
  value: Date | number | string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) {
  return new Intl.DateTimeFormat("en-PH", { ...options, timeZone: "UTC" }).format(new Date(new Date(value).getTime() + OFFSET_MS));
}

/** Format a "YYYY-MM-DD" key as short business-time text. */
export function businessKeyLabel(key: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  const [year, month, day] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-PH", { ...options, timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)));
}
