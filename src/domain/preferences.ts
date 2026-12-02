import { isValidLocalTime, ValidationError } from './validation';
import type { LocalTime } from './types';
import type { ReminderSettings } from './scheduling/reminders';

export type Preferences = {
  defaultOffsets: number[];
  insistent: { enabled: boolean; everyMinutes: number; times: number };
  quietHours: { enabled: boolean; start: LocalTime; end: LocalTime };
  summaries: {
    night: { enabled: boolean; time: LocalTime };
    morning: { enabled: boolean; time: LocalTime };
    weekly: { enabled: boolean; weekday: number; time: LocalTime };
  };
  discipline: { goal: number; percent: number };
  manualChecks: { autostart: boolean; lockRecents: boolean; background: boolean };
  calendar: { enabled: boolean; calendarId: string | null };
  quickAdd: boolean;
};

export const DEFAULT_PREFERENCES: Preferences = {
  defaultOffsets: [1440, 60, 10],
  insistent: { enabled: true, everyMinutes: 10, times: 3 },
  quietHours: { enabled: true, start: '22:00', end: '06:00' },
  summaries: {
    night: { enabled: true, time: '21:00' },
    morning: { enabled: false, time: '07:00' },
    weekly: { enabled: true, weekday: 0, time: '20:00' },
  },
  discipline: { goal: 3, percent: 80 },
  manualChecks: { autostart: false, lockRecents: false, background: false },
  calendar: { enabled: false, calendarId: null },
  quickAdd: false,
};

export function validatePreferences(p: Preferences): void {
  if (p.defaultOffsets.some((value) => !Number.isInteger(value) || value < 0))
    throw new ValidationError('Ese aviso no es válido.');
  if (
    !Number.isInteger(p.insistent.everyMinutes) ||
    p.insistent.everyMinutes < 1 ||
    p.insistent.everyMinutes > 60 ||
    !Number.isInteger(p.insistent.times) ||
    p.insistent.times < 1 ||
    p.insistent.times > 10
  )
    throw new ValidationError('La repetición no es válida.');
  if (
    !isValidLocalTime(p.quietHours.start) ||
    !isValidLocalTime(p.quietHours.end) ||
    p.quietHours.start === p.quietHours.end
  )
    throw new ValidationError('El horario silencioso debe tener inicio y fin distintos.');
  if (
    !isValidLocalTime(p.summaries.night.time) ||
    !isValidLocalTime(p.summaries.morning.time) ||
    !isValidLocalTime(p.summaries.weekly.time) ||
    !Number.isInteger(p.summaries.weekly.weekday) ||
    p.summaries.weekly.weekday < 0 ||
    p.summaries.weekly.weekday > 6
  )
    throw new ValidationError('Esa hora no es válida.');
  if (!Number.isInteger(p.discipline.goal) || p.discipline.goal < 1 || p.discipline.goal > 10)
    throw new ValidationError('La meta debe estar entre 1 y 10.');
  if (
    !Number.isInteger(p.discipline.percent) ||
    p.discipline.percent < 50 ||
    p.discipline.percent > 100
  )
    throw new ValidationError('El porcentaje debe estar entre 50 y 100.');
  if (p.calendar.enabled && !p.calendar.calendarId)
    throw new ValidationError('Elige un calendario.');
}

export function toReminderSettings(p: Preferences): ReminderSettings {
  return {
    quietHours: p.quietHours.enabled ? { start: p.quietHours.start, end: p.quietHours.end } : null,
    insistent: { ...p.insistent },
    allDayTime: '09:00',
    windowDays: 14,
  };
}
