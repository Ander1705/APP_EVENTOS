import {
  addDays,
  formatDuration,
  formatShortDate,
  formatTime12,
  minutesToTime,
  toLocalParts,
} from '../day';
import type { LocalDate, LocalTime } from '../types';
import type { PlannedNotification } from './reminders';
import { localToInstant } from './time';

export function formatOffset(minutes: number): string {
  if (minutes === 0) return 'A la hora';
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const parts = [
    days ? `${days} ${days === 1 ? 'día' : 'días'}` : '',
    hours ? `${hours} h` : '',
    mins ? `${mins} min` : '',
  ].filter(Boolean);
  return `${parts.join(' ')} antes`;
}

export function summarizeOffsets(offsets: number[]): string {
  if (!offsets.length) return 'Sin avisos';
  const sorted = [...new Set(offsets)].sort((a, b) => b - a);
  if (sorted.length === 1 && sorted[0] === 0) return 'Avisos: a la hora';
  const positive = sorted
    .filter((offset) => offset > 0)
    .map((offset) => formatOffset(offset).replace(/ antes$/, ''));
  const list =
    positive.length < 2
      ? positive.join('')
      : `${positive.slice(0, -1).join(', ')} y ${positive.at(-1)}`;
  return `Avisos: ${list}${positive.length ? ' antes' : ''}${sorted.includes(0) ? `${positive.length ? ' y' : ''} a la hora` : ''}`;
}

export function offsetForExactTime(
  due: { date: LocalDate; time: LocalTime },
  picked: { date: LocalDate; time: LocalTime },
  timeZone: string,
): number | null {
  const dueAt = localToInstant(due.date, due.time, timeZone);
  const pickedAt = localToInstant(picked.date, picked.time, timeZone);
  return pickedAt > dueAt ? null : Math.round((dueAt - pickedAt) / 60000);
}

export function dayPhrase(date: LocalDate, today: LocalDate): string {
  if (date === today) return 'hoy';
  if (date === addDays(today, 1)) return 'mañana';
  return `el ${formatShortDate(date).toLowerCase()}`;
}

export function describePlanned(
  planned: PlannedNotification,
  today: LocalDate,
  timeZone: string,
): { day: string; time: string; label: string | null } {
  const { date, minutes } = toLocalParts(planned.fireAt, timeZone);
  const day =
    date === today ? 'Hoy' : date === addDays(today, 1) ? 'Mañana' : formatShortDate(date);
  const time = formatTime12(minutesToTime(minutes));
  const label =
    planned.kind === 'alarma'
      ? 'alarma'
      : planned.kind === 'insistente'
        ? 'repetición'
        : planned.movedByQuietHours
          ? 'movido por horario silencioso'
          : planned.kind === 'pospuesto'
            ? 'pospuesto'
            : null;
  return { day, time, label };
}

export function notificationContent(
  task: { title: string; date: LocalDate; time: LocalTime | null; timezone: string },
  planned: PlannedNotification,
  allDayTime: LocalTime,
): { title: string; body: string } {
  const due = localToInstant(task.date, task.time ?? allDayTime, task.timezone);
  const fireDate = toLocalParts(planned.fireAt, task.timezone).date;
  let body: string;
  if (task.time === null) {
    body =
      planned.fireAt < due
        ? `${capitalize(dayPhrase(task.date, fireDate))}, todo el día`
        : planned.fireAt === due
          ? 'Hoy, todo el día'
          : 'Sigue pendiente';
  } else {
    const time = formatTime12(task.time);
    body =
      planned.fireAt < due
        ? `${capitalize(dayPhrase(task.date, fireDate))} a las ${time}${fireDate === task.date ? ` · en ${formatDuration(Math.round((due - planned.fireAt) / 60000))}` : ''}`
        : planned.fireAt === due
          ? `Es ahora · ${time}`
          : `Sigue pendiente · era a las ${time}`;
  }
  return { title: task.title, body };
}

function capitalize(value: string): string {
  return value[0]!.toUpperCase() + value.slice(1);
}
