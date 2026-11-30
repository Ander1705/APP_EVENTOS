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
