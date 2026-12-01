import { addDays, minutesToTime, timeToMinutes, toLocalParts } from '../day';
import type { LocalDate, LocalTime, TaskStatus } from '../types';
import { localToInstant } from './time';

export const DEFAULT_REMINDER_OFFSETS = [1440, 60, 10];
export const SNOOZE_MINUTES = 10;
export type ReminderSettings = {
  quietHours: { start: LocalTime; end: LocalTime } | null;
  insistent: { enabled: boolean; everyMinutes: number; times: number };
  allDayTime: LocalTime;
  windowDays: number;
};
export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  quietHours: { start: '22:00', end: '06:00' },
  insistent: { enabled: true, everyMinutes: 10, times: 3 },
  allDayTime: '09:00',
  windowDays: 14,
};
export type ReminderTask = {
  id: string;
  date: LocalDate;
  time: LocalTime | null;
  timezone: string;
  status: TaskStatus;
  alarmMode: boolean;
  reminderOffsets: number[];
  snoozedUntil?: number | null;
};
export type PlannedKind = 'aviso' | 'alarma' | 'insistente' | 'pospuesto';
export type PlannedNotification = {
  taskId: string;
  kind: PlannedKind;
  fireAt: number;
  offsetMinutes: number | null;
  movedByQuietHours: boolean;
};

export function isInQuietHours(
  minutes: number,
  quiet: { start: LocalTime; end: LocalTime },
): boolean {
  const start = timeToMinutes(quiet.start);
  const end = timeToMinutes(quiet.end);
  return start <= end ? minutes >= start && minutes < end : minutes >= start || minutes < end;
}

export function computeReminders(
  task: ReminderTask,
  settings: ReminderSettings,
  now: number,
): PlannedNotification[] {
  if (task.status !== 'pendiente') return [];
  const due = localToInstant(task.date, task.time ?? settings.allDayTime, task.timezone);
  const horizon = now + settings.windowDays * 86400000;
  const planned: PlannedNotification[] = [];
  if (task.alarmMode) {
    planned.push({
      taskId: task.id,
      kind: 'alarma',
      fireAt: due,
      offsetMinutes: 0,
      movedByQuietHours: false,
    });
  }
  const avisos: PlannedNotification[] = [];
  for (const offsetMinutes of [...new Set(task.reminderOffsets)].sort((a, b) => b - a)) {
    const fireAt = due - offsetMinutes * 60000;
    avisos.push({
      taskId: task.id,
      kind: 'aviso',
      fireAt,
      offsetMinutes,
      movedByQuietHours: false,
    });
  }
  planned.push(...avisos);
  if (!task.alarmMode && settings.insistent.enabled && task.reminderOffsets.length) {
    const last = due - Math.min(...task.reminderOffsets) * 60000;
    const interval = settings.insistent.everyMinutes * 60000;
    const base = Math.max(last + interval, due);
    for (let k = 0; k < settings.insistent.times; k++) {
      const fireAt = base + k * interval;
      planned.push({
        taskId: task.id,
        kind: 'insistente',
        fireAt,
        offsetMinutes: null,
        movedByQuietHours: false,
      });
    }
  }
  const adjusted = planned.flatMap((item) => {
    if (item.kind === 'alarma' || !settings.quietHours) return [item];
    const local = toLocalParts(item.fireAt, task.timezone);
    if (!isInQuietHours(local.minutes, settings.quietHours)) return [item];
    const start = timeToMinutes(settings.quietHours.start);
    const end = timeToMinutes(settings.quietHours.end);
    const nextDay = start > end && local.minutes >= start;
    const date = nextDay ? addDays(local.date, 1) : local.date;
    const moved: PlannedNotification = {
      ...item,
      fireAt: localToInstant(date, minutesToTime(end), task.timezone),
      movedByQuietHours: true,
    };
    return task.alarmMode && moved.fireAt >= due ? [] : [moved];
  });
  let filtered = adjusted.filter(({ fireAt }) => fireAt > now && fireAt <= horizon);
  if (task.snoozedUntil != null && task.snoozedUntil > now && task.snoozedUntil <= horizon) {
    filtered = filtered.filter(
      (item) => item.kind === 'alarma' || item.fireAt > task.snoozedUntil!,
    );
    filtered.push({
      taskId: task.id,
      kind: 'pospuesto',
      fireAt: task.snoozedUntil,
      offsetMinutes: null,
      movedByQuietHours: false,
    });
  }
  const unique = new Map<number, PlannedNotification>();
  for (const item of filtered) if (!unique.has(item.fireAt)) unique.set(item.fireAt, item);
  return [...unique.values()].sort((a, b) => a.fireAt - b.fireAt);
}
