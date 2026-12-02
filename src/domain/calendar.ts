import { addDays } from './day';
import { localToInstant } from './scheduling/time';
import type { LocalDate, Task, TaskStatus } from './types';

export const DEFAULT_EVENT_MINUTES = 30;

export type EventDraft = {
  title: string;
  notes: string;
  allDay: boolean;
  startDate: number;
  endDate: number;
  timeZone: string;
};

/** Lo que hay en calendar_links, con el estado actual de su tarea (null si se borró). */
export type CalendarLink = {
  taskId: string;
  eventId: string;
  calendarId: string;
  signature: string;
  status: TaskStatus | null;
};

export type CalendarPlan = {
  create: { task: Task; draft: EventDraft; signature: string }[];
  update: { task: Task; eventId: string; draft: EventDraft; signature: string }[];
  remove: CalendarLink[];
};

const utcMidnight = (date: LocalDate) => {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year!, month! - 1, day!);
};

/**
 * Evento de una tarea. Android exige que los de todo el día vayan en UTC y a medianoche,
 * terminando a la medianoche del día siguiente.
 */
export function eventDraft(task: Task): EventDraft {
  const base = { title: task.title, notes: task.description ?? '' };
  if (!task.time)
    return {
      ...base,
      allDay: true,
      startDate: utcMidnight(task.date),
      endDate: utcMidnight(addDays(task.date, 1)),
      timeZone: 'UTC',
    };
  const start = localToInstant(task.date, task.time, task.timezone);
  return {
    ...base,
    allDay: false,
    startDate: start,
    endDate: start + (task.estimatedMinutes ?? DEFAULT_EVENT_MINUTES) * 60_000,
    timeZone: task.timezone,
  };
}

export const draftSignature = (draft: EventDraft): string => JSON.stringify(draft);

/**
 * Compara las tareas con los eventos ya creados:
 * - borra el evento si la tarea se canceló, se eliminó o si cambiaste de calendario;
 * - crea eventos solo para tareas de hoy en adelante (no llena el calendario con el pasado);
 * - actualiza los que cambiaron (título, notas, fecha, hora o duración).
 */
export function planCalendarSync(
  tasks: Task[],
  links: CalendarLink[],
  calendarId: string,
  today: LocalDate,
): CalendarPlan {
  const plan: CalendarPlan = { create: [], update: [], remove: [] };
  const kept = new Map<string, CalendarLink>();
  for (const link of links) {
    if (link.status === null || link.status === 'cancelada' || link.calendarId !== calendarId)
      plan.remove.push(link);
    else kept.set(link.taskId, link);
  }
  for (const task of tasks) {
    if (task.status === 'cancelada') continue;
    const draft = eventDraft(task);
    const signature = draftSignature(draft);
    const link = kept.get(task.id);
    if (link) {
      if (link.signature !== signature)
        plan.update.push({ task, eventId: link.eventId, draft, signature });
    } else if (task.date >= today) plan.create.push({ task, draft, signature });
  }
  return plan;
}
