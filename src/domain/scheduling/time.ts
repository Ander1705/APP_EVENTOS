import { toLocalParts } from '../day';
import type { LocalDate, LocalTime } from '../types';

function offset(ms: number, timeZone: string): number {
  const local = toLocalParts(ms, timeZone);
  const [year, month, day] = local.date.split('-').map(Number);
  const utc = new Date(ms);
  return (
    (Date.UTC(year!, month! - 1, day!, (local.minutes / 60) | 0, local.minutes % 60) -
      Date.UTC(
        utc.getUTCFullYear(),
        utc.getUTCMonth(),
        utc.getUTCDate(),
        utc.getUTCHours(),
        utc.getUTCMinutes(),
      )) /
    60000
  );
}

export function localToInstant(date: LocalDate, time: LocalTime, timeZone: string): number {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const guess = Date.UTC(year!, month! - 1, day!, hour!, minute!);
  const matches = (instant: number) => {
    const local = toLocalParts(instant, timeZone);
    return local.date === date && local.minutes === hour! * 60 + minute!;
  };
  const c1 = guess - offset(guess, timeZone) * 60000;
  if (matches(c1)) return c1;
  const c2 = guess - offset(c1, timeZone) * 60000;
  return matches(c2) ? c2 : c1;
}
