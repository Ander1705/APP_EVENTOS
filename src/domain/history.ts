import { addDays, formatDayTitle, toLocalParts } from './day';
import type { LocalDate, Task } from './types';

export function groupByDay(
  tasks: Task[],
  at: (task: Task) => number | null,
  today: LocalDate,
  timeZone: string,
): { label: string; tasks: Task[] }[] {
  const groups = new Map<LocalDate, Task[]>();
  for (const task of tasks) {
    const instant = at(task);
    if (instant === null) continue;
    const date = toLocalParts(instant, timeZone).date;
    const group = groups.get(date);
    if (group) group.push(task);
    else groups.set(date, [task]);
  }
  return [...groups].map(([date, groupedTasks]) => ({
    label: date === today ? 'Hoy' : date === addDays(today, -1) ? 'Ayer' : formatDayTitle(date),
    tasks: groupedTasks,
  }));
}
