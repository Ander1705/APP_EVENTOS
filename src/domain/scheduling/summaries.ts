import { addDays, formatTime12 } from '../day';
import type { LocalDate, LocalTime } from '../types';
import { localToInstant } from './time';
import type { Preferences } from '../preferences';

export type SummaryKind = 'noche' | 'manana' | 'semana';
export type PlannedSummary = { kind: SummaryKind; fireAt: number; date: LocalDate };

export function planSummaries(
  summaries: Preferences['summaries'],
  today: LocalDate,
  now: number,
  timeZone: string,
  windowDays: number,
): PlannedSummary[] {
  const horizon = now + windowDays * 86400000;
  const planned: PlannedSummary[] = [];
  for (let index = 0; index <= windowDays; index += 1) {
    const date = addDays(today, index);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const options: [SummaryKind, boolean, LocalTime][] = [
      ['noche', summaries.night.enabled, summaries.night.time],
      ['manana', summaries.morning.enabled, summaries.morning.time],
      [
        'semana',
        summaries.weekly.enabled && weekday === summaries.weekly.weekday,
        summaries.weekly.time,
      ],
    ];
    for (const [kind, enabled, time] of options) {
      const fireAt = localToInstant(date, time, timeZone);
      if (enabled && fireAt > now && fireAt <= horizon) planned.push({ kind, fireAt, date });
    }
  }
  return planned.sort((a, b) => a.fireAt - b.fireAt);
}

export function summaryContent(
  kind: SummaryKind,
  tasks: { title: string; date: LocalDate; time: LocalTime | null }[],
): { title: string; body: string } | null {
  if (!tasks.length) return null;
  const sorted = tasks
    .map((task, index) => ({ ...task, index }))
    .sort(
      (a, b) =>
        (a.time === null ? -1 : b.time === null ? 1 : a.time.localeCompare(b.time)) ||
        a.index - b.index,
    );
  const count = tasks.length;
  const noun = count === 1 ? 'tarea' : 'tareas';
  const title = `${kind === 'noche' ? 'Mañana' : kind === 'manana' ? 'Hoy' : 'Esta semana'} tienes ${count} ${noun}`;
  if (kind === 'semana') {
    const byDate = new Map<LocalDate, number>();
    for (const task of tasks) byDate.set(task.date, (byDate.get(task.date) ?? 0) + 1);
    const [date, amount] = [...byDate].sort(
      ([a, ac], [b, bc]) => bc - ac || a.localeCompare(b),
    )[0]!;
    const weekday = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][
      new Date(`${date}T00:00:00Z`).getUTCDay()
    ];
    return {
      title,
      body: `El día más cargado es el ${weekday} ${Number(date.slice(-2))} con ${amount} ${amount === 1 ? 'tarea' : 'tareas'}.`,
    };
  }
  const describe = (task: (typeof sorted)[number]) =>
    task.time === null
      ? `${task.title} (todo el día)`
      : `${task.title} a las ${formatTime12(task.time)}`;
  const body =
    count > 3
      ? `${describe(sorted[0]!)}, ${describe(sorted[1]!)} y ${count - 2} más`
      : sorted.length === 1
        ? describe(sorted[0]!)
        : `${sorted.slice(0, -1).map(describe).join(', ')} y ${describe(sorted.at(-1)!)}`;
  return { title, body };
}
