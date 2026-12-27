// Turns dates into places on the track. A lap is a year, and every month is an
// equal twelfth of it.

/** The year of a date like "2027-05-20" or "2027-05". */
export const yearOf = (date: string) => Number(date.slice(0, 4));

/** How far around the lap a date is, from 0 to 1. A bare month is its middle. */
export function placeOnLap(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const intoMonth = day === undefined ? 0.5 : (day - 1) / days;
  return (month - 1 + intoMonth) / 12;
}

/** The car waits at the start before its year, and at the end after it. */
export function carOnLap(today: string, year: number): number {
  if (yearOf(today) < year) return 0;
  if (yearOf(today) > year) return 1;
  return placeOnLap(today);
}

/** This year's lap if it has goals, otherwise the next one, or the last. */
export function currentLap(years: number[], today: string): number {
  return years.find((year) => year >= yearOf(today)) ?? years[years.length - 1];
}

export function daysUntil(today: string, year: number): number {
  const day = 24 * 60 * 60 * 1000;
  return Math.round((Date.UTC(year, 0, 1) - Date.parse(today)) / day);
}

/** "January 16", or "May" for a bare month. */
export function dateLabel(date: string, lang: string): string {
  const exact = date.length > 7;
  const label = new Intl.DateTimeFormat(lang, {
    month: "long",
    day: exact ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(new Date(exact ? date : `${date}-01`));
  return capitalised(label);
}

/** French months are lowercase, but here they stand alone like a title. */
const capitalised = (label: string) => label[0].toUpperCase() + label.slice(1);

/** "Jan" to "Dec", or "January" to "December". */
export function monthNames(lang: string, length: "short" | "long"): string[] {
  const format = new Intl.DateTimeFormat(lang, {
    month: length,
    timeZone: "UTC",
  });
  return Array.from({ length: 12 }, (_, month) =>
    capitalised(format.format(Date.UTC(2027, month, 1))),
  );
}
