import type { LocalDate, LocalTime, Task } from './types';

export const DAY_OVERLOAD_MINUTES = 480;

export function toLocalParts(now: number, timeZone: string): { date: LocalDate; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

export function timeToMinutes(t: LocalTime): number {
  const [hour, minute] = t.split(':').map(Number);
  return hour! * 60 + minute!;
}

export function minutesToTime(minutes: number): LocalTime {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function suggestTimes(nowMinutes: number): LocalTime[] {
  const nextHour = Math.floor(nowMinutes / 60) + 1;
  return Array.from({ length: Math.max(0, Math.min(3, 24 - nextHour)) }, (_, index) =>
    minutesToTime((nextHour + index) * 60),
  );
}

export const TOMORROW_SUGGESTED_TIMES: LocalTime[] = ['08:00', '12:00', '18:00'];
const FALLBACK_TIMEZONE = 'America/Bogota';

function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || FALLBACK_TIMEZONE;
  } catch {
    return FALLBACK_TIMEZONE;
  }
}

/**
 * Zona del celular al abrir Faro (versión global). Cada tarea guarda la zona en que se creó.
 * shortcut: si cambias de zona con Faro abierta, se toma la nueva al volver a abrirla.
 */
export const DEFAULT_TIMEZONE = deviceTimeZone();
export const ESTIMATE_OPTIONS = [null, 30, 60, 120] as const;

const shortDays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const shortMonths = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];
export function formatShortDate(date: LocalDate): string {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(Date.UTC(year!, month! - 1, day!));
  return `${shortDays[value.getUTCDay()]} ${day} ${shortMonths[month! - 1]}`;
}

export function savedMessage(date: LocalDate, time: LocalTime | null, today: LocalDate): string {
  const day =
    date === today
      ? 'hoy'
      : date === addDays(today, 1)
        ? 'mañana'
        : `el ${formatShortDate(date).toLowerCase()}`;
  return `Guardada para ${day}${time ? ` a las ${formatTime12(time)}` : ''}`;
}
export function formatDayMonth(date: LocalDate): string {
  const [, month, day] = date.split('-').map(Number);
  return `${day} ${shortMonths[month! - 1]}`;
}
export function localDateToDate(date: LocalDate, time: LocalTime | null): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = (time ?? '09:00').split(':').map(Number);
  return new Date(year!, month! - 1, day!, hour!, minute!);
}
// shortcut: usa la zona del dispositivo, igual a la de la tarea en Colombia; revisar en la Fase 3 si se cambia de zona
export function dateToLocalDate(date: Date): LocalDate {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function dateToLocalTime(date: Date): LocalTime {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatTimeParts(t: LocalTime): { time: string; period: string } {
  const [hourText, minute] = t.split(':');
  const hour = Number(hourText);
  return { time: `${hour % 12 || 12}:${minute}`, period: hour < 12 ? 'a. m.' : 'p. m.' };
}

export function overdueLabel(date: LocalDate, today: LocalDate): string {
  if (date === addDays(today, -1)) return 'Ayer';
  const months = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];
  const [, month, day] = date.split('-');
  return `${Number(day)} ${months[Number(month) - 1]}`;
}

export function postpone(
  task: { date: LocalDate; time: LocalTime | null },
  kind: '10min' | '1h' | 'manana',
  today: LocalDate,
  nowMinutes: number,
): { date: LocalDate; time: LocalTime | null } {
  if (kind === 'manana') return { date: addDays(today, 1), time: task.time };
  const base =
    task.date === today && task.time ? Math.max(timeToMinutes(task.time), nowMinutes) : nowMinutes;
  const target = base + (kind === '10min' ? 10 : 60);
  return target >= 1440
    ? { date: addDays(today, 1), time: minutesToTime(target - 1440) }
    : { date: today, time: minutesToTime(target) };
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const [year, month, day] = date.split('-').map(Number);
  const result = new Date(Date.UTC(year!, month! - 1, day! + days));
  return `${result.getUTCFullYear()}-${String(result.getUTCMonth() + 1).padStart(2, '0')}-${String(result.getUTCDate()).padStart(2, '0')}`;
}

export function getNextTask(todayTasks: Task[]): Task | null {
  return (
    todayTasks.find((task) => task.status === 'pendiente' && task.time !== null) ??
    todayTasks.find((task) => task.status === 'pendiente') ??
    null
  );
}

export function assignTurns(todayTasks: Task[]): Map<string, number> {
  return new Map(todayTasks.map((task, index) => [task.id, index + 1]));
}

export function getTaskMoment(
  task: Task,
  today: LocalDate,
  nextTaskId: string | null,
): 'pendiente' | 'ahora' | 'hecha' | 'cancelada' | 'vencida' {
  if (task.status === 'hecha') return 'hecha';
  if (task.status === 'cancelada') return 'cancelada';
  if (task.date < today) return 'vencida';
  if (task.id === nextTaskId) return 'ahora';
  return 'pendiente';
}

export function relativeLabel(taskMinutes: number, nowMinutes: number): string {
  const diff = taskMinutes - nowMinutes;
  if (diff === 0) return 'ahora';
  return diff > 0 ? `en ${formatDuration(diff)}` : `hace ${formatDuration(Math.abs(diff))}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours} h` : `${hours} h ${remainder} min`;
}

export function dayLoad(todayTasks: Task[]): {
  count: number;
  minutes: number;
  overloaded: boolean;
} {
  const active = todayTasks.filter((task) => task.status !== 'cancelada');
  const minutes = active.reduce((total, task) => total + (task.estimatedMinutes ?? 0), 0);
  return { count: active.length, minutes, overloaded: minutes > DAY_OVERLOAD_MINUTES };
}

export function formatTime12(t: LocalTime): string {
  const [hourText, minute] = t.split(':');
  const hour = Number(hourText);
  const period = hour < 12 ? 'a. m.' : 'p. m.';
  return `${hour % 12 || 12}:${minute} ${period}`;
}

export function formatDayTitle(date: LocalDate): string {
  const weekdays = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(Date.UTC(year!, month! - 1, day!));
  const weekday = weekdays[value.getUTCDay()]!;
  return `${weekday[0]!.toUpperCase()}${weekday.slice(1)} ${day} de ${months[month! - 1]}`;
}
