import { addDays } from '../day';
import type { LocalDate } from '../types';

export type RecurrenceRule =
  | { type: 'daily'; interval?: number }
  | { type: 'weekly'; days: number[] }
  | { type: 'monthly'; day: number }
  | { type: 'custom'; every: number; unit: 'day' | 'week' | 'month' };

function monthDate(year: number, month: number, day: number): LocalDate {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const date = new Date(Date.UTC(year, month - 1, Math.min(day, last)));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export function occurrencesBetween(
  rule: RecurrenceRule,
  anchor: LocalDate,
  from: LocalDate,
  to: LocalDate,
): LocalDate[] {
  if (from > to || to < anchor) return [];
  const results: LocalDate[] = [];
  const push = (date: LocalDate) => {
    if (date >= anchor && date >= from && date <= to) results.push(date);
  };
  if (rule.type === 'weekly') {
    for (let date = from < anchor ? anchor : from; date <= to; date = addDays(date, 1)) {
      const [year, month, day] = date.split('-').map(Number);
      const weekday = new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay() || 7;
      if (rule.days.includes(weekday)) push(date);
    }
  } else if (rule.type === 'monthly' || (rule.type === 'custom' && rule.unit === 'month')) {
    const every = rule.type === 'monthly' ? 1 : rule.every;
    const day = rule.type === 'monthly' ? rule.day : Number(anchor.slice(-2));
    const [anchorYear, anchorMonth] = anchor.split('-').map(Number);
    const first = Math.max(
      0,
      Math.floor(
        ((Number(from.slice(0, 4)) - anchorYear!) * 12 + Number(from.slice(5, 7)) - anchorMonth!) /
          every,
      ),
    );
    for (let index = first; ; index++) {
      const total = anchorYear! * 12 + anchorMonth! - 1 + index * every;
      const date = monthDate(Math.floor(total / 12), (total % 12) + 1, day);
      if (date > to) break;
      push(date);
    }
  } else {
    const every =
      rule.type === 'daily' ? (rule.interval ?? 1) : rule.every * (rule.unit === 'week' ? 7 : 1);
    const elapsed = Math.max(
      0,
      Math.ceil((Date.parse(`${from}T00:00:00Z`) - Date.parse(`${anchor}T00:00:00Z`)) / 86400000),
    );
    const first = Math.ceil(elapsed / every) * every;
    for (let days = first; ; days += every) {
      const date = addDays(anchor, days);
      if (date > to) break;
      push(date);
    }
  }
  return results;
}

export function nextOccurrenceAfter(
  rule: RecurrenceRule,
  anchor: LocalDate,
  after: LocalDate,
): LocalDate | null {
  return occurrencesBetween(rule, anchor, addDays(after, 1), addDays(after, 1095))[0] ?? null;
}
